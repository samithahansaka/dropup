/**
 * Image processing utilities for dropup
 *
 * Usage:
 * ```tsx
 * import { useImageProcessor, compressImage, getImageInfo } from '@samithahansaka/dropup/image'
 *
 * const processor = useImageProcessor({
 *   maxWidth: 1920,
 *   maxHeight: 1080,
 *   quality: 0.8,
 * })
 *
 * const compressed = await processor.process(file)
 * ```
 */

import type {
  ImageProcessingOptions,
  ImageInfo,
  ProcessedImage,
} from '../../core/types'
import { getPlatform } from '../../core/platform'

export type { ImageProcessingOptions, ImageInfo, ProcessedImage }

/**
 * Get image information (dimensions, orientation)
 */
export async function getImageInfo(file: File): Promise<ImageInfo> {
  const platform = getPlatform()
  const dimensions = await platform.getImageDimensions(file)

  // Try to read EXIF orientation
  let orientation: number | undefined
  try {
    orientation = await readExifOrientation(file)
  } catch {
    // Ignore EXIF errors
  }

  return {
    width: dimensions.width,
    height: dimensions.height,
    orientation,
    type: file.type,
  }
}

/**
 * Compress/resize an image
 */
export async function compressImage(
  file: File,
  options: ImageProcessingOptions = {}
): Promise<ProcessedImage> {
  const {
    maxWidth = 1920,
    maxHeight = 1080,
    quality = 0.8,
    format = 'jpeg',
    fixOrientation = true,
    preserveAspectRatio = true,
  } = options

  // Get original dimensions
  const info = await getImageInfo(file)

  // Calculate new dimensions
  let newWidth = info.width
  let newHeight = info.height

  if (preserveAspectRatio) {
    if (newWidth > maxWidth || newHeight > maxHeight) {
      const ratio = Math.min(maxWidth / newWidth, maxHeight / newHeight)
      newWidth = Math.round(newWidth * ratio)
      newHeight = Math.round(newHeight * ratio)
    }
  } else {
    newWidth = Math.min(newWidth, maxWidth)
    newHeight = Math.min(newHeight, maxHeight)
  }

  // Load image
  const img = await loadImage(file)

  // Create canvas
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')

  if (!ctx) {
    throw new Error('Failed to get canvas context')
  }

  // Handle EXIF orientation
  if (fixOrientation && info.orientation && info.orientation > 1) {
    const { width, height, transform } = getOrientationTransform(
      newWidth,
      newHeight,
      info.orientation
    )
    canvas.width = width
    canvas.height = height
    ctx.setTransform(...transform)
  } else {
    canvas.width = newWidth
    canvas.height = newHeight
  }

  // Draw image
  ctx.drawImage(img, 0, 0, newWidth, newHeight)

  // Convert to blob
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b)
        else reject(new Error('Failed to create blob'))
      },
      `image/${format}`,
      quality
    )
  })

  return {
    blob,
    width: newWidth,
    height: newHeight,
    originalWidth: info.width,
    originalHeight: info.height,
  }
}

/**
 * Generate a preview/thumbnail for an image
 */
export async function generateThumbnail(
  file: File,
  maxSize: number = 200
): Promise<Blob> {
  const result = await compressImage(file, {
    maxWidth: maxSize,
    maxHeight: maxSize,
    quality: 0.7,
    format: 'jpeg',
  })
  return result.blob
}

/**
 * React hook for image processing
 */
export function useImageProcessor(defaultOptions: ImageProcessingOptions = {}) {
  return {
    /**
     * Process an image with the configured options
     */
    process: (file: File, options?: ImageProcessingOptions) =>
      compressImage(file, { ...defaultOptions, ...options }),

    /**
     * Get image information
     */
    getInfo: getImageInfo,

    /**
     * Generate a thumbnail
     */
    thumbnail: (file: File, maxSize?: number) =>
      generateThumbnail(file, maxSize),

    /**
     * Check if a file is a processable image
     */
    isImage: (file: File) => file.type.startsWith('image/'),
  }
}

// ============================================
// INTERNAL HELPERS
// ============================================

/**
 * Load an image from a file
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

/**
 * Read EXIF orientation from image file
 */
async function readExifOrientation(file: File): Promise<number | undefined> {
  // Only JPEG files have EXIF data
  if (!file.type.includes('jpeg') && !file.type.includes('jpg')) {
    return undefined
  }

  const buffer = await file.slice(0, 65536).arrayBuffer()
  const view = new DataView(buffer)

  // Check for JPEG SOI marker
  if (view.getUint16(0) !== 0xffd8) {
    return undefined
  }

  let offset = 2
  while (offset < view.byteLength) {
    const marker = view.getUint16(offset)

    // APP1 marker (EXIF)
    if (marker === 0xffe1) {
      const exifOffset = offset + 4

      // Check for "Exif\0\0"
      if (
        view.getUint32(exifOffset) === 0x45786966 &&
        view.getUint16(exifOffset + 4) === 0
      ) {
        const tiffOffset = exifOffset + 6
        const littleEndian = view.getUint16(tiffOffset) === 0x4949

        const ifdOffset = view.getUint32(tiffOffset + 4, littleEndian)
        const numEntries = view.getUint16(
          tiffOffset + ifdOffset,
          littleEndian
        )

        for (let i = 0; i < numEntries; i++) {
          const entryOffset = tiffOffset + ifdOffset + 2 + i * 12
          const tag = view.getUint16(entryOffset, littleEndian)

          // Orientation tag
          if (tag === 0x0112) {
            return view.getUint16(entryOffset + 8, littleEndian)
          }
        }
      }
    }

    offset += 2 + view.getUint16(offset + 2)
  }

  return undefined
}

/**
 * Get canvas transform for EXIF orientation
 */
function getOrientationTransform(
  width: number,
  height: number,
  orientation: number
): {
  width: number
  height: number
  transform: [number, number, number, number, number, number]
} {
  switch (orientation) {
    case 2: // Flip horizontal
      return { width, height, transform: [-1, 0, 0, 1, width, 0] }
    case 3: // Rotate 180
      return { width, height, transform: [-1, 0, 0, -1, width, height] }
    case 4: // Flip vertical
      return { width, height, transform: [1, 0, 0, -1, 0, height] }
    case 5: // Rotate 90 CW + flip horizontal
      return { width: height, height: width, transform: [0, 1, 1, 0, 0, 0] }
    case 6: // Rotate 90 CW
      return { width: height, height: width, transform: [0, 1, -1, 0, height, 0] }
    case 7: // Rotate 90 CCW + flip horizontal
      return {
        width: height,
        height: width,
        transform: [0, -1, -1, 0, height, width],
      }
    case 8: // Rotate 90 CCW
      return { width: height, height: width, transform: [0, -1, 1, 0, 0, width] }
    default: // Normal (1) or unknown
      return { width, height, transform: [1, 0, 0, 1, 0, 0] }
  }
}
