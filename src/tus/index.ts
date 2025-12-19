/**
 * tus protocol support for resumable uploads
 *
 * Usage:
 * ```tsx
 * import { useTusUploader } from '@samithahansaka/dropup/tus'
 *
 * const tusUploader = useTusUploader({
 *   endpoint: 'https://tusd.example.com/files/',
 *   chunkSize: 5 * 1024 * 1024,
 * })
 *
 * const { files, actions } = useDropup({
 *   upload: tusUploader,
 * })
 * ```
 */

import type {
  TusUploadOptions,
  DropupFile,
  Uploader,
  UploaderOptions,
  UploadResult,
} from '../../core/types'
import { createDropupError } from '../../core/types'

export type { TusUploadOptions }

// Internal type for tus-js-client Upload
interface TusUploadInstance {
  url: string | null
  findPreviousUploads(): Promise<Array<{ uploadUrl: string }>>
  resumeFromPreviousUpload(upload: { uploadUrl: string }): void
  start(): void
  abort(): void
}

interface TusUploadOptions_ {
  endpoint: string
  chunkSize?: number
  retryDelays?: number[]
  headers?: Record<string, string>
  metadata?: Record<string, string>
  fingerprint?: (() => Promise<null>) | undefined
  removeFingerprintOnSuccess?: boolean
  onError?: (error: Error) => void
  onProgress?: (bytesUploaded: number, bytesTotal: number) => void
  onSuccess?: () => void
}

interface TusModule {
  Upload: new (file: File, options: TusUploadOptions_) => TusUploadInstance
}

/**
 * Create a tus protocol uploader
 *
 * Requires `tus-js-client` as a peer dependency:
 * ```
 * npm install tus-js-client
 * ```
 */
export function createTusUploader(options: TusUploadOptions): Uploader {
  return {
    async upload(
      file: DropupFile,
      uploaderOptions: UploaderOptions
    ): Promise<UploadResult> {
      const { signal, onProgress } = uploaderOptions

      // Dynamic import of tus-js-client
      let tusModule: TusModule
      try {
        tusModule = await import('tus-js-client' as string) as unknown as TusModule
      } catch {
        throw createDropupError(
          'tus-js-client is required for tus uploads. Install it with: npm install tus-js-client',
          'UPLOAD_FAILED',
          { retryable: false, fileId: file.id }
        )
      }

      const {
        endpoint,
        chunkSize = 5 * 1024 * 1024,
        retryDelays = [0, 1000, 3000, 5000],
        headers: headersOption,
        metadata = {},
        fingerprint = true,
        removeFingerprintOnSuccess = true,
      } = options

      // Resolve headers
      let headers: Record<string, string> = {}
      if (headersOption) {
        headers =
          typeof headersOption === 'function'
            ? await headersOption()
            : headersOption
      }

      return new Promise((resolve, reject) => {
        const upload = new tusModule.Upload(file.file as File, {
          endpoint,
          chunkSize,
          retryDelays,
          headers,
          metadata: {
            filename: file.name,
            filetype: file.type,
            ...metadata,
          },
          fingerprint: fingerprint
            ? undefined
            : () => Promise.resolve(null),
          removeFingerprintOnSuccess,

          onError: (error: Error) => {
            reject(
              createDropupError(error.message, 'UPLOAD_FAILED', {
                retryable: true,
                fileId: file.id,
              })
            )
          },

          onProgress: (bytesUploaded: number, bytesTotal: number) => {
            const progress = Math.round((bytesUploaded / bytesTotal) * 100)
            onProgress?.(progress)
          },

          onSuccess: () => {
            resolve({
              url: upload.url || undefined,
              response: { tusUrl: upload.url },
            })
          },
        })

        // Handle abort signal
        if (signal) {
          signal.addEventListener('abort', () => {
            upload.abort()
            reject(
              createDropupError('Upload aborted', 'ABORTED', {
                retryable: false,
                fileId: file.id,
              })
            )
          })
        }

        // Check for previous uploads to resume
        upload.findPreviousUploads().then((previousUploads: Array<{ uploadUrl: string }>) => {
          if (previousUploads.length > 0 && previousUploads[0]) {
            upload.resumeFromPreviousUpload(previousUploads[0])
          }
          upload.start()
        })
      })
    },
  }
}

/**
 * React hook wrapper for tus uploader
 */
export function useTusUploader(options: TusUploadOptions) {
  // Return upload config that can be passed to useDropup
  return {
    url: options.endpoint,
    strategy: 'tus' as const,
    _tusOptions: options,
    _createUploader: () => createTusUploader(options),
  }
}
