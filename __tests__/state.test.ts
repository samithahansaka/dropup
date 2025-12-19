import { describe, it, expect } from 'vitest'
import {
  dropupReducer,
  initialState,
  selectFileById,
  selectFilesByStatus,
  selectPendingFiles,
  selectUploadingFiles,
  selectCompletedFiles,
  selectFailedFiles,
  selectIsUploading,
  selectOverallProgress,
  selectStatusCounts,
} from '../core/state'
import type { DropupState, DropupFile } from '../core/types'
import { generateId } from '../core/utils/file'

// Helper to create a DropupFile for testing
function createTestDropupFile(
  id: string = generateId(),
  overrides: Partial<DropupFile> = {}
): DropupFile {
  return {
    id,
    name: 'test.txt',
    size: 100,
    type: 'text/plain',
    status: 'pending',
    progress: 0,
    file: new File(['test'], 'test.txt', { type: 'text/plain' }),
    ...overrides,
  }
}

describe('dropupReducer', () => {
  describe('ADD_FILES', () => {
    it('adds files to state', () => {
      const file1 = createTestDropupFile('1', { name: 'file1.txt' })
      const file2 = createTestDropupFile('2', { name: 'file2.txt' })

      const state = dropupReducer(initialState, {
        type: 'ADD_FILES',
        payload: [file1, file2],
      })

      expect(state.files).toHaveLength(2)
      expect(state.files[0]?.id).toBe('1')
      expect(state.files[1]?.id).toBe('2')
      expect(state.error).toBeNull()
    })

    it('preserves existing files when adding new ones', () => {
      const existingFile = createTestDropupFile('existing')
      const stateWithFile: DropupState = {
        ...initialState,
        files: [existingFile],
      }

      const newFile = createTestDropupFile('new')
      const state = dropupReducer(stateWithFile, {
        type: 'ADD_FILES',
        payload: [newFile],
      })

      expect(state.files).toHaveLength(2)
    })
  })

  describe('REMOVE_FILE', () => {
    it('removes a file by ID', () => {
      const file1 = createTestDropupFile('1', { name: 'file1.txt' })
      const file2 = createTestDropupFile('2', { name: 'file2.txt' })
      const stateWithFiles: DropupState = {
        ...initialState,
        files: [file1, file2],
      }

      const state = dropupReducer(stateWithFiles, {
        type: 'REMOVE_FILE',
        payload: '1',
      })

      expect(state.files).toHaveLength(1)
      expect(state.files[0]?.id).toBe('2')
    })

    it('does nothing if file ID not found', () => {
      const file1 = createTestDropupFile('1')
      const stateWithFile: DropupState = {
        ...initialState,
        files: [file1],
      }

      const state = dropupReducer(stateWithFile, {
        type: 'REMOVE_FILE',
        payload: 'nonexistent',
      })

      expect(state.files).toHaveLength(1)
    })
  })

  describe('UPDATE_FILE_STATUS', () => {
    it('updates file status', () => {
      const file1 = createTestDropupFile('1')
      const stateWithFile: DropupState = {
        ...initialState,
        files: [file1],
      }

      const state = dropupReducer(stateWithFile, {
        type: 'UPDATE_FILE_STATUS',
        payload: { id: '1', status: 'uploading' },
      })

      expect(state.files[0]?.status).toBe('uploading')
    })

    it('updates file status with URL on completion', () => {
      const file1 = createTestDropupFile('1', { status: 'uploading' })
      const stateWithFile: DropupState = {
        ...initialState,
        files: [file1],
      }

      const state = dropupReducer(stateWithFile, {
        type: 'UPDATE_FILE_STATUS',
        payload: {
          id: '1',
          status: 'complete',
          uploadedUrl: 'https://example.com/file.txt',
        },
      })

      expect(state.files[0]?.status).toBe('complete')
      expect(state.files[0]?.uploadedUrl).toBe('https://example.com/file.txt')
    })

    it('updates file status with error', () => {
      const file1 = createTestDropupFile('1', { status: 'uploading' })
      const stateWithFile: DropupState = {
        ...initialState,
        files: [file1],
      }

      const error = { name: 'DropupError', message: 'Upload failed', code: 'UPLOAD_FAILED' as const }
      const state = dropupReducer(stateWithFile, {
        type: 'UPDATE_FILE_STATUS',
        payload: { id: '1', status: 'error', error },
      })

      expect(state.files[0]?.status).toBe('error')
      expect(state.files[0]?.error).toEqual(error)
    })
  })

  describe('UPDATE_FILE_PROGRESS', () => {
    it('updates file progress', () => {
      const file1 = createTestDropupFile('1', { status: 'uploading' })
      const stateWithFile: DropupState = {
        ...initialState,
        files: [file1],
      }

      const state = dropupReducer(stateWithFile, {
        type: 'UPDATE_FILE_PROGRESS',
        payload: { id: '1', progress: 75 },
      })

      expect(state.files[0]?.progress).toBe(75)
    })
  })

  describe('UPDATE_FILE_META', () => {
    it('updates file metadata', () => {
      const file1 = createTestDropupFile('1', { meta: { foo: 'bar' } })
      const stateWithFile: DropupState = {
        ...initialState,
        files: [file1],
      }

      const state = dropupReducer(stateWithFile, {
        type: 'UPDATE_FILE_META',
        payload: { id: '1', meta: { baz: 'qux' } },
      })

      expect(state.files[0]?.meta).toEqual({ foo: 'bar', baz: 'qux' })
    })
  })

  describe('SET_DRAG_ACTIVE', () => {
    it('sets drag active state', () => {
      const state = dropupReducer(initialState, {
        type: 'SET_DRAG_ACTIVE',
        payload: true,
      })

      expect(state.isDragActive).toBe(true)
    })

    it('resets accept/reject when drag ends', () => {
      const stateWithDrag: DropupState = {
        ...initialState,
        isDragActive: true,
        isDragAccept: true,
        isDragReject: true,
      }

      const state = dropupReducer(stateWithDrag, {
        type: 'SET_DRAG_ACTIVE',
        payload: false,
      })

      expect(state.isDragActive).toBe(false)
      expect(state.isDragAccept).toBe(false)
      expect(state.isDragReject).toBe(false)
    })
  })

  describe('SET_DRAG_ACCEPT', () => {
    it('sets drag accept state', () => {
      const state = dropupReducer(initialState, {
        type: 'SET_DRAG_ACCEPT',
        payload: true,
      })

      expect(state.isDragAccept).toBe(true)
    })
  })

  describe('SET_DRAG_REJECT', () => {
    it('sets drag reject state', () => {
      const state = dropupReducer(initialState, {
        type: 'SET_DRAG_REJECT',
        payload: true,
      })

      expect(state.isDragReject).toBe(true)
    })
  })

  describe('SET_ERROR', () => {
    it('sets error state', () => {
      const error = { name: 'DropupError', message: 'Test error', code: 'UPLOAD_FAILED' as const }
      const state = dropupReducer(initialState, {
        type: 'SET_ERROR',
        payload: error,
      })

      expect(state.error).toEqual(error)
    })

    it('clears error state', () => {
      const stateWithError: DropupState = {
        ...initialState,
        error: { name: 'DropupError', message: 'Test', code: 'UPLOAD_FAILED' },
      }

      const state = dropupReducer(stateWithError, {
        type: 'SET_ERROR',
        payload: null,
      })

      expect(state.error).toBeNull()
    })
  })

  describe('RESET', () => {
    it('resets state to initial', () => {
      const file1 = createTestDropupFile('1')
      const modifiedState: DropupState = {
        ...initialState,
        files: [file1],
        isDragActive: true,
        error: { name: 'DropupError', message: 'test', code: 'UPLOAD_FAILED' },
      }

      const state = dropupReducer(modifiedState, { type: 'RESET' })

      expect(state).toEqual(initialState)
    })
  })
})

