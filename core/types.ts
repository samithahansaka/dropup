import type { HTMLAttributes, InputHTMLAttributes, RefObject } from 'react'

// ============================================
// FILE TYPES
// ============================================

export type FileId = string

export interface DropupFile {
  /** Unique identifier for this file */
  id: FileId
  /** Original File object (browser) or file reference (React Native) */
  file: File | NativeFileReference
  /** File name */
  name: string
  /** File size in bytes */
  size: number
  /** MIME type */
  type: string
  /** Preview URL (data URL or blob URL) */
  preview?: string
  /** Upload progress (0-100) */
  progress: number
  /** Upload status */
  status: FileStatus
  /** Error if upload failed */
  error?: DropupError
  /** Metadata attached to this file */
  meta?: Record<string, unknown>
  /** Upload URL returned by server (after successful upload) */
  uploadedUrl?: string
  /** Server response data */
  response?: unknown
}

export type FileStatus =
  | 'idle' // Not started
  | 'validating' // Running validation
  | 'pending' // Queued for upload
  | 'uploading' // Currently uploading
  | 'paused' // Upload paused (for resumable)
  | 'processing' // Server-side processing
  | 'complete' // Upload successful
  | 'error' // Upload failed

/** React Native file reference */
export interface NativeFileReference {
  uri: string
  name: string
  type: string
  size?: number
}

// ============================================
// VALIDATION TYPES
// ============================================

export interface ValidationRule {
  /** Rule identifier */
  name: string
  /** Validation function - returns true if valid, string error message if invalid */
  validate: (
    file: File | NativeFileReference
  ) => boolean | string | Promise<boolean | string>
}

export interface FileValidationOptions {
  /** Accepted MIME types (e.g., ['image/*', 'application/pdf']) */
  accept?: string | string[]
  /** Maximum file size in bytes */
  maxSize?: number
  /** Minimum file size in bytes */
  minSize?: number
  /** Maximum number of files */
  maxFiles?: number
  /** Image-specific: max width in pixels */
  maxWidth?: number
  /** Image-specific: max height in pixels */
  maxHeight?: number
  /** Image-specific: min width in pixels */
  minWidth?: number
  /** Image-specific: min height in pixels */
  minHeight?: number
  /** Custom validation rules */
  customRules?: ValidationRule[]
}

export interface ValidationResult {
  valid: boolean
  validFiles: File[]
  errors: ValidationError[]
}

export interface ValidationError {
  code: ValidationErrorCode
  message: string
  file: File | NativeFileReference
  rule?: string
}

export type ValidationErrorCode =
  | 'file-invalid-type'
  | 'file-too-large'
  | 'file-too-small'
  | 'too-many-files'
  | 'image-dimensions-invalid'
  | 'custom-validation-failed'

// ============================================
// UPLOAD TYPES
// ============================================

export type UploadStrategy = 'simple' | 'chunked' | 'tus' | 'custom'

export interface UploadOptions {
  /** Upload endpoint URL */
  url: string
  /** HTTP method (default: POST) */
  method?: 'POST' | 'PUT' | 'PATCH'
  /** Additional headers */
  headers?:
    | Record<string, string>
    | (() => Record<string, string> | Promise<Record<string, string>>)
  /** Form field name for the file (default: 'file') */
  fieldName?: string
  /** Additional form data to send */
  formData?: Record<string, string | Blob>
  /** Upload strategy */
  strategy?: UploadStrategy
  /** Timeout in milliseconds */
  timeout?: number
  /** Enable credentials (cookies) */
  withCredentials?: boolean
}

export interface ChunkedUploadOptions extends UploadOptions {
  /** Chunk size in bytes (default: 5MB) */
  chunkSize?: number
  /** Number of parallel chunk uploads (default: 3) */
  parallelChunks?: number
  /** Callback to get upload URLs for each chunk */
  getChunkUploadUrl?: (params: ChunkUrlParams) => Promise<ChunkUploadInfo>
  /** Callback when all chunks uploaded - for finalizing multipart upload */
  onChunksComplete?: (params: ChunksCompleteParams) => Promise<ChunksCompleteResult>
  /** Custom function to initiate multipart upload */
  initiate?: (
    file: DropupFile,
    params: { totalChunks: number; chunkSize: number }
  ) => Promise<{ uploadId: string }>
  /** Custom function to upload a chunk */
  uploadChunk?: (
    chunk: Blob,
    params: {
      uploadId: string
      chunkIndex: number
      totalChunks: number
      start: number
      end: number
    }
  ) => Promise<{ etag?: string }>
  /** Custom function to complete the multipart upload */
  complete?: (
    uploadId: string,
    params: { parts: { partNumber: number; etag: string }[] }
  ) => Promise<UploadResult>
  /** Callback when a single chunk completes */
  onChunkComplete?: (params: ChunkEventParams) => void
  /** Callback when a chunk upload fails */
  onChunkError?: (params: ChunkErrorParams) => void
}

