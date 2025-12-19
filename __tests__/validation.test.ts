import { describe, it, expect, vi, beforeEach } from 'vitest'
import { validateFiles, commonRules } from '../core/validation'
import type { PlatformAdapter } from '../core/types'

// Mock platform adapter
const mockPlatform: PlatformAdapter = {
  name: 'test',
  readAsArrayBuffer: vi.fn(),
  readAsDataURL: vi.fn(),
  createObjectURL: vi.fn(() => 'blob:mock-url'),
  revokeObjectURL: vi.fn(),
  upload: vi.fn(),
  getImageDimensions: vi.fn().mockResolvedValue({ width: 800, height: 600 }),
  compressImage: vi.fn(),
}

// Helper to create mock files
function createMockFile(
  name: string,
  size: number,
  type: string
): File {
  const content = new Array(size).fill('a').join('')
  return new File([content], name, { type })
}

describe('validateFiles', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('accepts files within size limits', async () => {
    const files = [createMockFile('test.txt', 1000, 'text/plain')]
    const result = await validateFiles(
      files,
      { maxSize: 2000, minSize: 500 },
      mockPlatform
    )

    expect(result.valid).toBe(true)
    expect(result.validFiles).toHaveLength(1)
    expect(result.errors).toHaveLength(0)
  })

  it('rejects files exceeding max size', async () => {
    const files = [createMockFile('test.txt', 5000, 'text/plain')]
    const result = await validateFiles(files, { maxSize: 1000 }, mockPlatform)

    expect(result.valid).toBe(false)
    expect(result.validFiles).toHaveLength(0)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]?.code).toBe('file-too-large')
  })

  it('rejects files below min size', async () => {
    const files = [createMockFile('test.txt', 100, 'text/plain')]
    const result = await validateFiles(files, { minSize: 500 }, mockPlatform)

    expect(result.valid).toBe(false)
    expect(result.validFiles).toHaveLength(0)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]?.code).toBe('file-too-small')
  })

  it('validates file types', async () => {
    const files = [
      createMockFile('image.png', 1000, 'image/png'),
      createMockFile('doc.pdf', 1000, 'application/pdf'),
    ]
    const result = await validateFiles(files, { accept: 'image/*' }, mockPlatform)

    expect(result.valid).toBe(false)
    expect(result.validFiles).toHaveLength(1)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]?.code).toBe('file-invalid-type')
  })

  it('enforces max files limit', async () => {
    const files = [
      createMockFile('test1.txt', 100, 'text/plain'),
      createMockFile('test2.txt', 100, 'text/plain'),
      createMockFile('test3.txt', 100, 'text/plain'),
    ]
    const result = await validateFiles(files, { maxFiles: 2 }, mockPlatform)

    expect(result.valid).toBe(false)
    expect(result.validFiles).toHaveLength(2)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]?.code).toBe('too-many-files')
  })

  it('validates image dimensions - max width', async () => {
    const files = [createMockFile('image.png', 1000, 'image/png')]
    const result = await validateFiles(files, { maxWidth: 500 }, mockPlatform)

    expect(result.valid).toBe(false)
    expect(result.errors[0]?.code).toBe('image-dimensions-invalid')
    expect(result.errors[0]?.message).toContain('width')
  })

  it('validates image dimensions - max height', async () => {
    const files = [createMockFile('image.png', 1000, 'image/png')]
    const result = await validateFiles(files, { maxHeight: 400 }, mockPlatform)

    expect(result.valid).toBe(false)
    expect(result.errors[0]?.code).toBe('image-dimensions-invalid')
    expect(result.errors[0]?.message).toContain('height')
  })

  it('validates image dimensions - min width', async () => {
    const files = [createMockFile('image.png', 1000, 'image/png')]
    const result = await validateFiles(files, { minWidth: 1000 }, mockPlatform)

    expect(result.valid).toBe(false)
    expect(result.errors[0]?.code).toBe('image-dimensions-invalid')
    expect(result.errors[0]?.message).toContain('minimum')
  })

  it('runs custom validation rules', async () => {
    const files = [createMockFile('test.txt', 100, 'text/plain')]
    const customRule = {
      name: 'noTest',
      validate: (file: File) =>
        file.name.includes('test') ? 'Cannot contain "test"' : true,
    }

    const result = await validateFiles(
      files,
      { customRules: [customRule] },
      mockPlatform
    )

    expect(result.valid).toBe(false)
    expect(result.errors[0]?.code).toBe('custom-validation-failed')
    expect(result.errors[0]?.message).toBe('Cannot contain "test"')
  })

  it('handles async custom validation rules', async () => {
    const files = [createMockFile('test.txt', 100, 'text/plain')]
    const asyncRule = {
      name: 'asyncRule',
      validate: async (_file: File) => {
        await new Promise((r) => setTimeout(r, 10))
        return true
      },
    }

    const result = await validateFiles(
      files,
      { customRules: [asyncRule] },
      mockPlatform
    )

    expect(result.valid).toBe(true)
  })
})

describe('commonRules', () => {
  describe('safeFileName', () => {
    it('accepts valid filenames', () => {
      const file = { name: 'valid-file_name.txt', type: 'text/plain' } as File
      expect(commonRules.safeFileName.validate(file)).toBe(true)
    })

    it('rejects filenames with invalid characters', () => {
      const file = { name: 'file<with>invalid.txt', type: 'text/plain' } as File
      expect(commonRules.safeFileName.validate(file)).toContain('invalid characters')
    })
  })

  describe('extensionMatchesMime', () => {
    it('accepts matching extension and MIME type', () => {
      const file = { name: 'image.png', type: 'image/png' } as File
      expect(commonRules.extensionMatchesMime.validate(file)).toBe(true)
    })

    it('accepts matching jpeg extensions', () => {
      const jpgFile = { name: 'image.jpg', type: 'image/jpeg' } as File
      const jpegFile = { name: 'image.jpeg', type: 'image/jpeg' } as File
      expect(commonRules.extensionMatchesMime.validate(jpgFile)).toBe(true)
      expect(commonRules.extensionMatchesMime.validate(jpegFile)).toBe(true)
    })

    it('rejects mismatched extension and MIME type', () => {
      const file = { name: 'image.png', type: 'image/jpeg' } as File
      expect(commonRules.extensionMatchesMime.validate(file)).toContain(
        "doesn't match"
      )
    })

    it('accepts unknown extensions', () => {
      const file = { name: 'file.xyz', type: 'application/octet-stream' } as File
      expect(commonRules.extensionMatchesMime.validate(file)).toBe(true)
    })
  })
})