describe('selectors', () => {
  const createStateWithFiles = (): DropupState => ({
    ...initialState,
    files: [
      createTestDropupFile('1', { status: 'pending' }),
      createTestDropupFile('2', { status: 'uploading', progress: 50 }),
      createTestDropupFile('3', { status: 'complete', progress: 100 }),
      createTestDropupFile('4', { status: 'error' }),
      createTestDropupFile('5', { status: 'idle' }),
    ],
  })

  describe('selectFileById', () => {
    it('returns file by ID', () => {
      const state = createStateWithFiles()
      const file = selectFileById(state, '2')
      expect(file?.id).toBe('2')
    })

    it('returns undefined for unknown ID', () => {
      const state = createStateWithFiles()
      const file = selectFileById(state, 'unknown')
      expect(file).toBeUndefined()
    })
  })

  describe('selectFilesByStatus', () => {
    it('returns files by status', () => {
      const state = createStateWithFiles()
      const uploading = selectFilesByStatus(state, 'uploading')
      expect(uploading).toHaveLength(1)
      expect(uploading[0]?.id).toBe('2')
    })
  })

  describe('selectPendingFiles', () => {
    it('returns pending and idle files', () => {
      const state = createStateWithFiles()
      const pending = selectPendingFiles(state)
      expect(pending).toHaveLength(2)
    })
  })

  describe('selectUploadingFiles', () => {
    it('returns uploading files', () => {
      const state = createStateWithFiles()
      const uploading = selectUploadingFiles(state)
      expect(uploading).toHaveLength(1)
    })
  })

  describe('selectCompletedFiles', () => {
    it('returns completed files', () => {
      const state = createStateWithFiles()
      const completed = selectCompletedFiles(state)
      expect(completed).toHaveLength(1)
    })
  })

  describe('selectFailedFiles', () => {
    it('returns failed files', () => {
      const state = createStateWithFiles()
      const failed = selectFailedFiles(state)
      expect(failed).toHaveLength(1)
    })
  })

  describe('selectIsUploading', () => {
    it('returns true if any file is uploading', () => {
      const state = createStateWithFiles()
      expect(selectIsUploading(state)).toBe(true)
    })

    it('returns false if no files are uploading', () => {
      const state: DropupState = {
        ...initialState,
        files: [createTestDropupFile('1', { status: 'complete' })],
      }
      expect(selectIsUploading(state)).toBe(false)
    })
  })

  describe('selectOverallProgress', () => {
    it('calculates overall progress', () => {
      const state: DropupState = {
        ...initialState,
        files: [
          createTestDropupFile('1', { progress: 50 }),
          createTestDropupFile('2', { progress: 100 }),
        ],
      }
      expect(selectOverallProgress(state)).toBe(75)
    })

    it('returns 0 for empty files', () => {
      expect(selectOverallProgress(initialState)).toBe(0)
    })
  })

  describe('selectStatusCounts', () => {
    it('counts files by status', () => {
      const state = createStateWithFiles()
      const counts = selectStatusCounts(state)

      expect(counts.total).toBe(5)
      expect(counts.pending).toBe(2) // pending + idle
      expect(counts.uploading).toBe(1)
      expect(counts.complete).toBe(1)
      expect(counts.error).toBe(1)
    })
  })
})