export interface ChunkEventParams {
  chunkIndex: number
  totalChunks: number
  uploadId: string
}

export interface ChunkErrorParams extends ChunkEventParams {
  error: DropupError
}

export interface ChunkUrlParams {
  file: DropupFile
  chunkIndex: number
  totalChunks: number
  chunkSize: number
  start: number
  end: number
}

export interface ChunkUploadInfo {
  url: string
  headers?: Record<string, string>
}

export interface ChunksCompleteParams {
  file: DropupFile
  parts: UploadedPart[]
  uploadId?: string
}

export interface UploadedPart {
  partNumber: number
  etag: string
  size: number
}

export interface ChunksCompleteResult {
  url: string
  [key: string]: unknown
}

// ============================================
// RETRY TYPES
// ============================================

export interface RetryOptions {
  /** Maximum number of retries (default: 3) */
  maxRetries?: number
  /** Initial delay in ms (default: 1000) */
  initialDelay?: number
  /** Maximum delay in ms (default: 30000) */
  maxDelay?: number
  /** Backoff multiplier (default: 2) */
  backoffMultiplier?: number
  /** Jitter factor 0-1 (default: 0.1) */
  jitter?: number
  /** HTTP status codes to retry on (default: [408, 429, 500, 502, 503, 504]) */
  retryStatusCodes?: number[]
  /** Custom retry condition */
  shouldRetry?: (error: DropupError, attempt: number) => boolean
}

// ============================================
// PRESIGNED URL TYPES
// ============================================

export interface PresignedUrlOptions {
  /** Callback to get presigned URL before upload */
  getPresignedUrl: (file: DropupFile) => Promise<PresignedUrlResult>
}

export interface PresignedUrlResult {
  /** The presigned URL to upload to */
  url: string
  /** HTTP method to use (default: PUT for presigned) */
  method?: 'PUT' | 'POST'
  /** Headers required for the upload */
  headers?: Record<string, string>
  /** Form fields for POST uploads (S3 POST policy) */
  fields?: Record<string, string>
  /** Final URL where file will be accessible */
  publicUrl?: string
}

// ============================================
// ERROR TYPES
// ============================================

export interface DropupError extends Error {
  code: ErrorCode
  fileId?: FileId
  httpStatus?: number
  retryable?: boolean
  details?: Record<string, unknown>
}

export type ErrorCode =
  | 'VALIDATION_FAILED'
  | 'UPLOAD_FAILED'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'ABORTED'
  | 'CHUNK_FAILED'
  | 'PRESIGNED_URL_FAILED'
  | 'SERVER_ERROR'
  | 'UNKNOWN'

export function createDropupError(
  message: string,
  code: ErrorCode,
  options?: Partial<Omit<DropupError, 'name' | 'message' | 'code'>>
): DropupError {
  const error = new Error(message) as DropupError
  error.name = 'DropupError'
  error.code = code
  error.retryable = options?.retryable
  error.fileId = options?.fileId
  error.httpStatus = options?.httpStatus
  error.details = options?.details
  return error
}

// ============================================
// HOOK TYPES
// ============================================

export interface UseDropupOptions extends FileValidationOptions {
  /** Upload configuration */
  upload?: UploadOptions | ChunkedUploadOptions
  /** Presigned URL configuration (alternative to upload.url) */
  presignedUrl?: PresignedUrlOptions
  /** Retry configuration */
  retry?: RetryOptions
  /** Auto-upload files when added */
  autoUpload?: boolean
  /** Allow multiple files */
  multiple?: boolean
  /** Disabled state */
  disabled?: boolean
  /** Generate previews for images */
  generatePreviews?: boolean
  /** Max preview dimension (width/height) in pixels */
  previewMaxSize?: number

