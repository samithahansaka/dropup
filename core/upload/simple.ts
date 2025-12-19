import type {
  UploadOptions,
  DropupFile,
  Uploader,
  UploaderOptions,
  UploadResult,
  RetryOptions,
  DropupError,
} from '../types'
import { createDropupError } from '../types'
import { withRetry } from './retry'

const DEFAULT_FIELD_NAME = 'file'
const DEFAULT_METHOD = 'POST'

/**
 * Create a simple file uploader
 */
export function createSimpleUploader(
  uploadOptions: UploadOptions,
  retryOptions?: RetryOptions
): Uploader {
  return {
    async upload(
      file: DropupFile,
      options: UploaderOptions
    ): Promise<UploadResult> {
      const uploadFn = async () => {
        return performUpload(file, uploadOptions, options)
      }

      if (retryOptions) {
        return withRetry(uploadFn, retryOptions)
      }

      return uploadFn()
    },
  }
}

/**
 * Perform the actual upload
 */
async function performUpload(
  file: DropupFile,
  uploadOptions: UploadOptions,
  options: UploaderOptions
): Promise<UploadResult> {
  const { platform, signal, onProgress } = options

  const {
    url,
    method = DEFAULT_METHOD,
    headers: headersOption,
    fieldName = DEFAULT_FIELD_NAME,
    formData: additionalFormData,
    timeout,
    withCredentials,
  } = uploadOptions

  // Resolve headers (could be a function)
  let headers: Record<string, string> = {}
  if (headersOption) {
    headers =
      typeof headersOption === 'function'
        ? await headersOption()
        : headersOption
  }

  // Build form data
  const formData = new FormData()

  // Add the file
  if (file.file instanceof File) {
    formData.append(fieldName, file.file, file.name)
  } else {
    // React Native - file is a reference object
    formData.append(fieldName, file.file as unknown as Blob)
  }

  // Add additional form data
  if (additionalFormData) {
    for (const [key, value] of Object.entries(additionalFormData)) {
      formData.append(key, value)
    }
  }

  // Perform upload
  const handle = platform.upload({
    url,
    method,
    headers,
    body: formData,
    onProgress: (loaded, total) => {
      if (onProgress) {
        const progress = Math.round((loaded / total) * 100)
        onProgress(progress)
      }
    },
    signal,
    timeout,
    withCredentials,
  })

  try {
    const response = await handle.promise

    // Check for HTTP errors
    if (response.status >= 400) {
      throw createDropupError(
        `Upload failed with status ${response.status}`,
        response.status >= 500 ? 'SERVER_ERROR' : 'UPLOAD_FAILED',
        {
          httpStatus: response.status,
          retryable: response.status >= 500 || response.status === 429,
          fileId: file.id,
          details: { response: response.body },
        }
      )
    }

    // Extract URL from response if available
    let uploadedUrl: string | undefined
    if (response.body && typeof response.body === 'object') {
      const body = response.body as Record<string, unknown>
      uploadedUrl =
        (body.url as string) ||
        (body.location as string) ||
        (body.path as string)
    }

    // Check Location header
    if (!uploadedUrl && response.headers['location']) {
      uploadedUrl = response.headers['location']
    }

    return {
      url: uploadedUrl,
      response: response.body,
    }
  } catch (error) {
    // Re-throw DropupError as is
    if ((error as DropupError).code) {
      throw error
    }

    // Handle abort
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw createDropupError('Upload aborted', 'ABORTED', {
        retryable: false,
        fileId: file.id,
      })
    }

    // Handle network errors
    if (error instanceof Error) {
      if (error.message.includes('timeout')) {
        throw createDropupError('Upload timeout', 'TIMEOUT', {
          retryable: true,
          fileId: file.id,
        })
      }

      throw createDropupError(error.message, 'NETWORK_ERROR', {
        retryable: true,
        fileId: file.id,
      })
    }

    // Unknown error
    throw createDropupError('Unknown upload error', 'UNKNOWN', {
      retryable: false,
      fileId: file.id,
    })
  }
}

/**
 * Create an uploader for presigned URLs
 */
export function createPresignedUploader(
  presignedOptions: {
    getPresignedUrl: (
      file: DropupFile
    ) => Promise<{ url: string; headers?: Record<string, string>; method?: 'PUT' | 'POST'; publicUrl?: string }>
  },
  retryOptions?: RetryOptions
): Uploader {
  return {
    async upload(
      file: DropupFile,
      options: UploaderOptions
    ): Promise<UploadResult> {
      const uploadFn = async () => {
        return performPresignedUpload(file, presignedOptions, options)
      }

      if (retryOptions) {
        return withRetry(uploadFn, retryOptions)
      }

      return uploadFn()
    },
  }
}

/**
 * Perform upload using presigned URL
 */
async function performPresignedUpload(
  file: DropupFile,
  presignedOptions: {
    getPresignedUrl: (
      file: DropupFile
    ) => Promise<{ url: string; headers?: Record<string, string>; method?: 'PUT' | 'POST'; publicUrl?: string }>
  },
  options: UploaderOptions
): Promise<UploadResult> {
  const { platform, signal, onProgress } = options

  // Get presigned URL
  let presigned: Awaited<ReturnType<typeof presignedOptions.getPresignedUrl>>
  try {
    presigned = await presignedOptions.getPresignedUrl(file)
  } catch (error) {
    throw createDropupError(
      'Failed to get presigned URL',
      'PRESIGNED_URL_FAILED',
      {
        retryable: true,
        fileId: file.id,
        details: { error: String(error) },
      }
    )
  }

  const { url, headers = {}, method = 'PUT', publicUrl } = presigned

  // Add content type header for direct uploads
  if (!headers['Content-Type'] && file.type) {
    headers['Content-Type'] = file.type
  }

  // Get file body
  let body: BodyInit
  if (file.file instanceof File) {
    body = file.file
  } else {
    // React Native
    body = file.file as unknown as BodyInit
  }

  // Perform upload
  const handle = platform.upload({
    url,
    method,
    headers,
    body,
    onProgress: (loaded, total) => {
      if (onProgress) {
        const progress = Math.round((loaded / total) * 100)
        onProgress(progress)
      }
    },
    signal,
  })

  try {
    const response = await handle.promise

    if (response.status >= 400) {
      throw createDropupError(
        `Presigned upload failed with status ${response.status}`,
        'UPLOAD_FAILED',
        {
          httpStatus: response.status,
          retryable: response.status >= 500,
          fileId: file.id,
        }
      )
    }

    return {
      url: publicUrl || url.split('?')[0], // Remove query string for public URL
      response: response.body,
    }
  } catch (error) {
    if ((error as DropupError).code) {
      throw error
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw createDropupError('Upload aborted', 'ABORTED', {
        retryable: false,
        fileId: file.id,
      })
    }

    throw createDropupError(
      error instanceof Error ? error.message : 'Upload failed',
      'NETWORK_ERROR',
      {
        retryable: true,
        fileId: file.id,
      }
    )
  }
}
