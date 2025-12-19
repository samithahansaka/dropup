/**
 * Generate a unique ID for files
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
}

/**
 * Normalize accept prop to comma-separated string for input accept attribute
 */
export function normalizeAccept(
  accept?: string | string[]
): string | undefined {
  if (!accept) return undefined
  if (typeof accept === 'string') return accept
  return accept.join(',')
}

/**
 * Check if a file type matches an accept pattern
 * Supports wildcards like 'image/*'
 */
export function matchesAccept(
  fileType: string,
  accept?: string | string[]
): boolean {
  if (!accept) return true

  const patterns = typeof accept === 'string' ? [accept] : accept

  return patterns.some((pattern) => {
    // Exact match
    if (pattern === fileType) return true

    // Wildcard match (e.g., 'image/*')
    if (pattern.endsWith('/*')) {
      const category = pattern.slice(0, -2)
      return fileType.startsWith(category + '/')
    }

    // Extension match (e.g., '.pdf')
    if (pattern.startsWith('.')) {
      const ext = pattern.toLowerCase()
      // This is a simplified check; in the browser, we rely on the input's accept
      return fileType.includes(ext.slice(1))
    }

    return false
  })
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const k = 1024
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${units[i]}`
}

/**
 * Get file extension from filename
 */
export function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.')
  if (lastDot === -1) return ''
  return filename.slice(lastDot + 1).toLowerCase()
}

/**
 * Check if file is an image based on MIME type
 */
export function isImageFile(file: File | { type: string }): boolean {
  return file.type.startsWith('image/')
}

/**
 * Check if file is a video based on MIME type
 */
export function isVideoFile(file: File | { type: string }): boolean {
  return file.type.startsWith('video/')
}

/**
 * Calculate number of chunks for a file
 */
export function calculateChunks(
  fileSize: number,
  chunkSize: number
): number {
  return Math.ceil(fileSize / chunkSize)
}

/**
 * Get chunk boundaries
 */
export function getChunkBoundaries(
  fileSize: number,
  chunkSize: number,
  chunkIndex: number
): { start: number; end: number } {
  const start = chunkIndex * chunkSize
  const end = Math.min(start + chunkSize, fileSize)
  return { start, end }
}
