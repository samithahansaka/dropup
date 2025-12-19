import { expect, afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Cleanup after each test
afterEach(() => {
  cleanup()
})

// Mock URL.createObjectURL and URL.revokeObjectURL
if (typeof URL.createObjectURL === 'undefined') {
  Object.defineProperty(URL, 'createObjectURL', {
    value: (blob: Blob) => `blob:mock-url-${Math.random()}`,
  })
}

if (typeof URL.revokeObjectURL === 'undefined') {
  Object.defineProperty(URL, 'revokeObjectURL', {
    value: () => {},
  })
}

// Mock FileReader if needed
if (typeof FileReader === 'undefined') {
  class MockFileReader {
    result: string | ArrayBuffer | null = null
    error: Error | null = null
    onload: (() => void) | null = null
    onerror: (() => void) | null = null

    readAsDataURL(blob: Blob) {
      setTimeout(() => {
        this.result = 'data:mock'
        this.onload?.()
      }, 0)
    }

    readAsArrayBuffer(blob: Blob) {
      setTimeout(() => {
        this.result = new ArrayBuffer(0)
        this.onload?.()
      }, 0)
    }
  }
  ;(globalThis as any).FileReader = MockFileReader
}
