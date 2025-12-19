// Main hook
export { useDropup } from '../hooks/useDropup'

// Types
export type {
  // File types
  FileId,
  DropupFile,
  FileStatus,
  NativeFileReference,

  // Validation types
  ValidationRule,
  FileValidationOptions,
  ValidationResult,
  ValidationError,
  ValidationErrorCode,

  // Upload types
  UploadStrategy,
  UploadOptions,
  ChunkedUploadOptions,
  ChunkUrlParams,
  ChunkUploadInfo,
  ChunksCompleteParams,
  UploadedPart,
  ChunksCompleteResult,
  ChunkEventParams,
  ChunkErrorParams,

  // Retry types
  RetryOptions,

  // Presigned URL types
  PresignedUrlOptions,
  PresignedUrlResult,

  // Error types
  DropupError,
  ErrorCode,

  // Hook types
  UseDropupOptions,
  UseDropupReturn,
  DropupActions,
  DropupState,
  OverallStatus,
  StatusCounts,
  DropZoneProps,
  InputProps,

  // Image types
  ImageProcessingOptions,
  ImageInfo,
  ProcessedImage,

  // Platform types
  PlatformAdapter,
  PlatformUploadOptions,
  PlatformUploadHandle,
  PlatformUploadResponse,

  // Uploader types
  Uploader,
  UploaderOptions,
  UploadResult,
} from '../core/types'

// Error helper
export { createDropupError } from '../core/types'

// Validation utilities
export { validateFiles, checkDragTypes, commonRules } from '../core/validation'

// File utilities
export {
  generateId,
  normalizeAccept,
  matchesAccept,
  formatFileSize,
  getFileExtension,
  isImageFile,
  isVideoFile,
  calculateChunks,
  getChunkBoundaries,
} from '../core/utils/file'

// Uploader factories
export {
  createSimpleUploader,
  createPresignedUploader,
} from '../core/upload/simple'

// Retry utilities
export { withRetry, createRetryController } from '../core/upload/retry'

// Chunked upload utilities
export {
  uploadChunked,
  createChunkedUploader,
  resumeChunkedUpload,
  abortChunkedUpload,
} from '../core/upload/chunked'

// Platform utilities
export {
  getPlatform,
  setPlatform,
  isBrowser,
  isReactNative,
  isSSR,
} from '../core/platform'
