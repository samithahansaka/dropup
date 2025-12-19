import { describe, it, expect } from 'vitest'
import {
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

describe('generateId', () => {
  it('generates unique IDs', () => {
    const id1 = generateId()
    const id2 = generateId()
    expect(id1).not.toBe(id2)
  })

  it('generates IDs with the correct format', () => {
    const id = generateId()
    expect(id).toMatch(/^\d+-[a-z0-9]+$/)
  })
})

describe('normalizeAccept', () => {
  it('returns undefined for undefined input', () => {
    expect(normalizeAccept(undefined)).toBeUndefined()
  })

  it('returns string as-is', () => {
    expect(normalizeAccept('image/*')).toBe('image/*')
  })

  it('joins array with commas', () => {
    expect(normalizeAccept(['image/*', 'application/pdf'])).toBe(
      'image/*,application/pdf'
    )
  })
})

describe('matchesAccept', () => {
  it('matches wildcard MIME types', () => {
    expect(matchesAccept('image/png', 'image/*')).toBe(true)
    expect(matchesAccept('image/jpeg', 'image/*')).toBe(true)
    expect(matchesAccept('video/mp4', 'image/*')).toBe(false)
  })

  it('matches exact MIME types', () => {
    expect(matchesAccept('image/png', 'image/png')).toBe(true)
    expect(matchesAccept('image/jpeg', 'image/png')).toBe(false)
  })

  it('matches file extensions by checking if type contains extension', () => {
    // The implementation checks if fileType.includes(ext without dot)
    expect(matchesAccept('image/png', '.png')).toBe(true)
    expect(matchesAccept('application/pdf', '.pdf')).toBe(true)
  })

  it('handles array of accept values', () => {
    expect(matchesAccept('image/png', ['image/*', '.pdf'])).toBe(true)
    expect(matchesAccept('application/pdf', ['image/*', '.pdf'])).toBe(true)
    expect(matchesAccept('video/mp4', ['image/*', '.pdf'])).toBe(false)
  })

  it('returns true when accept is undefined', () => {
    expect(matchesAccept('anything/type', undefined)).toBe(true)
  })
})

describe('formatFileSize', () => {
  it('formats bytes correctly', () => {
    expect(formatFileSize(0)).toBe('0 B')
    expect(formatFileSize(500)).toBe('500 B')
    expect(formatFileSize(1024)).toBe('1 KB')
    expect(formatFileSize(1536)).toBe('1.5 KB')
    expect(formatFileSize(1024 * 1024)).toBe('1 MB')
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe('1.5 MB')
    expect(formatFileSize(1024 * 1024 * 1024)).toBe('1 GB')
  })
})

describe('getFileExtension', () => {
  it('extracts file extensions', () => {
    expect(getFileExtension('file.txt')).toBe('txt')
    expect(getFileExtension('image.png')).toBe('png')
    expect(getFileExtension('document.pdf')).toBe('pdf')
    expect(getFileExtension('archive.tar.gz')).toBe('gz')
  })

  it('handles files without extensions', () => {
    expect(getFileExtension('noextension')).toBe('')
    expect(getFileExtension('')).toBe('')
  })

  it('handles hidden files', () => {
    expect(getFileExtension('.gitignore')).toBe('gitignore')
  })
})

describe('isImageFile', () => {
  it('identifies image files', () => {
    expect(isImageFile({ type: 'image/png' } as File)).toBe(true)
    expect(isImageFile({ type: 'image/jpeg' } as File)).toBe(true)
    expect(isImageFile({ type: 'image/gif' } as File)).toBe(true)
    expect(isImageFile({ type: 'image/webp' } as File)).toBe(true)
  })

  it('rejects non-image files', () => {
    expect(isImageFile({ type: 'application/pdf' } as File)).toBe(false)
    expect(isImageFile({ type: 'video/mp4' } as File)).toBe(false)
    expect(isImageFile({ type: 'text/plain' } as File)).toBe(false)
  })
})

describe('isVideoFile', () => {
  it('identifies video files', () => {
    expect(isVideoFile({ type: 'video/mp4' } as File)).toBe(true)
    expect(isVideoFile({ type: 'video/webm' } as File)).toBe(true)
    expect(isVideoFile({ type: 'video/quicktime' } as File)).toBe(true)
  })

  it('rejects non-video files', () => {
    expect(isVideoFile({ type: 'image/png' } as File)).toBe(false)
    expect(isVideoFile({ type: 'application/pdf' } as File)).toBe(false)
  })
})

describe('calculateChunks', () => {
  it('calculates number of chunks correctly', () => {
    expect(calculateChunks(100, 50)).toBe(2)
    expect(calculateChunks(100, 30)).toBe(4)
    expect(calculateChunks(100, 100)).toBe(1)
    expect(calculateChunks(0, 50)).toBe(0)
  })
})

describe('getChunkBoundaries', () => {
  it('calculates chunk boundaries correctly', () => {
    // getChunkBoundaries(fileSize, chunkSize, chunkIndex)
    expect(getChunkBoundaries(100, 50, 0)).toEqual({ start: 0, end: 50 })
    expect(getChunkBoundaries(100, 50, 1)).toEqual({ start: 50, end: 100 })
    expect(getChunkBoundaries(100, 100, 0)).toEqual({ start: 0, end: 100 })
  })

  it('handles last chunk correctly', () => {
    // File size 100, chunk size 30: chunks at 0-30, 30-60, 60-90, 90-100
    expect(getChunkBoundaries(100, 30, 3)).toEqual({ start: 90, end: 100 })
  })
})
