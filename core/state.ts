import type {
  DropupFile,
  FileId,
  FileStatus,
  DropupError,
} from './types'

// ============================================
// STATE TYPES
// ============================================

export interface DropupState {
  files: DropupFile[]
  isDragActive: boolean
  isDragAccept: boolean
  isDragReject: boolean
  error: DropupError | null
}

export const initialState: DropupState = {
  files: [],
  isDragActive: false,
  isDragAccept: false,
  isDragReject: false,
  error: null,
}

// ============================================
// ACTION TYPES
// ============================================

export type DropupAction =
  | { type: 'ADD_FILES'; payload: DropupFile[] }
  | { type: 'REMOVE_FILE'; payload: FileId }
  | { type: 'UPDATE_FILE_STATUS'; payload: UpdateFileStatusPayload }
  | { type: 'UPDATE_FILE_PROGRESS'; payload: UpdateFileProgressPayload }
  | { type: 'UPDATE_FILE_META'; payload: UpdateFileMetaPayload }
  | { type: 'SET_DRAG_ACTIVE'; payload: boolean }
  | { type: 'SET_DRAG_ACCEPT'; payload: boolean }
  | { type: 'SET_DRAG_REJECT'; payload: boolean }
  | { type: 'SET_ERROR'; payload: DropupError | null }
  | { type: 'RESET' }

interface UpdateFileStatusPayload {
  id: FileId
  status: FileStatus
  error?: DropupError
  uploadedUrl?: string
  response?: unknown
}

interface UpdateFileProgressPayload {
  id: FileId
  progress: number
}

interface UpdateFileMetaPayload {
  id: FileId
  meta: Record<string, unknown>
}

// ============================================
// REDUCER
// ============================================

export function dropupReducer(
  state: DropupState,
  action: DropupAction
): DropupState {
  switch (action.type) {
    case 'ADD_FILES':
      return {
        ...state,
        files: [...state.files, ...action.payload],
        error: null,
      }

    case 'REMOVE_FILE':
      return {
        ...state,
        files: state.files.filter((f) => f.id !== action.payload),
      }

    case 'UPDATE_FILE_STATUS': {
      const { id, status, error, uploadedUrl, response } = action.payload
      return {
        ...state,
        files: state.files.map((f) =>
          f.id === id
            ? {
                ...f,
                status,
                error,
                uploadedUrl: uploadedUrl ?? f.uploadedUrl,
                response: response ?? f.response,
              }
            : f
        ),
      }
    }

    case 'UPDATE_FILE_PROGRESS': {
      const { id, progress } = action.payload
      return {
        ...state,
        files: state.files.map((f) =>
          f.id === id ? { ...f, progress } : f
        ),
      }
    }

    case 'UPDATE_FILE_META': {
      const { id, meta } = action.payload
      return {
        ...state,
        files: state.files.map((f) =>
          f.id === id
            ? { ...f, meta: { ...f.meta, ...meta } }
            : f
        ),
      }
    }

    case 'SET_DRAG_ACTIVE':
      return {
        ...state,
        isDragActive: action.payload,
        // Reset accept/reject when drag ends
        isDragAccept: action.payload ? state.isDragAccept : false,
        isDragReject: action.payload ? state.isDragReject : false,
      }

    case 'SET_DRAG_ACCEPT':
      return {
        ...state,
        isDragAccept: action.payload,
      }

    case 'SET_DRAG_REJECT':
      return {
        ...state,
        isDragReject: action.payload,
      }

    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
      }

    case 'RESET':
      return {
        ...initialState,
      }

    default:
      return state
  }
}

// ============================================
// SELECTORS
// ============================================

export function selectFileById(
  state: DropupState,
  id: FileId
): DropupFile | undefined {
  return state.files.find((f) => f.id === id)
}

export function selectFilesByStatus(
  state: DropupState,
  status: FileStatus
): DropupFile[] {
  return state.files.filter((f) => f.status === status)
}

export function selectPendingFiles(state: DropupState): DropupFile[] {
  return state.files.filter(
    (f) => f.status === 'idle' || f.status === 'pending'
  )
}

export function selectUploadingFiles(state: DropupState): DropupFile[] {
  return state.files.filter((f) => f.status === 'uploading')
}

export function selectCompletedFiles(state: DropupState): DropupFile[] {
  return state.files.filter((f) => f.status === 'complete')
}

export function selectFailedFiles(state: DropupState): DropupFile[] {
  return state.files.filter((f) => f.status === 'error')
}

export function selectIsUploading(state: DropupState): boolean {
  return state.files.some((f) => f.status === 'uploading')
}

export function selectOverallProgress(state: DropupState): number {
  if (state.files.length === 0) return 0
  const totalProgress = state.files.reduce((sum, f) => sum + f.progress, 0)
  return Math.round(totalProgress / state.files.length)
}

export function selectStatusCounts(state: DropupState) {
  return {
    total: state.files.length,
    pending: state.files.filter(
      (f) => f.status === 'idle' || f.status === 'pending'
    ).length,
    uploading: state.files.filter((f) => f.status === 'uploading').length,
    paused: state.files.filter((f) => f.status === 'paused').length,
    complete: state.files.filter((f) => f.status === 'complete').length,
    error: state.files.filter((f) => f.status === 'error').length,
  }
}
