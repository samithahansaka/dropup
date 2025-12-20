---
sidebar_position: 2
title: Options
description: Complete options reference for useDropup
---

# Options Reference

All configuration options for the `useDropup` hook.

## Validation Options

### accept

File types to accept.

```tsx
// Single MIME type
useDropup({ accept: 'image/png' });

// Multiple MIME types
useDropup({ accept: 'image/png, image/jpeg, image/gif' });

// Wildcard
useDropup({ accept: 'image/*' });

// By extension
useDropup({ accept: '.pdf, .doc, .docx' });

// Array format
useDropup({ accept: ['image/*', 'application/pdf', '.txt'] });
```

| Type | Default |
|------|---------|
| `string \| string[]` | `undefined` (all files) |

### maxSize

Maximum file size in bytes.

```tsx
useDropup({ maxSize: 10 * 1024 * 1024 }); // 10MB
```

| Type | Default |
|------|---------|
| `number` | `undefined` (no limit) |

### minSize

Minimum file size in bytes.

```tsx
useDropup({ minSize: 1024 }); // 1KB minimum
```

| Type | Default |
|------|---------|
| `number` | `undefined` (no limit) |

### maxFiles

Maximum number of files allowed.

```tsx
useDropup({ maxFiles: 5 });
```

| Type | Default |
|------|---------|
| `number` | `undefined` (no limit) |

### maxWidth / maxHeight

Maximum image dimensions in pixels.

```tsx
useDropup({
  accept: 'image/*',
  maxWidth: 4096,
  maxHeight: 4096,
});
```

| Type | Default |
|------|---------|
| `number` | `undefined` (no limit) |

### minWidth / minHeight

Minimum image dimensions in pixels.

```tsx
useDropup({
  accept: 'image/*',
  minWidth: 100,
  minHeight: 100,
});
```

| Type | Default |
|------|---------|
| `number` | `undefined` (no limit) |

### customRules

Custom validation functions.

```tsx
useDropup({
  customRules: [
    // Sync validation
    (file) => {
      if (file.name.includes('draft')) {
        return 'Draft files not allowed';
      }
      return true;
    },
    // Async validation
    async (file) => {
      const exists = await checkServerDuplicate(file);
      return exists ? 'File already exists' : true;
    },
  ],
});
```

| Type | Default |
|------|---------|
| `ValidationRule[]` | `[]` |

**ValidationRule type:**
```tsx
type ValidationRule = (file: File) => boolean | string | Promise<boolean | string>;
```

## Behavior Options

### multiple

Allow multiple file selection.

```tsx
useDropup({ multiple: true });  // Multiple files
useDropup({ multiple: false }); // Single file only
```

| Type | Default |
|------|---------|
| `boolean` | `true` |

### disabled

Disable the dropzone.

```tsx
useDropup({ disabled: true });
```

| Type | Default |
|------|---------|
| `boolean` | `false` |

### autoUpload

Automatically start upload when files are added.

```tsx
useDropup({
  upload: { url: '/api/upload' },
  autoUpload: true,
});
```

| Type | Default |
|------|---------|
| `boolean` | `false` |

### generatePreviews

Generate preview URLs for image files.

```tsx
useDropup({ generatePreviews: true });

// Access preview
files[0].preview // "blob:http://..."
```

| Type | Default |
|------|---------|
| `boolean` | `true` |

## Upload Configuration

### upload

Configure the upload destination and behavior.

#### URL-based Configuration

```tsx
useDropup({
  upload: {
    url: '/api/upload',
    method: 'POST',
    headers: {
      'Authorization': 'Bearer token',
    },
    fieldName: 'file',
    withCredentials: true,
    timeout: 30000,
  },
});
```

**UploadConfig properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `url` | `string` | Required | Upload endpoint URL |
| `method` | `string` | `'POST'` | HTTP method |
| `headers` | `Record<string, string>` | `{}` | Request headers |
| `fieldName` | `string` | `'file'` | Form field name for file |
| `withCredentials` | `boolean` | `false` | Include cookies |
| `timeout` | `number` | `0` | Request timeout (ms) |
| `data` | `Record<string, unknown>` | `{}` | Additional form data |

#### Custom Uploader

