import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react'
import type {
  UseDropupOptions,
  UseDropupReturn,
  DropupFile,
  DropupActions,
  DropupState as ComputedState,
  DropZoneProps,
  InputProps,
  FileId,
  OverallStatus,
  NativeFileReference,
  PlatformAdapter,
  DropupError,
  ErrorCode,
} from '../core/types'
import {
  dropupReducer,
  initialState,
  selectStatusCounts,
  selectOverallProgress,
  selectIsUploading,
} from '../core/state'
import { validateFiles, checkDragTypes } from '../core/validation'
import { createSimpleUploader, createPresignedUploader } from '../core/upload/simple'
import { getPlatform } from '../core/platform'
import { generateId, normalizeAccept, isImageFile } from '../core/utils/file'

/**
 * Main hook for file uploads with drag-and-drop support
 */
export function useDropup(options: UseDropupOptions = {}): UseDropupReturn {
  const {
    // Validation options
    accept,
    maxSize,
    minSize,
    maxFiles,
    maxWidth,
    maxHeight,
    minWidth,
    minHeight,
    customRules,

    // Upload options
    autoUpload = false,
    multiple = true,
    disabled = false,
    generatePreviews = true,

    // Callbacks
    onFilesAdded,
    onFileRemoved,
    onUploadStart,
    onUploadProgress,
    onUploadComplete,
    onUploadError,
    onAllComplete,
    onValidationError,
  } = options

  // State management
  const [state, dispatch] = useReducer(dropupReducer, initialState)

  // Refs
  const inputRef = useRef<HTMLInputElement>(null)
  const dropRef = useRef<HTMLDivElement>(null)
  const abortControllersRef = useRef<Map<FileId, AbortController>>(new Map())
  const optionsRef = useRef(options)
  const platformRef = useRef<PlatformAdapter | null>(null)
  const filesRef = useRef<DropupFile[]>([])
  const uploadFilesInternalRef = useRef<(fileIds?: FileId[]) => Promise<void>>(undefined)

  // Update refs
  optionsRef.current = options
  filesRef.current = state.files

  // Get platform adapter (lazy initialization for SSR)
  const getPlatformAdapter = useCallback((): PlatformAdapter => {
    if (!platformRef.current) {
      platformRef.current = getPlatform()
    }
    return platformRef.current
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    const abortControllers = abortControllersRef.current
    return () => {
      // Revoke all preview URLs
      const platform = platformRef.current
      const files = filesRef.current
      if (platform) {
        files.forEach((file) => {
          if (file.preview) {
            platform.revokeObjectURL(file.preview)
          }
        })
      }
      // Abort all uploads
      abortControllers.forEach((controller) => controller.abort())
      abortControllers.clear()
    }
  }, [])

  // Generate preview for image files
  const generatePreview = useCallback(
    async (file: File): Promise<string | undefined> => {
      if (!generatePreviews || !isImageFile(file)) {
        return undefined
      }

      try {
        const platform = getPlatformAdapter()
        return platform.createObjectURL(file)
      } catch {
        return undefined
      }
    },
    [generatePreviews, getPlatformAdapter]
  )

  // Process and add files
  const processFiles = useCallback(
    async (rawFiles: File[] | FileList) => {
      if (disabled) return

      const platform = getPlatformAdapter()
      const filesArray = Array.from(rawFiles)

      // Validate files
      const validationResult = await validateFiles(
        filesArray,
        {
          accept,
          maxSize,
          minSize,
          maxFiles: maxFiles
            ? Math.max(0, maxFiles - state.files.length)
            : undefined,
          maxWidth,
          maxHeight,
          minWidth,
          minHeight,
          customRules,
        },
        platform
      )

      if (validationResult.errors.length > 0) {
        onValidationError?.(validationResult.errors)
        if (!validationResult.validFiles.length) return
      }

      // Create DropupFile objects
      const dropupFiles: DropupFile[] = await Promise.all(
        validationResult.validFiles.map(async (file) => {
          const id = generateId()
          const preview = await generatePreview(file)

          return {
            id,
            file,
            name: file.name,
            size: file.size,
            type: file.type,
            preview,
            progress: 0,
            status: 'idle' as const,
          }
        })
      )

      dispatch({ type: 'ADD_FILES', payload: dropupFiles })
      onFilesAdded?.(dropupFiles)

      if (autoUpload && dropupFiles.length > 0) {
        // Trigger upload after state update using ref to avoid circular dependency
        setTimeout(() => {
          uploadFilesInternalRef.current?.(dropupFiles.map((f) => f.id))
        }, 0)
      }
    },
    [
      disabled,
      accept,
      maxSize,
      minSize,
      maxFiles,
      maxWidth,
      maxHeight,
      minWidth,
      minHeight,
      customRules,
      state.files.length,
      generatePreview,
      getPlatformAdapter,
      onValidationError,
      onFilesAdded,
      autoUpload,
    ]
  )

  // Upload a single file
  const uploadFileInternal = useCallback(
    async (fileId: FileId) => {
      const file = state.files.find((f) => f.id === fileId)
      if (!file || file.status === 'uploading' || file.status === 'complete') {
        return
      }

      const abortController = new AbortController()
      abortControllersRef.current.set(fileId, abortController)

      dispatch({
        type: 'UPDATE_FILE_STATUS',
        payload: { id: fileId, status: 'uploading' },
      })
      onUploadStart?.(file)

      try {
        const platform = getPlatformAdapter()
        const opts = optionsRef.current

        // Create uploader based on configuration
        let uploader
        if (opts.presignedUrl) {
          uploader = createPresignedUploader(opts.presignedUrl, opts.retry)
        } else if (opts.upload) {
          uploader = createSimpleUploader(opts.upload, opts.retry)
        } else {
          throw new Error('No upload configuration provided')
        }

        const result = await uploader.upload(file, {
          signal: abortController.signal,
          onProgress: (progress) => {
            dispatch({
              type: 'UPDATE_FILE_PROGRESS',
              payload: { id: fileId, progress },
            })
            onUploadProgress?.(file, progress)
          },
          platform,
        })

        dispatch({
          type: 'UPDATE_FILE_STATUS',
          payload: {
            id: fileId,
            status: 'complete',
            uploadedUrl: result.url,
            response: result.response,
          },
        })

        const completedFile: DropupFile = {
          ...file,
          status: 'complete',
          progress: 100,
          uploadedUrl: result.url,
          response: result.response,
        }
        onUploadComplete?.(completedFile)
      } catch (error: unknown) {
        // Handle abort
        if (
          error instanceof DOMException &&
          error.name === 'AbortError'
        ) {
          dispatch({
            type: 'UPDATE_FILE_STATUS',
            payload: { id: fileId, status: 'idle' },
          })
          return
        }

        // Handle other errors
        const dropupError: DropupError =
          error && typeof error === 'object' && 'code' in error
            ? (error as DropupError)
            : {
                name: 'DropupError',
                message:
                  error instanceof Error ? error.message : 'Upload failed',
                code: 'UPLOAD_FAILED' as ErrorCode,
                retryable: false,
                fileId,
              }

        dispatch({
          type: 'UPDATE_FILE_STATUS',
          payload: { id: fileId, status: 'error', error: dropupError },
        })
        onUploadError?.(file, dropupError)
      } finally {
        abortControllersRef.current.delete(fileId)
      }
    },
    [
      state.files,
      getPlatformAdapter,
      onUploadStart,
      onUploadProgress,
      onUploadComplete,
      onUploadError,
    ]
  )

  // Upload multiple files
  const uploadFilesInternal = useCallback(
    async (fileIds?: FileId[]) => {
      const currentFiles = state.files
      const filesToUpload = fileIds
        ? currentFiles.filter(
            (f) => fileIds.includes(f.id) && f.status !== 'complete'
          )
        : currentFiles.filter(
            (f) => f.status === 'idle' || f.status === 'error'
          )

      if (filesToUpload.length === 0) return

      await Promise.all(filesToUpload.map((f) => uploadFileInternal(f.id)))

      // Check if all complete
      const updatedFiles = state.files
      const allComplete = updatedFiles.every((f) => f.status === 'complete')
      if (allComplete && updatedFiles.length > 0) {
        onAllComplete?.(updatedFiles)
      }
    },
    [state.files, uploadFileInternal, onAllComplete]
  )

  // Update ref for use in addFiles callback (avoids circular dependency)
  uploadFilesInternalRef.current = uploadFilesInternal

  // Cancel a file upload
  const cancelFile = useCallback((fileId: FileId) => {
    const controller = abortControllersRef.current.get(fileId)
    controller?.abort()
  }, [])

  // Cancel all uploads
  const cancel = useCallback(() => {
    abortControllersRef.current.forEach((controller) => controller.abort())
  }, [])

  // Remove a file
  const remove = useCallback(
    (fileId: FileId) => {
      const file = state.files.find((f) => f.id === fileId)
      if (!file) return

      // Cancel if uploading
      cancelFile(fileId)

      // Revoke preview URL
      if (file.preview) {
        const platform = getPlatformAdapter()
        platform.revokeObjectURL(file.preview)
      }

      dispatch({ type: 'REMOVE_FILE', payload: fileId })
      onFileRemoved?.(file)
    },
    [state.files, cancelFile, getPlatformAdapter, onFileRemoved]
  )

  // Reset all
  const reset = useCallback(() => {
    cancel()
    const platform = getPlatformAdapter()
    state.files.forEach((file) => {
      if (file.preview) {
        platform.revokeObjectURL(file.preview)
      }
    })
    dispatch({ type: 'RESET' })
  }, [cancel, state.files, getPlatformAdapter])

  // Drag event handlers
  const handleDragEnter = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      if (disabled) return

      dispatch({ type: 'SET_DRAG_ACTIVE', payload: true })

      // Check if drag contains accepted types
      if (e.dataTransfer) {
        const { hasFiles, isAccepted } = checkDragTypes(
          e.dataTransfer,
          accept
        )
        if (hasFiles) {
          dispatch({ type: 'SET_DRAG_ACCEPT', payload: isAccepted })
          dispatch({ type: 'SET_DRAG_REJECT', payload: !isAccepted })
        }
      }
    },
    [disabled, accept]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()

    // Only set inactive if leaving the drop zone entirely
    const relatedTarget = e.relatedTarget as Node | null
    if (
      e.currentTarget &&
      relatedTarget &&
      (e.currentTarget as HTMLElement).contains(relatedTarget)
    ) {
      return
    }

    dispatch({ type: 'SET_DRAG_ACTIVE', payload: false })
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      dispatch({ type: 'SET_DRAG_ACTIVE', payload: false })

      if (disabled) return

      const files = e.dataTransfer?.files
      if (files?.length) {
        processFiles(files)
      }
    },
    [disabled, processFiles]
  )

  // Click handler
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (disabled) return
      // Don't trigger if clicking on a button or other interactive element
      if (
        e.target instanceof HTMLButtonElement ||
        e.target instanceof HTMLInputElement
      ) {
        return
      }
      inputRef.current?.click()
    },
    [disabled]
  )

  // Keyboard handler for accessibility
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (disabled) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        inputRef.current?.click()
      }
    },
    [disabled]
  )

  // Input change handler
  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files
      if (files?.length) {
        processFiles(files)
      }
      // Reset input so same file can be selected again
      // Use inputRef instead of e.target to avoid readonly issues in some environments
      if (inputRef.current) {
        inputRef.current.value = ''
      }
    },
    [processFiles]
  )

  // Open file dialog programmatically
  const openFileDialog = useCallback(() => {
    if (disabled) return
    inputRef.current?.click()
  }, [disabled])

  // Add files programmatically
  const addFiles = useCallback(
    (files: File[] | FileList | NativeFileReference[]) => {
      // Handle FileList or native references
      if (files instanceof FileList) {
        processFiles(files)
      } else if (Array.isArray(files)) {
        // Check if it's File[] or NativeFileReference[]
        if (files.length > 0 && files[0] instanceof File) {
          processFiles(files as File[])
        } else {
          // Native references - would need special handling
          // For now, treat as Files
          processFiles(files as unknown as File[])
        }
      }
    },
    [processFiles]
  )

  // Update file metadata
  const updateFileMeta = useCallback(
    (fileId: FileId, meta: Record<string, unknown>) => {
      dispatch({ type: 'UPDATE_FILE_META', payload: { id: fileId, meta } })
    },
    []
  )

  // Props getters
  const getDropProps = useCallback(
    <E extends HTMLElement = HTMLDivElement>(
      userProps?: React.HTMLAttributes<E>
    ): DropZoneProps<E> => ({
      ...userProps,
      ref: dropRef as unknown as React.RefObject<E>,
      onDragEnter: handleDragEnter as unknown as React.DragEventHandler<E>,
      onDragOver: handleDragOver as unknown as React.DragEventHandler<E>,
      onDragLeave: handleDragLeave as unknown as React.DragEventHandler<E>,
      onDrop: handleDrop as unknown as React.DragEventHandler<E>,
      onClick: handleClick as unknown as React.MouseEventHandler<E>,
      onKeyDown: handleKeyDown as unknown as React.KeyboardEventHandler<E>,
      tabIndex: disabled ? -1 : 0,
      role: 'button',
      'aria-disabled': disabled,
    }),
    [
      handleDragEnter,
      handleDragOver,
      handleDragLeave,
      handleDrop,
      handleClick,
      handleKeyDown,
      disabled,
    ]
  )

  const getInputProps = useCallback(
    (
      userProps?: React.InputHTMLAttributes<HTMLInputElement>
    ): InputProps => ({
      ...userProps,
      ref: inputRef,
      type: 'file',
      accept: normalizeAccept(accept),
      multiple,
      onChange: handleInputChange,
      style: { display: 'none' },
      tabIndex: -1,
      'aria-hidden': true,
    }),
    [accept, multiple, handleInputChange]
  )

  // Computed state
  const computedState: ComputedState = useMemo(() => {
    const counts = selectStatusCounts(state)
    const progress = selectOverallProgress(state)
    const isUploading = selectIsUploading(state)

    let status: OverallStatus = 'idle'
    if (counts.uploading > 0) status = 'uploading'
    else if (counts.paused > 0) status = 'paused'
    else if (counts.error > 0) status = 'error'
    else if (counts.complete === counts.total && counts.total > 0)
      status = 'complete'
    else if (counts.pending > 0) status = 'ready'

    return {
      progress,
      isUploading,
      isDragActive: state.isDragActive,
      isDragAccept: state.isDragAccept,
      isDragReject: state.isDragReject,
      error: state.error,
      status,
      counts,
    }
  }, [state])

  // Actions object
  const actions: DropupActions = useMemo(
    () => ({
      upload: () => uploadFilesInternal(),
      uploadFile: uploadFileInternal,
      cancel,
      cancelFile,
      pause: () => {
        /* TODO: Implement for chunked/tus */
      },
      pauseFile: () => {
        /* TODO: Implement for chunked/tus */
      },
      resume: () => {
        /* TODO: Implement for chunked/tus */
      },
      resumeFile: () => {
        /* TODO: Implement for chunked/tus */
      },
      retry: () => {
        const failedIds = state.files
          .filter((f) => f.status === 'error')
          .map((f) => f.id)
        return uploadFilesInternal(failedIds)
      },
      retryFile: uploadFileInternal,
      remove,
      reset,
      addFiles,
      updateFileMeta,
    }),
    [
      uploadFilesInternal,
      uploadFileInternal,
      cancel,
      cancelFile,
      remove,
      reset,
      addFiles,
      updateFileMeta,
      state.files,
    ]
  )

  return {
    files: state.files,
    actions,
    state: computedState,
    getDropProps,
    getInputProps,
    openFileDialog,
  }
}
