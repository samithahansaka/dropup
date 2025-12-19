/**
 * React Native adapter for dropup
 *
 * Usage:
 * ```tsx
 * // Import from @samithahansaka/dropup/native instead of @samithahansaka/dropup
 * import { useDropup } from '@samithahansaka/dropup/native'
 *
 * // Use with react-native-document-picker or expo-document-picker
 * import * as DocumentPicker from 'expo-document-picker'
 *
 * function FileUploader() {
 *   const { files, actions, state } = useDropup({
 *     upload: { url: '/api/upload' },
 *   })
 *
 *   const pickFile = async () => {
 *     const result = await DocumentPicker.getDocumentAsync({
 *       type: '*' + '/' + '*', // all types
 *     })
 *
 *     if (result.type === 'success') {
 *       actions.addFiles([{
 *         uri: result.uri,
 *         name: result.name,
 *         type: result.mimeType || 'application/octet-stream',
 *         size: result.size,
 *       }])
 *     }
 *   }
 *
 *   return (
 *     <View>
 *       <Button onPress={pickFile} title="Select File" />
 *       {files.map(file => (
 *         <Text key={file.id}>{file.name} - {file.progress}%</Text>
 *       ))}
 *       <Button onPress={actions.upload} title="Upload" />
 *     </View>
 *   )
 * }
 * ```
 */

import type {
  PlatformAdapter,
  PlatformUploadOptions,
  PlatformUploadHandle,
  PlatformUploadResponse,
  NativeFileReference,
  ImageProcessingOptions,
} from '../../core/types'
import { setPlatform } from '../../core/platform'

// Re-export main hook and types
export { useDropup } from '../../hooks/useDropup'
export * from '../../core/types'

// Type guard for NativeFileReference
function isNativeFileReference(
  file: File | NativeFileReference | Blob
): file is NativeFileReference {
  return 'uri' in file && typeof (file as NativeFileReference).uri === 'string'
}

// Get URI from file (native reference or File)
function getFileUri(file: File | NativeFileReference | Blob): string {
  if (isNativeFileReference(file)) {
    return file.uri
  }
  // For File/Blob, this shouldn't happen in native context
  throw new Error('File type not supported in React Native context')
}

/**
 * React Native platform adapter
 */
const nativePlatform: PlatformAdapter = {
  name: 'native',

  async readAsArrayBuffer(
    file: File | NativeFileReference
  ): Promise<ArrayBuffer> {
    const uri = getFileUri(file)
    try {
      const RNFS = await tryImportRNFS()
      const base64 = await RNFS.readFile(uri, 'base64')
      return base64ToArrayBuffer(base64)
    } catch {
      throw new Error(
        'File reading requires react-native-fs or expo-file-system'
      )
    }
  },

  async readAsDataURL(file: File | NativeFileReference): Promise<string> {
    const uri = getFileUri(file)
    const type = isNativeFileReference(file) ? file.type : 'application/octet-stream'
    try {
      const RNFS = await tryImportRNFS()
      const base64 = await RNFS.readFile(uri, 'base64')
      return `data:${type};base64,${base64}`
    } catch {
      throw new Error(
        'File reading requires react-native-fs or expo-file-system'
      )
    }
  },

  createObjectURL(file: File | NativeFileReference | Blob): string {
    // React Native doesn't use blob URLs; return the URI directly
    if (isNativeFileReference(file)) {
      return file.uri
    }
    // For Blob/File, return empty string (shouldn't happen in native)
    return ''
  },

  revokeObjectURL(): void {
    // No-op for React Native
  },

  upload(options: PlatformUploadOptions): PlatformUploadHandle {
    const controller = new AbortController()

    const promise = (async (): Promise<PlatformUploadResponse> => {
      const response = await fetch(options.url, {
        method: options.method,
        headers: options.headers,
        body: options.body,
        signal: controller.signal,
      })

      const headers: Record<string, string> = {}
      response.headers.forEach((value, key) => {
        headers[key] = value
      })

      let body: unknown
      try {
        body = await response.json()
      } catch {
        body = await response.text()
      }

      return {
        status: response.status,
        headers,
        body,
      }
    })()

    return {
      promise,
      abort: () => controller.abort(),
    }
  },

  async getImageDimensions(
    file: File | NativeFileReference
  ): Promise<{ width: number; height: number }> {
    const uri = getFileUri(file)
    // Dynamic import to avoid bundling react-native in web builds
    const RN = require('react-native') as { Image: { getSize: (uri: string, success: (width: number, height: number) => void, failure: (error: Error) => void) => void } }
    return new Promise((resolve, reject) => {
      RN.Image.getSize(
        uri,
        (width: number, height: number) => resolve({ width, height }),
        reject
      )
    })
  },

  async compressImage(
    file: File | NativeFileReference,
    options: ImageProcessingOptions
  ): Promise<Blob> {
    const uri = getFileUri(file)
    const fileName = isNativeFileReference(file) ? file.name : 'image'

    // Use expo-image-manipulator if available
    try {
      // Dynamic import
      const ImageManipulator = require('expo-image-manipulator') as {
        manipulateAsync: (
          uri: string,
          actions: Array<{ resize?: { width?: number; height?: number } }>,
          options: { compress?: number; format?: string }
        ) => Promise<{ uri: string }>
        SaveFormat?: { JPEG: string; PNG: string; WEBP: string }
      }

      const actions: Array<{ resize?: { width?: number; height?: number } }> = []

      if (options.maxWidth || options.maxHeight) {
        actions.push({
          resize: {
            width: options.maxWidth,
            height: options.maxHeight,
          },
        })
      }

      const formatMap: Record<string, string> = {
        jpeg: ImageManipulator.SaveFormat?.JPEG || 'jpeg',
        png: ImageManipulator.SaveFormat?.PNG || 'png',
        webp: ImageManipulator.SaveFormat?.WEBP || 'webp',
      }

      const result = await ImageManipulator.manipulateAsync(
        uri,
        actions,
        {
          compress: options.quality || 0.8,
          format: formatMap[options.format || 'jpeg'],
        }
      )

      // Return as a fake Blob with the URI
      // In React Native, we pass the URI to FormData directly
      return {
        uri: result.uri,
        type: `image/${options.format || 'jpeg'}`,
        name: fileName,
      } as unknown as Blob
    } catch {
      throw new Error(
        'Image compression requires expo-image-manipulator'
      )
    }
  },
}

