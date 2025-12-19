/**
 * Azure Blob Storage uploader
 *
 * Usage:
 * ```tsx
 * import { createAzureUploader } from '@samithahansaka/dropup/cloud/azure'
 *
 * const azureUploader = createAzureUploader({
 *   getSasUrl: async (file) => {
 *     const res = await fetch('/api/azure/sas', {
 *       method: 'POST',
 *       body: JSON.stringify({
 *         filename: file.name,
 *         contentType: file.type,
 *       }),
 *     })
 *     const data = await res.json()
 *     return data.sasUrl
 *   },
 * })
 *
 * const { files, actions } = useDropup({
 *   presignedUrl: azureUploader,
 * })
 * ```
 */

import type {
  DropupFile,
  PresignedUrlOptions,
  PresignedUrlResult,
} from '../../core/types'

export interface AzureUploaderOptions {
  /**
   * Function to get SAS URL from your backend
   * Your backend should call Azure SDK to generate the SAS URL
   */
  getSasUrl: (file: DropupFile) => Promise<AzureSasUrlResponse>

  /**
   * Additional headers to include in the upload request
   */
  headers?: Record<string, string>
}

export interface AzureSasUrlResponse {
  /** The SAS URL for upload */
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
 * Create an Azure Blob Storage SAS URL uploader
 */
export function createAzureUploader(
  options: AzureUploaderOptions
): PresignedUrlOptions {
  const { getSasUrl, headers: additionalHeaders = {} } = options

  return {
    async getPresignedUrl(file: DropupFile): Promise<PresignedUrlResult> {
      const response = await getSasUrl(file)

      const headers: Record<string, string> = {
        ...additionalHeaders,
        ...response.headers,
        // Azure Blob Storage requires these headers
        'x-ms-blob-type': 'BlockBlob',
      }

      // Set content type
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
 * Helper to generate Azure blob path from file
 */
export function generateAzureBlobPath(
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
 * Example backend implementation for generating SAS URLs
 *
 * ```ts
 * // Express.js example
 * import {
 *   BlobServiceClient,
 *   generateBlobSASQueryParameters,
 *   BlobSASPermissions,
 *   StorageSharedKeyCredential,
 * } from '@azure/storage-blob'
 *
 * const account = process.env.AZURE_STORAGE_ACCOUNT
 * const accountKey = process.env.AZURE_STORAGE_KEY
 * const containerName = 'uploads'
 *
 * const sharedKeyCredential = new StorageSharedKeyCredential(account, accountKey)
 * const blobServiceClient = new BlobServiceClient(
 *   `https://${account}.blob.core.windows.net`,
 *   sharedKeyCredential
 * )
 *
 * app.post('/api/azure/sas', async (req, res) => {
 *   const { filename, contentType } = req.body
 *
 *   const blobName = `${Date.now()}-${filename}`
 *
 *   const sasToken = generateBlobSASQueryParameters(
 *     {
 *       containerName,
 *       blobName,
 *       permissions: BlobSASPermissions.parse('cw'), // create and write
 *       startsOn: new Date(),
 *       expiresOn: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
 *       contentType,
 *     },
 *     sharedKeyCredential
 *   ).toString()
 *
 *   const sasUrl = `https://${account}.blob.core.windows.net/${containerName}/${blobName}?${sasToken}`
 *   const publicUrl = `https://${account}.blob.core.windows.net/${containerName}/${blobName}`
 *
 *   res.json({ url: sasUrl, publicUrl })
 * })
 * ```
 */
