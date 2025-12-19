import type {
  DropupFile,
  ChunkedUploadOptions,
  UploadResult,
  UploaderOptions,
  DropupError,
} from '../types'
import { createDropupError } from '../types'
import { withRetry } from './retry'

const DEFAULT_CHUNK_SIZE = 5 * 1024 * 1024 // 5MB

interface ChunkInfo {
  index: number
  start: number
  end: number
  size: number
  blob: Blob
}

interface UploadSession {
  uploadId: string
  chunks: ChunkInfo[]
  uploadedChunks: Set<number>
  etags: Map<number, string>
}

/**
 * Create chunks from a file
 */
function createChunks(file: File, chunkSize: number): ChunkInfo[] {
  const chunks: ChunkInfo[] = []
  let start = 0
  let index = 0

  while (start < file.size) {
    const end = Math.min(start + chunkSize, file.size)
    chunks.push({
      index,
      start,
      end,
      size: end - start,
      blob: file.slice(start, end),
    })
    start = end
    index++
  }

  return chunks
}

/**
 * Upload a file in chunks
 */
export async function uploadChunked(
  file: DropupFile,
  options: ChunkedUploadOptions,
  uploaderOptions: UploaderOptions
): Promise<UploadResult> {
  const { signal, onProgress } = uploaderOptions
  const {
    url: endpoint,
    chunkSize = DEFAULT_CHUNK_SIZE,
    parallelChunks = 3,
    headers: headersOption,
    onChunkComplete,
    onChunkError,
    initiate,
    complete,
    uploadChunk: customUploadChunk,
  } = options

  // Resolve headers
  let headers: Record<string, string> = {}
  if (headersOption) {
    headers =
      typeof headersOption === 'function' ? await headersOption() : headersOption
  }

  const chunks = createChunks(file.file as File, chunkSize)
  const totalChunks = chunks.length
  const uploadedBytes = new Map<number, number>()

  // Calculate and report progress
  const updateProgress = () => {
    const total = Array.from(uploadedBytes.values()).reduce((a, b) => a + b, 0)
    const progress = Math.round((total / file.size) * 100)
    onProgress?.(progress)
  }

  // Check for abort
  const checkAbort = () => {
    if (signal?.aborted) {
      throw createDropupError('Upload aborted', 'ABORTED', {
        retryable: false,
        fileId: file.id,
      })
    }
  }

  let session: UploadSession

  // Step 1: Initiate multipart upload
  if (initiate) {
    // Custom initiation (e.g., S3 CreateMultipartUpload)
    const result = await initiate(file, { totalChunks, chunkSize })
    session = {
      uploadId: result.uploadId,
      chunks,
      uploadedChunks: new Set(),
      etags: new Map(),
    }
  } else {
    // Default: use endpoint for initiation
    const response = await fetch(`${endpoint}/initiate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify({
        filename: file.name,
        filesize: file.size,
        filetype: file.type,
        totalChunks,
        chunkSize,
      }),
    })

    if (!response.ok) {
      throw createDropupError(
        `Failed to initiate upload: ${response.statusText}`,
        'UPLOAD_FAILED',
        {
          retryable: true,
          fileId: file.id,
          httpStatus: response.status,
        }
      )
    }

    const data = await response.json()
    session = {
      uploadId: data.uploadId,
      chunks,
      uploadedChunks: new Set(),
      etags: new Map(),
    }
  }

  checkAbort()

  // Step 2: Upload chunks
  const uploadChunkFn = async (chunk: ChunkInfo): Promise<void> => {
    checkAbort()

    const uploadSingleChunk = async () => {
      if (customUploadChunk) {
        // Custom chunk upload (e.g., S3 presigned URLs)
        const result = await customUploadChunk(chunk.blob, {
          uploadId: session.uploadId,
          chunkIndex: chunk.index,
          totalChunks,
          start: chunk.start,
          end: chunk.end,
        })
        session.etags.set(chunk.index, result.etag || '')
      } else {
        // Default: upload to endpoint
        const formData = new FormData()
        formData.append('chunk', chunk.blob)
        formData.append('uploadId', session.uploadId)
        formData.append('chunkIndex', String(chunk.index))
        formData.append('totalChunks', String(totalChunks))

        const response = await fetch(`${endpoint}/chunk`, {
          method: 'POST',
          headers,
          body: formData,
        })

        if (!response.ok) {
          throw createDropupError(
            `Failed to upload chunk ${chunk.index}: ${response.statusText}`,
            'UPLOAD_FAILED',
            {
              retryable: true,
              fileId: file.id,
              httpStatus: response.status,
            }
          )
        }

        const data = await response.json()
        session.etags.set(chunk.index, data.etag || '')
      }

      // Track progress
      uploadedBytes.set(chunk.index, chunk.size)
      updateProgress()

      // Mark as uploaded
      session.uploadedChunks.add(chunk.index)

      // Callback
      onChunkComplete?.({
        chunkIndex: chunk.index,
        totalChunks,
        uploadId: session.uploadId,
      })
    }

    try {
      await withRetry(uploadSingleChunk, {
        maxRetries: 3,
        initialDelay: 1000,
      })
    } catch (error) {
      onChunkError?.({
        chunkIndex: chunk.index,
        totalChunks,
        uploadId: session.uploadId,
        error: error as DropupError,
      })
      throw error
    }
  }

  // Upload chunks with concurrency control
  const pendingChunks = [...chunks]
  const activeUploads: Promise<void>[] = []

  while (pendingChunks.length > 0 || activeUploads.length > 0) {
    checkAbort()

    // Start new uploads up to the parallel limit
    while (pendingChunks.length > 0 && activeUploads.length < parallelChunks) {
      const chunk = pendingChunks.shift()!
      const uploadPromise = uploadChunkFn(chunk).then(() => {
        const index = activeUploads.indexOf(uploadPromise)
        if (index > -1) {
          activeUploads.splice(index, 1)
        }
      })
      activeUploads.push(uploadPromise)
    }

    // Wait for at least one upload to complete
    if (activeUploads.length > 0) {
      await Promise.race(activeUploads)
    }
  }

  checkAbort()

  // Step 3: Complete multipart upload
  let result: UploadResult

  if (complete) {
    // Custom completion (e.g., S3 CompleteMultipartUpload)
    result = await complete(session.uploadId, {
      parts: Array.from(session.etags.entries())
        .sort(([a], [b]) => a - b)
        .map(([index, etag]) => ({ partNumber: index + 1, etag })),
    })
  } else {
    // Default: use endpoint for completion
    const response = await fetch(`${endpoint}/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify({
        uploadId: session.uploadId,
        parts: Array.from(session.etags.entries())
          .sort(([a], [b]) => a - b)
          .map(([index, etag]) => ({ partNumber: index + 1, etag })),
      }),
    })

    if (!response.ok) {
      throw createDropupError(
        `Failed to complete upload: ${response.statusText}`,
        'UPLOAD_FAILED',
        {
          retryable: true,
          fileId: file.id,
          httpStatus: response.status,
        }
      )
    }

    const data = await response.json()
    result = {
      url: data.url,
      response: data,
    }
  }

  return result
}