// Set the platform adapter when this module is imported
setPlatform(nativePlatform)

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Try to import react-native-fs or expo-file-system
 */
async function tryImportRNFS(): Promise<{
  readFile: (uri: string, encoding: string) => Promise<string>
}> {
  // Try react-native-fs first
  try {
    const RNFS = require('react-native-fs') as {
      readFile: (uri: string, encoding: string) => Promise<string>
    }
    return RNFS
  } catch {
    // Fall back to expo-file-system
    try {
      const FileSystem = require('expo-file-system') as {
        readAsStringAsync: (
          uri: string,
          options?: { encoding?: string }
        ) => Promise<string>
        EncodingType: { Base64: string; UTF8: string }
      }
      return {
        readFile: async (uri: string, encoding: string) => {
          const content = await FileSystem.readAsStringAsync(uri, {
            encoding:
              encoding === 'base64'
                ? FileSystem.EncodingType.Base64
                : FileSystem.EncodingType.UTF8,
          })
          return content
        },
      }
    } catch {
      throw new Error(
        'No file system module available. Install react-native-fs or expo-file-system.'
      )
    }
  }
}

/**
 * Convert base64 string to ArrayBuffer
 */
function base64ToArrayBuffer(base64: string): ArrayBuffer {
  // Use atob if available (React Native Hermes supports it)
  if (typeof atob === 'function') {
    const binaryString = atob(base64)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    return bytes.buffer
  }

  // Fallback for older React Native versions
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const lookup = new Uint8Array(256)
  for (let i = 0; i < chars.length; i++) {
    lookup[chars.charCodeAt(i)] = i
  }

  const len = base64.length
  let bufferLength = len * 0.75
  if (base64[len - 1] === '=') bufferLength--
  if (base64[len - 2] === '=') bufferLength--

  const arraybuffer = new ArrayBuffer(bufferLength)
  const bytes = new Uint8Array(arraybuffer)

  let p = 0
  for (let i = 0; i < len; i += 4) {
    const encoded1 = lookup[base64.charCodeAt(i)]!
    const encoded2 = lookup[base64.charCodeAt(i + 1)]!
    const encoded3 = lookup[base64.charCodeAt(i + 2)]!
    const encoded4 = lookup[base64.charCodeAt(i + 3)]!

    bytes[p++] = (encoded1 << 2) | (encoded2 >> 4)
    bytes[p++] = ((encoded2 & 15) << 4) | (encoded3 >> 2)
    bytes[p++] = ((encoded3 & 3) << 6) | (encoded4 & 63)
  }

  return arraybuffer
}

/**
 * Create FormData for React Native file upload
 */
export function createNativeFormData(
  file: NativeFileReference,
  fieldName: string = 'file',
  additionalFields?: Record<string, string>
): FormData {
  const formData = new FormData()

  // React Native's FormData accepts objects with uri, type, name
  formData.append(fieldName, {
    uri: file.uri,
    type: file.type,
    name: file.name,
  } as unknown as Blob)

  if (additionalFields) {
    Object.entries(additionalFields).forEach(([key, value]) => {
      formData.append(key, value)
    })
  }

  return formData
}
