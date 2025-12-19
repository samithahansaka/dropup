# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2024-12-19

### Added

- Initial release
- `useDropup` hook for file upload management
- Drag-and-drop support with `getDropProps()`
- File input support with `getInputProps()`
- Progress tracking for uploads
- File validation (type, size, dimensions)
- Custom validation rules support
- Chunked upload support for large files
- tus protocol support for resumable uploads (`dropup/tus`)
- Image processing utilities (`dropup/image`)
  - Preview generation
  - Image compression
  - EXIF orientation fix
- Cloud storage helpers (`dropup/cloud/*`)
  - AWS S3 presigned URL support
  - Google Cloud Storage support
  - Azure Blob Storage support
- React Native support (`dropup/native`)
- Retry logic with exponential backoff
- SSR-safe implementation
- Full TypeScript support
- Comprehensive test suite

### Security

- Client-side file validation
- Safe filename validation rule
- MIME type verification rule

[Unreleased]: https://github.com/samithahansaka/dropup/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/samithahansaka/dropup/releases/tag/v0.1.0