  // Callbacks
  onFilesAdded?: (files: DropupFile[]) => void
  onFileRemoved?: (file: DropupFile) => void
  onUploadStart?: (file: DropupFile) => void
  onUploadProgress?: (file: DropupFile, progress: number) => void
  onUploadComplete?: (file: DropupFile) => void
  onUploadError?: (file: DropupFile, error: DropupError) => void
  onAllComplete?: (files: DropupFile[]) => void
  onValidationError?: (errors: ValidationError[]) => void
}

export interface UseDropupReturn {
  /** All files in the upload queue */
  files: DropupFile[]

  /** Actions to control uploads */
  actions: DropupActions

  /** Current state */
  state: DropupState

  /** Props spreader for drop zone element */
  getDropProps: <E extends HTMLElement = HTMLDivElement>(
    props?: HTMLAttributes<E>
  ) => DropZoneProps<E>

  /** Props spreader for hidden file input */
  getInputProps: (
    props?: InputHTMLAttributes<HTMLInputElement>
  ) => InputProps

  /** Open file dialog programmatically */
  openFileDialog: () => void
}

export interface DropupActions {
  /** Start uploading all pending files */
  upload: () => Promise<void>
  /** Upload a specific file */
  uploadFile: (fileId: FileId) => Promise<void>
  /** Cancel all uploads */
  cancel: () => void
  /** Cancel a specific file upload */
  cancelFile: (fileId: FileId) => void
  /** Pause all uploads (chunked/tus only) */
  pause: () => void
  /** Pause a specific file upload */
  pauseFile: (fileId: FileId) => void
  /** Resume paused uploads */
  resume: () => void
  /** Resume a specific file upload */
  resumeFile: (fileId: FileId) => void
  /** Retry failed uploads */
  retry: () => void
  /** Retry a specific file */
  retryFile: (fileId: FileId) => void
  /** Remove a file from the queue */
  remove: (fileId: FileId) => void
  /** Remove all files */
  reset: () => void
  /** Add files programmatically */
  addFiles: (files: File[] | FileList | NativeFileReference[]) => void
  /** Update file metadata */
  updateFileMeta: (fileId: FileId, meta: Record<string, unknown>) => void
}

export interface DropupState {
  /** Overall upload progress (0-100) */
  progress: number
  /** Whether any file is currently uploading */
  isUploading: boolean
  /** Whether drag is active over drop zone */
  isDragActive: boolean
  /** Whether drag contains accepted file types */
  isDragAccept: boolean
  /** Whether drag contains rejected file types */
  isDragReject: boolean
  /** Current error (if any) */
  error: DropupError | null
  /** Upload status summary */
  status: OverallStatus
  /** Count of files by status */
  counts: StatusCounts
}

export type OverallStatus =
  | 'idle'
  | 'validating'
  | 'ready'
  | 'uploading'
  | 'paused'
  | 'complete'
  | 'error'

export interface StatusCounts {
  total: number
  pending: number
  uploading: number
  paused: number
  complete: number
  error: number
}

export interface DropZoneProps<E extends HTMLElement>
  extends HTMLAttributes<E> {
  ref: RefObject<E>
  onDragEnter: (e: React.DragEvent<E>) => void
  onDragOver: (e: React.DragEvent<E>) => void
  onDragLeave: (e: React.DragEvent<E>) => void
  onDrop: (e: React.DragEvent<E>) => void
  onClick: (e: React.MouseEvent<E>) => void
  onKeyDown: (e: React.KeyboardEvent<E>) => void
  tabIndex: number
  role: string
  'aria-disabled'?: boolean
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  ref: RefObject<HTMLInputElement | null>
  type: 'file'
  accept?: string
  multiple?: boolean
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  style: React.CSSProperties
  tabIndex: number
  'aria-hidden': boolean
}

// ============================================
// IMAGE PROCESSING TYPES
// ============================================

export interface ImageProcessingOptions {
  /** Maximum width */
  maxWidth?: number
  /** Maximum height */
  maxHeight?: number
  /** Quality (0-1, for JPEG/WebP) */
  quality?: number
  /** Output format */
  format?: 'jpeg' | 'png' | 'webp'
  /** Fix EXIF orientation */
  fixOrientation?: boolean
  /** Preserve aspect ratio */
  preserveAspectRatio?: boolean
}

export interface ImageInfo {
  width: number
  height: number
  orientation?: number
  type: string
}

