import type { PlatformAdapter } from '../types'
import { webPlatform } from './web'

let currentPlatform: PlatformAdapter | null = null

/**
 * Get the current platform adapter
 */
export function getPlatform(): PlatformAdapter {
  if (currentPlatform) return currentPlatform

  // SSR check - no window
  if (typeof window === 'undefined') {
    return createSSRPlatform()
  }

  // React Native check
  if (
    typeof navigator !== 'undefined' &&
    navigator.product === 'ReactNative'
  ) {
    // Platform will be set by native adapter import
    console.warn(
      '@samithahansaka/dropup: React Native detected. Please import from "@samithahansaka/dropup/native" instead.'
    )
    return createSSRPlatform() // Return SSR platform as fallback
  }

  // Default to web platform
  currentPlatform = webPlatform
  return currentPlatform
}

/**
 * Set the platform adapter (used by native adapter)
 */
export function setPlatform(platform: PlatformAdapter): void {
  currentPlatform = platform
}

/**
 * Reset platform (for testing)
 */
export function resetPlatform(): void {
  currentPlatform = null
}

/**
 * Create a no-op SSR platform that's safe to use during server-side rendering
 */
function createSSRPlatform(): PlatformAdapter {
  const ssrError = (method: string) => () => {
    throw new Error(
      `dropup: ${method}() is not available during server-side rendering`
    )
  }

  return {
    name: 'ssr',
    readAsArrayBuffer: ssrError('readAsArrayBuffer'),
    readAsDataURL: ssrError('readAsDataURL'),
    createObjectURL: () => '',
    revokeObjectURL: () => {},
    upload: ssrError('upload'),
    getImageDimensions: ssrError('getImageDimensions'),
    compressImage: ssrError('compressImage'),
  }
}

/**
 * Check if running in browser environment
 */
export function isBrowser(): boolean {
  return typeof window !== 'undefined'
}

/**
 * Check if running in React Native environment
 */
export function isReactNative(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    navigator.product === 'ReactNative'
  )
}

/**
 * Check if running in SSR environment
 */
export function isSSR(): boolean {
  return typeof window === 'undefined'
}