/**
 * Create a chunked uploader
 */
export function createChunkedUploader(options: ChunkedUploadOptions) {
  return {
    async upload(
      file: DropupFile,
      uploaderOptions: UploaderOptions
    ): Promise<UploadResult> {
      return uploadChunked(file, options, uploaderOptions)
    },
  }
}

/**
 * Resume a chunked upload from a previous session
 */
export async function resumeChunkedUpload(
  file: DropupFile,
  sessionId: string,
  options: ChunkedUploadOptions & {
    getUploadedParts: (
      uploadId: string
    ) => Promise<{ partNumber: number; etag: string }[]>
  },
  uploaderOptions: UploaderOptions
): Promise<UploadResult> {
  const { signal, onProgress } = uploaderOptions
  const {
    url: endpoint,
    chunkSize = DEFAULT_CHUNK_SIZE,
    parallelChunks = 3,
    headers: headersOption,
    onChunkComplete,
    onChunkError,
    complete,
    uploadChunk: customUploadChunk,
    getUploadedParts,
  } = options

  // Resolve headers
  let headers: Record<string, string> = {}
  if (headersOption) {
    headers =
      typeof headersOption === 'function' ? await headersOption() : headersOption
  }

  // Get already uploaded parts
  const uploadedParts = await getUploadedParts(sessionId)
  const uploadedPartNumbers = new Set(uploadedParts.map((p) => p.partNumber))

  const chunks = createChunks(file.file as File, chunkSize)
  const totalChunks = chunks.length
  const uploadedBytes = new Map<number, number>()
  const etags = new Map<number, string>()

  // Initialize with already uploaded parts
  for (const part of uploadedParts) {
    const chunkIndex = part.partNumber - 1
    if (chunkIndex < chunks.length) {
      uploadedBytes.set(chunkIndex, chunks[chunkIndex]!.size)
      etags.set(chunkIndex, part.etag)
    }
  }

  // Calculate and report progress
  const updateProgress = () => {
    const total = Array.from(uploadedBytes.values()).reduce((a, b) => a + b, 0)
    const progress = Math.round((total / file.size) * 100)
    onProgress?.(progress)
  }

  // Initial progress
  updateProgress()

  // Check for abort
  const checkAbort = () => {
    if (signal?.aborted) {
      throw createDropupError('Upload aborted', 'ABORTED', {
        retryable: false,
        fileId: file.id,
      })
    }
  }

  // Filter out already uploaded chunks
  const pendingChunks = chunks.filter(
    (chunk) => !uploadedPartNumbers.has(chunk.index + 1)
  )

  // Upload remaining chunks
  const uploadChunkFn = async (chunk: ChunkInfo): Promise<void> => {
    checkAbort()

    const uploadSingleChunk = async () => {
      if (customUploadChunk) {
        const result = await customUploadChunk(chunk.blob, {
          uploadId: sessionId,
          chunkIndex: chunk.index,
          totalChunks,
          start: chunk.start,
          end: chunk.end,
        })
        etags.set(chunk.index, result.etag || '')
      } else {
        const formData = new FormData()
        formData.append('chunk', chunk.blob)
        formData.append('uploadId', sessionId)
        formData.append('chunkIndex', String(chunk.index))
        formData.append('totalChunks', String(totalChunks))

        const response = await fetch(`${endpoint}/chunk`, {
          method: 'POST',
          headers,
          body: formData,
        })

        if (!response.ok) {
          throw createDropupError(
            `Failed to upload chunk ${chunk.index}: ${response.statusText}`,
            'UPLOAD_FAILED',
            {
              retryable: true,
              fileId: file.id,
              httpStatus: response.status,
            }
          )
        }

        const data = await response.json()
        etags.set(chunk.index, data.etag || '')
      }

      uploadedBytes.set(chunk.index, chunk.size)
      updateProgress()

      onChunkComplete?.({
        chunkIndex: chunk.index,
        totalChunks,
        uploadId: sessionId,
      })
    }

    try {
      await withRetry(uploadSingleChunk, {
        maxRetries: 3,
        initialDelay: 1000,
      })
    } catch (error) {
      onChunkError?.({
        chunkIndex: chunk.index,
        totalChunks,
        uploadId: sessionId,
        error: error as DropupError,
      })
      throw error
    }
  }

  // Upload with concurrency control
  const activeUploads: Promise<void>[] = []
  const remainingChunks = [...pendingChunks]

  while (remainingChunks.length > 0 || activeUploads.length > 0) {
    checkAbort()

    while (remainingChunks.length > 0 && activeUploads.length < parallelChunks) {
      const chunk = remainingChunks.shift()!
      const uploadPromise = uploadChunkFn(chunk).then(() => {
        const index = activeUploads.indexOf(uploadPromise)
        if (index > -1) {
          activeUploads.splice(index, 1)
        }
      })
      activeUploads.push(uploadPromise)
    }

    if (activeUploads.length > 0) {
      await Promise.race(activeUploads)
    }
  }

  checkAbort()

  // Complete upload
  let result: UploadResult

  if (complete) {
    result = await complete(sessionId, {
      parts: Array.from(etags.entries())
        .sort(([a], [b]) => a - b)
        .map(([index, etag]) => ({ partNumber: index + 1, etag })),
    })
  } else {
    const response = await fetch(`${endpoint}/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify({
        uploadId: sessionId,
        parts: Array.from(etags.entries())
          .sort(([a], [b]) => a - b)
          .map(([index, etag]) => ({ partNumber: index + 1, etag })),
      }),
    })

    if (!response.ok) {
      throw createDropupError(
        `Failed to complete upload: ${response.statusText}`,
        'UPLOAD_FAILED',
        {
          retryable: true,
          fileId: file.id,
          httpStatus: response.status,
        }
      )
    }

    const data = await response.json()
    result = {
      url: data.url,
      response: data,
    }
  }

  return result
}

/**
 * Abort a chunked upload session
 */
export async function abortChunkedUpload(
  uploadId: string,
  options: {
    endpoint?: string
    headers?: Record<string, string> | (() => Promise<Record<string, string>>)
    abort?: (uploadId: string) => Promise<void>
  }
): Promise<void> {
  const { endpoint, headers: headersOption, abort } = options

  if (abort) {
    await abort(uploadId)
    return
  }

  if (!endpoint) {
    throw new Error('Either endpoint or abort function must be provided')
  }

  let headers: Record<string, string> = {}
  if (headersOption) {
    headers =
      typeof headersOption === 'function' ? await headersOption() : headersOption
  }

  const response = await fetch(`${endpoint}/abort`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({ uploadId }),
  })

  if (!response.ok) {
    throw new Error(`Failed to abort upload: ${response.statusText}`)
  }
}
