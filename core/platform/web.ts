import type {
  PlatformAdapter,
  PlatformUploadOptions,
  PlatformUploadHandle,
  PlatformUploadResponse,
  ImageProcessingOptions,
  NativeFileReference,
} from '../types'

/**
 * Web platform adapter using native browser APIs
 */
export const webPlatform: PlatformAdapter = {
  name: 'web',

  /**
   * Read file as ArrayBuffer
   */
  async readAsArrayBuffer(
    file: File | NativeFileReference
  ): Promise<ArrayBuffer> {
    return (file as File).arrayBuffer()
  },

  /**
   * Read file as Data URL (base64)
   */
  readAsDataURL(file: File | NativeFileReference): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file as File)
    })
  },

  /**
   * Create blob URL for preview
   */
  createObjectURL(file: File | Blob | NativeFileReference): string {
    return URL.createObjectURL(file as File | Blob)
  },

  /**
   * Revoke blob URL to free memory
   */
  revokeObjectURL(url: string): void {
    URL.revokeObjectURL(url)
  },

  /**
   * Upload file using XMLHttpRequest for progress support
   */
  upload(options: PlatformUploadOptions): PlatformUploadHandle {
    const xhr = new XMLHttpRequest()
    let aborted = false

    const promise = new Promise<PlatformUploadResponse>((resolve, reject) => {
      xhr.open(options.method, options.url)

      // Set headers
      Object.entries(options.headers).forEach(([key, value]) => {
        xhr.setRequestHeader(key, value)
      })

      // Set timeout
      if (options.timeout) {
        xhr.timeout = options.timeout
      }

      // Set credentials
      if (options.withCredentials) {
        xhr.withCredentials = true
      }

      // Progress handler
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && options.onProgress) {
          options.onProgress(e.loaded, e.total)
        }
      }

      // Success handler
      xhr.onload = () => {
        const headers: Record<string, string> = {}
        xhr
          .getAllResponseHeaders()
          .split('\r\n')
          .forEach((line) => {
            const [key, value] = line.split(': ')
            if (key && value) {
              headers[key.toLowerCase()] = value
            }
          })

        let body: unknown
        try {
          body = JSON.parse(xhr.responseText)
        } catch {
          body = xhr.responseText
        }

        resolve({
          status: xhr.status,
          headers,
          body,
        })
      }

      // Error handlers
      xhr.onerror = () => {
        if (!aborted) {
          reject(new Error('Network error'))
        }
      }

      xhr.ontimeout = () => {
        reject(new Error('Request timeout'))
      }

      // Abort signal handling
      if (options.signal) {
        options.signal.addEventListener('abort', () => {
          aborted = true
          xhr.abort()
          reject(new DOMException('Aborted', 'AbortError'))
        })
      }

      // Send request
      xhr.send(options.body as XMLHttpRequestBodyInit)
    })

    return {
      promise,
      abort: () => {
        aborted = true
        xhr.abort()
      },
    }
  },

  /**
   * Get image dimensions
   */
  getImageDimensions(
    file: File | NativeFileReference
  ): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      const url = URL.createObjectURL(file as File)

      img.onload = () => {
        URL.revokeObjectURL(url)
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight,
        })
      }

      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Failed to load image'))
      }

      img.src = url
    })
  },

  /**
   * Compress image using canvas
   */
  async compressImage(
    file: File | NativeFileReference,
    options: ImageProcessingOptions
  ): Promise<Blob> {
    const {
      maxWidth = 1920,
      maxHeight = 1080,
      quality = 0.8,
      format = 'jpeg',
    } = options

    // Load image
    const img = await loadImage(file as File)

    // Calculate new dimensions
    let { width, height } = img

    if (width > maxWidth || height > maxHeight) {
      const ratio = Math.min(maxWidth / width, maxHeight / height)
      width = Math.round(width * ratio)
      height = Math.round(height * ratio)
    }

    // Create canvas and draw
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Failed to get canvas context')
    }

    ctx.drawImage(img, 0, 0, width, height)

    // Convert to blob
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob)
          } else {
            reject(new Error('Failed to compress image'))
          }
        },
        `image/${format}`,
        quality
      )
    })
  },
}

/**
 * Load image from file
 */
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }

    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image'))
    }

    img.src = url
  })
}
