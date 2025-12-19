/**
 * S3 and S3-compatible storage uploader
 *
 * Works with:
 * - AWS S3
 * - Cloudflare R2
 * - MinIO
 * - DigitalOcean Spaces
 * - Backblaze B2
 *
 * Usage:
 * ```tsx
 * import { createS3Uploader } from '@samithahansaka/dropup/cloud/s3'
 *
 * const s3Uploader = createS3Uploader({
 *   getPresignedUrl: async (file) => {
 *     const res = await fetch('/api/s3/presign', {
 *       method: 'POST',
 *       body: JSON.stringify({
 *         filename: file.name,
 *         contentType: file.type,
 *       }),
 *     })
 *     return res.json()
 *   },
 * })
 *
 * const { files, actions } = useDropup({
 *   presignedUrl: s3Uploader,
 * })
 * ```
 */

import type {
  DropupFile,
  PresignedUrlOptions,
  PresignedUrlResult,
} from '../../core/types'

export interface S3UploaderOptions {
  /**
   * Function to get presigned URL from your backend
   * Your backend should call AWS SDK to generate the presigned URL
   */
  getPresignedUrl: (file: DropupFile) => Promise<S3PresignedUrlResponse>

  /**
   * Additional headers to include in the upload request
   */
  headers?: Record<string, string>
}

export interface S3PresignedUrlResponse {
  /** The presigned URL for upload */
  url: string

  /**
   * Form fields for POST-based uploads (S3 POST policy)
   * If provided, the upload will use multipart/form-data
   */
  fields?: Record<string, string>

  /**
   * The public URL where the file will be accessible after upload
   */
  publicUrl?: string

  /**
   * HTTP method to use (defaults to PUT for presigned URLs)
   */
  method?: 'PUT' | 'POST'
}

/**
 * Create an S3-compatible presigned URL uploader
 */
export function createS3Uploader(
  options: S3UploaderOptions
): PresignedUrlOptions {
  const { getPresignedUrl, headers: additionalHeaders = {} } = options

  return {
    async getPresignedUrl(file: DropupFile): Promise<PresignedUrlResult> {
      const response = await getPresignedUrl(file)

      const headers: Record<string, string> = {
        ...additionalHeaders,
      }

      // For PUT requests, set content type
      if (!response.fields && file.type) {
        headers['Content-Type'] = file.type
      }

      return {
        url: response.url,
        method: response.method || (response.fields ? 'POST' : 'PUT'),
        headers,
        fields: response.fields,
        publicUrl: response.publicUrl,
      }
    },
  }
}

/**
 * Helper to generate S3 object key from file
 */
export function generateS3Key(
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

  let key = prefix ? `${prefix}/` : ''

  if (includeTimestamp) {
    key += `${Date.now()}-`
  }

  if (useOriginalName) {
    // Sanitize filename
    const safeName = file.name
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .replace(/_+/g, '_')
    key += safeName
  } else {
    // Use random ID with extension
    const ext = file.name.split('.').pop() || ''
    key += `${Math.random().toString(36).slice(2)}${ext ? `.${ext}` : ''}`
  }

  return key
}

/**
 * Example backend implementation for generating presigned URLs
 *
 * This is NOT included in the client bundle - it's just documentation
 * for how to implement the backend endpoint.
 *
 * ```ts
 * // Express.js example
 * import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
 * import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
 *
 * const s3 = new S3Client({
 *   region: 'us-east-1',
 *   credentials: {
 *     accessKeyId: process.env.AWS_ACCESS_KEY_ID,
 *     secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
 *   },
 * })
 *
 * app.post('/api/s3/presign', async (req, res) => {
 *   const { filename, contentType } = req.body
 *
 *   const key = `uploads/${Date.now()}-${filename}`
 *
 *   const command = new PutObjectCommand({
 *     Bucket: 'my-bucket',
 *     Key: key,
 *     ContentType: contentType,
 *   })
 *
 *   const url = await getSignedUrl(s3, command, { expiresIn: 3600 })
 *
 *   res.json({
 *     url,
 *     publicUrl: `https://my-bucket.s3.amazonaws.com/${key}`,
 *   })
 * })
 * ```
 */
