/**
 * Google Cloud Storage uploader
 *
 * Usage:
 * ```tsx
 * import { createGCSUploader } from '@samithahansaka/dropup/cloud/gcs'
 *
 * const gcsUploader = createGCSUploader({
 *   getSignedUrl: async (file) => {
 *     const res = await fetch('/api/gcs/sign', {
 *       method: 'POST',
 *       body: JSON.stringify({
 *         filename: file.name,
 *         contentType: file.type,
 *       }),
 *     })
 *     const data = await res.json()
 *     return data.signedUrl
 *   },
 * })
 *
 * const { files, actions } = useDropup({
 *   presignedUrl: gcsUploader,
 * })
 * ```
 */

import type {
  DropupFile,
  PresignedUrlOptions,
  PresignedUrlResult,
} from '../../core/types'

export interface GCSUploaderOptions {
  /**
   * Function to get signed URL from your backend
   * Your backend should call Google Cloud SDK to generate the signed URL
   */
  getSignedUrl: (file: DropupFile) => Promise<GCSSignedUrlResponse>

  /**
   * Additional headers to include in the upload request
   */
  headers?: Record<string, string>
}

export interface GCSSignedUrlResponse {
  /** The signed URL for upload */
  url: string

  /**
   * The public URL where the file will be accessible after upload
   */
  publicUrl?: string

  /**
   * Additional headers required for the upload
   */
  headers?: Record<string, string>
}

/**
 * Create a Google Cloud Storage signed URL uploader
 */
export function createGCSUploader(
  options: GCSUploaderOptions
): PresignedUrlOptions {
  const { getSignedUrl, headers: additionalHeaders = {} } = options

  return {
    async getPresignedUrl(file: DropupFile): Promise<PresignedUrlResult> {
      const response = await getSignedUrl(file)

      const headers: Record<string, string> = {
        ...additionalHeaders,
        ...response.headers,
      }

      // GCS requires Content-Type header
      if (file.type) {
        headers['Content-Type'] = file.type
      }

      return {
        url: response.url,
        method: 'PUT',
        headers,
        publicUrl: response.publicUrl,
      }
    },
  }
}

/**
 * Helper to generate GCS object path from file
 */
export function generateGCSPath(
  file: DropupFile,
  options: {
    prefix?: string
    useOriginalName?: boolean
    includeTimestamp?: boolean
  } = {}
): string {
  const {
    prefix = '',
    useOriginalName = true,
    includeTimestamp = true,
  } = options

  let path = prefix ? `${prefix}/` : ''

  if (includeTimestamp) {
    path += `${Date.now()}-`
  }

  if (useOriginalName) {
    // Sanitize filename
    const safeName = file.name
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .replace(/_+/g, '_')
    path += safeName
  } else {
    // Use random ID with extension
    const ext = file.name.split('.').pop() || ''
    path += `${Math.random().toString(36).slice(2)}${ext ? `.${ext}` : ''}`
  }

  return path
}

/**
 * Example backend implementation for generating signed URLs
 *
 * ```ts
 * // Express.js example
 * import { Storage } from '@google-cloud/storage'
 *
 * const storage = new Storage()
 * const bucket = storage.bucket('my-bucket')
 *
 * app.post('/api/gcs/sign', async (req, res) => {
 *   const { filename, contentType } = req.body
 *
 *   const path = `uploads/${Date.now()}-${filename}`
 *   const file = bucket.file(path)
 *
 *   const [signedUrl] = await file.getSignedUrl({
 *     version: 'v4',
 *     action: 'write',
 *     expires: Date.now() + 60 * 60 * 1000, // 1 hour
 *     contentType,
 *   })
 *
 *   res.json({
 *     url: signedUrl,
 *     publicUrl: `https://storage.googleapis.com/my-bucket/${path}`,
 *   })
 * })
 * ```
 */