```tsx
useDropup({
  upload: async (file, options) => {
    const formData = new FormData();
    formData.append('file', file.file);

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
      signal: options.signal,
    });

    const data = await response.json();
    return { url: data.url };
  },
});
```

**CustomUploader type:**
```tsx
type CustomUploader = (
  file: DropupFile,
  options: UploadOptions
) => Promise<UploadResult>;

interface UploadOptions {
  signal: AbortSignal;
  onProgress: (progress: number) => void;
}

interface UploadResult {
  url?: string;
  response?: unknown;
}
```

#### Cloud Uploaders

```tsx
import { createS3Uploader } from '@samithahansaka/dropup/cloud/s3';

useDropup({
  upload: createS3Uploader({
    getPresignedUrl: async (file) => {
      const res = await fetch('/api/s3-presign', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, type: file.type }),
      });
      return res.json();
    },
  }),
});
```

## Callback Options

### onFilesAdded

Called when files are added (after validation).

```tsx
useDropup({
  onFilesAdded: (files) => {
    console.log('Added:', files.map(f => f.name));
  },
});
```

| Type |
|------|
| `(files: DropupFile[]) => void` |

### onFileRemoved

Called when a file is removed.

```tsx
useDropup({
  onFileRemoved: (file) => {
    console.log('Removed:', file.name);
  },
});
```

| Type |
|------|
| `(file: DropupFile) => void` |

### onValidationError

Called when files fail validation.

```tsx
useDropup({
  accept: 'image/*',
  onValidationError: (errors) => {
    errors.forEach(({ file, errors }) => {
      console.log(`${file.name}: ${errors.join(', ')}`);
    });
  },
});
```

| Type |
|------|
| `(errors: ValidationError[]) => void` |

### onUploadStart

Called when a file starts uploading.

```tsx
useDropup({
  onUploadStart: (file) => {
    console.log('Starting upload:', file.name);
  },
});
```

| Type |
|------|
| `(file: DropupFile) => void` |

### onUploadProgress

Called during upload progress.

```tsx
useDropup({
  onUploadProgress: (file, progress) => {
    console.log(`${file.name}: ${progress}%`);
  },
});
```

| Type |
|------|
| `(file: DropupFile, progress: number) => void` |

### onUploadComplete

Called when a file upload completes.

```tsx
useDropup({
  onUploadComplete: (file, response) => {
    console.log('Uploaded:', file.uploadedUrl);
    console.log('Server response:', response);
  },
});
```

| Type |
|------|
| `(file: DropupFile, response: unknown) => void` |

### onUploadError

Called when a file upload fails.

```tsx
useDropup({
  onUploadError: (file, error) => {
    console.error(`Failed: ${file.name}`, error.message);
  },
});
```

| Type |
|------|
| `(file: DropupFile, error: DropupError) => void` |

### onAllComplete

Called when all files finish uploading.

```tsx
useDropup({
  onAllComplete: (files) => {
    const successful = files.filter(f => f.status === 'complete');
    console.log(`${successful.length}/${files.length} uploaded successfully`);
  },
});
```

| Type |
|------|
| `(files: DropupFile[]) => void` |

## Complete Example

```tsx
const { files, actions, state, getDropProps, getInputProps } = useDropup({
  // Validation
  accept: ['image/*', 'application/pdf'],
  maxSize: 10 * 1024 * 1024,
  maxFiles: 5,

  // Behavior
  multiple: true,
  autoUpload: false,
  generatePreviews: true,

  // Upload
  upload: {
    url: '/api/upload',
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  },

  // Callbacks
  onFilesAdded: (files) => {
    toast.info(`${files.length} file(s) added`);
  },
  onValidationError: (errors) => {
    toast.error(`${errors.length} file(s) rejected`);
  },
  onUploadProgress: (file, progress) => {
    console.log(`${file.name}: ${progress}%`);
  },
  onUploadComplete: (file) => {
    toast.success(`${file.name} uploaded!`);
  },
  onUploadError: (file, error) => {
    toast.error(`${file.name} failed: ${error.message}`);
  },
  onAllComplete: (files) => {
    const count = files.filter(f => f.status === 'complete').length;
    toast.success(`All done! ${count} files uploaded.`);
  },
});
```
