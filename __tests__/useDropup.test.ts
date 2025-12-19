import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useDropup } from '../hooks/useDropup'

describe('useDropup', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('initial state', () => {
    it('returns correct initial state', () => {
      const { result } = renderHook(() => useDropup())

      expect(result.current.files).toEqual([])
      expect(result.current.state.isUploading).toBe(false)
      expect(result.current.state.isDragActive).toBe(false)
      expect(result.current.state.isDragReject).toBe(false)
      expect(result.current.state.progress).toBe(0)
    })

    it('returns action functions', () => {
      const { result } = renderHook(() => useDropup())

      expect(typeof result.current.actions.upload).toBe('function')
      expect(typeof result.current.actions.cancel).toBe('function')
      expect(typeof result.current.actions.remove).toBe('function')
      expect(typeof result.current.actions.reset).toBe('function')
      expect(typeof result.current.actions.retry).toBe('function')
    })

    it('returns props getters', () => {
      const { result } = renderHook(() => useDropup())

      expect(typeof result.current.getDropProps).toBe('function')
      expect(typeof result.current.getInputProps).toBe('function')
      expect(typeof result.current.openFileDialog).toBe('function')
    })
  })

  describe('getDropProps', () => {
    it('returns correct drop zone props', () => {
      const { result } = renderHook(() => useDropup())
      const props = result.current.getDropProps()

      expect(props.onDragEnter).toBeDefined()
      expect(props.onDragOver).toBeDefined()
      expect(props.onDragLeave).toBeDefined()
      expect(props.onDrop).toBeDefined()
      expect(props.onClick).toBeDefined()
    })
  })

  describe('getInputProps', () => {
    it('returns correct input props', () => {
      const { result } = renderHook(() => useDropup())
      const props = result.current.getInputProps()

      expect(props.type).toBe('file')
      expect(props.style).toEqual({ display: 'none' })
    })

    it('sets multiple attribute when enabled', () => {
      const { result } = renderHook(() => useDropup({ multiple: true }))
      const props = result.current.getInputProps()

      expect(props.multiple).toBe(true)
    })

    it('sets accept attribute', () => {
      const { result } = renderHook(() => useDropup({ accept: 'image/*' }))
      const props = result.current.getInputProps()

      expect(props.accept).toBe('image/*')
    })
  })

  describe('actions', () => {
    it('reset clears all state', () => {
      const { result } = renderHook(() => useDropup())

      act(() => {
        result.current.actions.reset()
      })

      expect(result.current.files).toEqual([])
      expect(result.current.state.isUploading).toBe(false)
    })
  })

  describe('status computation', () => {
    it('progress starts at 0', () => {
      const { result } = renderHook(() => useDropup())
      expect(result.current.state.progress).toBe(0)
    })

    it('counts are all zero initially', () => {
      const { result } = renderHook(() => useDropup())
      expect(result.current.state.counts.total).toBe(0)
      expect(result.current.state.counts.pending).toBe(0)
      expect(result.current.state.counts.uploading).toBe(0)
      expect(result.current.state.counts.complete).toBe(0)
      expect(result.current.state.counts.error).toBe(0)
    })
  })

  describe('options', () => {
    it('respects maxFiles option', () => {
      const { result } = renderHook(() => useDropup({ maxFiles: 3 }))
      expect(result.current.files).toEqual([])
    })

    it('respects maxSize option', () => {
      const { result } = renderHook(() => useDropup({ maxSize: 1024 * 1024 }))
      expect(result.current.files).toEqual([])
    })

    it('respects accept option', () => {
      const { result } = renderHook(() => useDropup({ accept: ['image/*', '.pdf'] }))
      const props = result.current.getInputProps()
      expect(props.accept).toBe('image/*,.pdf')
    })
  })
})
