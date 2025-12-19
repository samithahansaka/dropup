import { defineConfig } from 'tsup'

export default defineConfig([
  // Core bundle
  {
    entry: {
      index: 'src/index.ts',
    },
    format: ['cjs', 'esm'],
    dts: true,
    splitting: false,
    sourcemap: true,
    clean: true,
    minify: true,
    treeshake: true,
    external: ['react', 'react-dom', 'react-native'],
    esbuildOptions(options) {
      options.banner = {
        js: '"use client";',
      }
    },
  },
  // tus module
  {
    entry: {
      'tus/index': 'src/tus/index.ts',
    },
    format: ['cjs', 'esm'],
    dts: true,
    splitting: false,
    sourcemap: true,
    minify: true,
    treeshake: true,
    external: ['react', 'react-native', 'tus-js-client'],
  },
  // Image processing module
  {
    entry: {
      'image/index': 'src/image/index.ts',
    },
    format: ['cjs', 'esm'],
    dts: true,
    splitting: false,
    sourcemap: true,
    minify: true,
    treeshake: true,
    external: ['react', 'react-native'],
  },
  // Cloud storage modules
  {
    entry: {
      'cloud/index': 'src/cloud/index.ts',
      'cloud/s3': 'src/cloud/s3.ts',
      'cloud/gcs': 'src/cloud/gcs.ts',
      'cloud/azure': 'src/cloud/azure.ts',
    },
    format: ['cjs', 'esm'],
    dts: true,
    splitting: false,
    sourcemap: true,
    minify: true,
    treeshake: true,
    external: ['react', 'react-native'],
  },
  // React Native adapter
  {
    entry: {
      'native/index': 'src/native/index.ts',
    },
    format: ['cjs', 'esm'],
    dts: true,
    splitting: false,
    sourcemap: true,
    minify: true,
    treeshake: true,
    external: [
      'react',
      'react-native',
      'react-native-fs',
      'expo-file-system',
      'expo-image-manipulator',
    ],
  },
])