export interface ProcessedImage {
  blob: Blob
  width: number
  height: number
  originalWidth: number
  originalHeight: number
}

// ============================================
// CLOUD STORAGE TYPES
// ============================================

export interface S3UploadOptions {
  /** AWS region */
  region?: string
  /** S3 bucket name */
  bucket?: string
  /** Object key/path */
  key?: string | ((file: DropupFile) => string)
  /** ACL (default: private) */
  acl?: 'private' | 'public-read' | 'public-read-write'
  /** Content-Type */
  contentType?: string
  /** Server-side encryption */
  serverSideEncryption?: 'AES256' | 'aws:kms'
  /** Custom endpoint (for R2, MinIO, DigitalOcean Spaces) */
  endpoint?: string
  /** Force path style (required for some S3-compatible services) */
  forcePathStyle?: boolean
  /** Callback to get presigned URL from your backend */
  getPresignedUrl: (file: DropupFile) => Promise<S3PresignedUrl>
}

export interface S3PresignedUrl {
  url: string
  fields?: Record<string, string>
  publicUrl?: string
}

export interface GCSUploadOptions {
  /** GCS bucket name */
  bucket?: string
  /** Object path */
  path?: string | ((file: DropupFile) => string)
  /** Callback to get signed URL from your backend */
  getSignedUrl: (file: DropupFile) => Promise<string>
}

export interface AzureBlobUploadOptions {
  /** Storage account name */
  account?: string
  /** Container name */
  container?: string
  /** Blob path */
  path?: string | ((file: DropupFile) => string)
  /** Callback to get SAS URL from your backend */
  getSasUrl: (file: DropupFile) => Promise<string>
}

// ============================================
// TUS TYPES
// ============================================

export interface TusUploadOptions {
  /** tus server endpoint */
  endpoint: string
  /** Chunk size for tus uploads */
  chunkSize?: number
  /** Retry delays in ms */
  retryDelays?: number[]
  /** Enable fingerprinting for resume */
  fingerprint?: boolean
  /** Storage key prefix for resume data */
  storageKey?: string
  /** Remove fingerprint on success */
  removeFingerprintOnSuccess?: boolean
  /** Additional headers */
  headers?:
    | Record<string, string>
    | (() => Record<string, string> | Promise<Record<string, string>>)
  /** Metadata to send with upload */
  metadata?: Record<string, string>
  /** Parallel upload chunks */
  parallelUploads?: number
}

// ============================================
// PLATFORM ABSTRACTION TYPES
// ============================================

export interface PlatformAdapter {
  /** Platform identifier */
  name: 'web' | 'native' | 'ssr'
  /** Read file as ArrayBuffer */
  readAsArrayBuffer: (
    file: File | NativeFileReference
  ) => Promise<ArrayBuffer>
  /** Read file as Data URL */
  readAsDataURL: (file: File | NativeFileReference) => Promise<string>
  /** Create blob URL for preview */
  createObjectURL: (file: File | NativeFileReference | Blob) => string
  /** Revoke blob URL */
  revokeObjectURL: (url: string) => void
  /** Upload file/chunk */
  upload: (options: PlatformUploadOptions) => PlatformUploadHandle
  /** Get image dimensions */
  getImageDimensions: (
    file: File | NativeFileReference
  ) => Promise<{ width: number; height: number }>
  /** Compress image */
  compressImage?: (
    file: File | NativeFileReference,
    options: ImageProcessingOptions
  ) => Promise<Blob>
}

export interface PlatformUploadOptions {
  url: string
  method: string
  headers: Record<string, string>
  body: BodyInit | FormData
  onProgress?: (loaded: number, total: number) => void
  signal?: AbortSignal
  timeout?: number
  withCredentials?: boolean
}

export interface PlatformUploadHandle {
  promise: Promise<PlatformUploadResponse>
  abort: () => void
}

export interface PlatformUploadResponse {
  status: number
  headers: Record<string, string>
  body: unknown
}

// ============================================
// UPLOADER INTERFACE
// ============================================

export interface Uploader {
  upload: (
    file: DropupFile,
    options: UploaderOptions
  ) => Promise<UploadResult>
}

export interface UploaderOptions {
  signal?: AbortSignal
  onProgress?: (progress: number) => void
  platform: PlatformAdapter
}

export interface UploadResult {
  url?: string
  response?: unknown
}
