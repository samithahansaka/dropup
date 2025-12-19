import type {
  FileValidationOptions,
  ValidationResult,
  ValidationError,
  PlatformAdapter,
  NativeFileReference,
} from './types'
import { matchesAccept, isImageFile } from './utils/file'

/**
 * Validate files against the provided options
 */
export async function validateFiles(
  files: File[],
  options: FileValidationOptions,
  platform: PlatformAdapter
): Promise<ValidationResult> {
  const errors: ValidationError[] = []
  const validFiles: File[] = []

  const {
    accept,
    maxSize,
    minSize,
    maxFiles,
    maxWidth,
    maxHeight,
    minWidth,
    minHeight,
    customRules,
  } = options

  // Check max files limit
  if (maxFiles !== undefined && files.length > maxFiles) {
    const excessFiles = files.slice(maxFiles)
    for (const file of excessFiles) {
      errors.push({
        code: 'too-many-files',
        message: `Maximum ${maxFiles} file(s) allowed`,
        file,
      })
    }
    // Only process files up to the limit
    files = files.slice(0, maxFiles)
  }

  // Validate each file
  for (const file of files) {
    const fileErrors = await validateFile(file, {
      accept,
      maxSize,
      minSize,
      maxWidth,
      maxHeight,
      minWidth,
      minHeight,
      customRules,
    }, platform)

    if (fileErrors.length > 0) {
      errors.push(...fileErrors)
    } else {
      validFiles.push(file)
    }
  }

  return {
    valid: errors.length === 0,
    validFiles,
    errors,
  }
}

/**
 * Validate a single file
 */
async function validateFile(
  file: File,
  options: Omit<FileValidationOptions, 'maxFiles'>,
  platform: PlatformAdapter
): Promise<ValidationError[]> {
  const errors: ValidationError[] = []

  const {
    accept,
    maxSize,
    minSize,
    maxWidth,
    maxHeight,
    minWidth,
    minHeight,
    customRules,
  } = options

  // Type validation
  if (accept && !matchesAccept(file.type, accept)) {
    errors.push({
      code: 'file-invalid-type',
      message: `File type "${file.type}" is not accepted`,
      file,
    })
  }

  // Size validation - max
  if (maxSize !== undefined && file.size > maxSize) {
    errors.push({
      code: 'file-too-large',
      message: `File size ${formatBytes(file.size)} exceeds maximum ${formatBytes(maxSize)}`,
      file,
    })
  }

  // Size validation - min
  if (minSize !== undefined && file.size < minSize) {
    errors.push({
      code: 'file-too-small',
      message: `File size ${formatBytes(file.size)} is below minimum ${formatBytes(minSize)}`,
      file,
    })
  }

  // Image dimension validation
  if (
    isImageFile(file) &&
    (maxWidth || maxHeight || minWidth || minHeight)
  ) {
    try {
      const dimensions = await platform.getImageDimensions(file)

      if (maxWidth && dimensions.width > maxWidth) {
        errors.push({
          code: 'image-dimensions-invalid',
          message: `Image width ${dimensions.width}px exceeds maximum ${maxWidth}px`,
          file,
        })
      }

      if (maxHeight && dimensions.height > maxHeight) {
        errors.push({
          code: 'image-dimensions-invalid',
          message: `Image height ${dimensions.height}px exceeds maximum ${maxHeight}px`,
          file,
        })
      }

      if (minWidth && dimensions.width < minWidth) {
        errors.push({
          code: 'image-dimensions-invalid',
          message: `Image width ${dimensions.width}px is below minimum ${minWidth}px`,
          file,
        })
      }

      if (minHeight && dimensions.height < minHeight) {
        errors.push({
          code: 'image-dimensions-invalid',
          message: `Image height ${dimensions.height}px is below minimum ${minHeight}px`,
          file,
        })
      }
    } catch (err) {
      // If we can't get dimensions, skip dimension validation
      console.warn('dropup: Could not get image dimensions for validation', err)
    }
  }

  // Custom validation rules
  if (customRules && customRules.length > 0) {
    for (const rule of customRules) {
      try {
        const result = await rule.validate(file)

        if (result === false) {
          errors.push({
            code: 'custom-validation-failed',
            message: `Validation failed: ${rule.name}`,
            file,
            rule: rule.name,
          })
        } else if (typeof result === 'string') {
          errors.push({
            code: 'custom-validation-failed',
            message: result,
            file,
            rule: rule.name,
          })
        }
      } catch (err) {
        errors.push({
          code: 'custom-validation-failed',
          message: err instanceof Error ? err.message : `Validation error: ${rule.name}`,
          file,
          rule: rule.name,
        })
      }
    }
  }

  return errors
}

/**
 * Check if drag event contains valid file types
 */
export function checkDragTypes(
  dataTransfer: DataTransfer,
  accept?: string | string[]
): { hasFiles: boolean; isAccepted: boolean } {
  const items = dataTransfer.items
  let hasFiles = false
  let isAccepted = true

  if (items && items.length > 0) {
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      if (item?.kind === 'file') {
        hasFiles = true
        if (accept && item.type && !matchesAccept(item.type, accept)) {
          isAccepted = false
        }
      }
    }
  } else if (dataTransfer.types) {
    // Fallback for browsers that don't support items
    hasFiles = dataTransfer.types.includes('Files')
  }

  return { hasFiles, isAccepted }
}

/**
 * Format bytes to human readable string
 */
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'

  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

/**
 * Create common validation rules
 */
export const commonRules = {
  /**
   * Validate that file name doesn't contain special characters
   */
  safeFileName: {
    name: 'safeFileName',
    validate: (file: File | NativeFileReference) => {
      const invalidChars = /[<>:"/\\|?*\x00-\x1F]/
      if (invalidChars.test(file.name)) {
        return 'File name contains invalid characters'
      }
      return true
    },
  },

  /**
   * Validate file extension matches MIME type
   */
  extensionMatchesMime: {
    name: 'extensionMatchesMime',
    validate: (file: File | NativeFileReference) => {
      const extension = file.name.split('.').pop()?.toLowerCase()
      const type = file.type.toLowerCase()

      // Common extension to MIME type mappings
      const mimeMap: Record<string, string[]> = {
        jpg: ['image/jpeg'],
        jpeg: ['image/jpeg'],
        png: ['image/png'],
        gif: ['image/gif'],
        webp: ['image/webp'],
        pdf: ['application/pdf'],
        doc: ['application/msword'],
        docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        xls: ['application/vnd.ms-excel'],
        xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
        mp4: ['video/mp4'],
        mp3: ['audio/mpeg'],
        zip: ['application/zip', 'application/x-zip-compressed'],
      }

      if (extension && mimeMap[extension]) {
        if (!mimeMap[extension].includes(type)) {
          return `File extension .${extension} doesn't match content type ${type}`
        }
      }

      return true
    },
  },

  /**
   * Validate image aspect ratio
   * Note: Full implementation requires platform adapter for dimension checking
   */
  aspectRatio: (_ratio: number, _tolerance = 0.1) => ({
    name: 'aspectRatio',
    validate: async (file: File | NativeFileReference) => {
      if (!file.type.startsWith('image/')) return true

      // This would need platform adapter, so returning true for now
      // Actual implementation would use platform.getImageDimensions
      return true
    },
  }),
}
