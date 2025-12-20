---
sidebar_position: 2
title: TypeScript මාර්ගෝපදේශය
description: TypeScript සමඟ Dropup භාවිතා කිරීම
---

# TypeScript මාර්ගෝපදේශය

Dropup TypeScript වලින් ලියා ඇති අතර සවිස්තරාත්මක type definitions සපයයි.

## මූලික භාවිතය

```tsx
import { useDropup } from '@samithahansaka/dropup';
import type { DropupFile, UseDropupOptions } from '@samithahansaka/dropup';

function Uploader() {
  const { files, actions, state } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
  });

  // files යනු DropupFile[]
  // actions යනු DropupActions
  // state යනු DropupState

  return (
    // ...
  );
}
```

## Types Import කිරීම

```tsx
import type {
  // Core types
  DropupFile,
  DropupState,
  DropupActions,
  DropupError,

  // Options & Config
  UseDropupOptions,
  UploadConfig,
  CustomUploader,
  ValidationRule,

  // Status types
  FileStatus,
  DropupStatus,

  // Return type
  UseDropupReturn,

  // Validation
  ValidationError,
} from '@samithahansaka/dropup';
```

## Typed Options

```tsx
const options: UseDropupOptions = {
  accept: ['image/*', 'application/pdf'],
  maxSize: 10 * 1024 * 1024,
  maxFiles: 5,

  upload: {
    url: '/api/upload',
    method: 'POST',
    headers: {
      'Authorization': 'Bearer token',
    },
  },

  onFilesAdded: (files: DropupFile[]) => {
    console.log('එකතු විය:', files);
  },

  onUploadComplete: (file: DropupFile, response: unknown) => {
    console.log('සම්පූර්ණයි:', file.uploadedUrl);
  },

  customRules: [
    (file: File): boolean | string => {
      if (file.name.length > 100) {
        return 'ගොනු නාමය දිග වැඩියි';
      }
      return true;
    },
  ],
};

const { files, actions, state } = useDropup(options);
```

## Type-Safe Callbacks

```tsx
import type { DropupFile, DropupError, ValidationError } from '@samithahansaka/dropup';

const options: UseDropupOptions = {
  onFilesAdded: (files: DropupFile[]) => {
    files.forEach(file => {
      console.log(file.id);     // string
      console.log(file.name);   // string
      console.log(file.size);   // number
      console.log(file.status); // FileStatus
    });
  },

  onValidationError: (errors: ValidationError[]) => {
    errors.forEach(({ file, errors }) => {
      console.log(file.name);   // File.name
      console.log(errors);      // string[]
    });
  },

  onUploadError: (file: DropupFile, error: DropupError) => {
    console.log(error.code);    // string
    console.log(error.message); // string
    console.log(error.cause);   // Error | undefined
  },
};
```

## Custom Uploader Type

```tsx
import type { CustomUploader, UploadOptions, UploadResult } from '@samithahansaka/dropup';

const myUploader: CustomUploader = async (
  file,    // DropupFile
  options  // UploadOptions
): Promise<UploadResult> => {
  const { signal, onProgress } = options;

  // Upload logic මෙතැන...
  onProgress(50);

  return {
    url: 'https://example.com/uploaded-file',
    response: { id: '123' },
  };
};

useDropup({
  upload: myUploader,
});
```

## Validation Rules Type

```tsx
import type { ValidationRule } from '@samithahansaka/dropup';

// Sync rule
const checkFilename: ValidationRule = (file: File) => {
  if (file.name.includes('draft')) {
    return 'Draft ගොනු අවසර නැත';
  }
  return true;
};

// Async rule
const checkServer: ValidationRule = async (file: File) => {
  const exists = await fetch(`/api/check?name=${file.name}`);
  if (await exists.json()) {
    return 'ගොනුව දැනටමත් පවතී';
  }
  return true;
};

useDropup({
  customRules: [checkFilename, checkServer],
});
```

## Generic Drop Zone Props

```tsx
import { useDropup } from '@samithahansaka/dropup';

function TypedDropZone() {
  const { getDropProps, getInputProps } = useDropup();

  // getDropProps සඳහා element type නියම කරන්න
  const dropProps = getDropProps<HTMLDivElement>({
    className: 'dropzone',
    'data-testid': 'upload-zone',
  });

  return (
    <div {...dropProps}>
      <input {...getInputProps()} />
    </div>
  );
}
```

## File Status Type Guards

```tsx
import type { DropupFile, FileStatus } from '@samithahansaka/dropup';

// Type guard functions
function isUploading(file: DropupFile): file is DropupFile & { status: 'uploading' } {
  return file.status === 'uploading';
}

function isComplete(file: DropupFile): file is DropupFile & { status: 'complete' } {
  return file.status === 'complete';
}

function hasError(file: DropupFile): file is DropupFile & { status: 'error' } {
  return file.status === 'error';
}

// භාවිතය
function FileList({ files }: { files: DropupFile[] }) {
  const uploading = files.filter(isUploading);
  const completed = files.filter(isComplete);
  const failed = files.filter(hasError);

  return (
    <>
      {uploading.map(file => (
        <div key={file.id}>
          {file.name} - {file.progress}%
        </div>
      ))}
    </>
  );
}
```

## DropupFile Metadata විස්තීර්ණ කිරීම

```tsx
import type { DropupFile } from '@samithahansaka/dropup';

// ඔබගේ metadata type අර්ථ දක්වන්න
interface CustomMeta {
  category: string;
  tags: string[];
  description?: string;
}

// Type assertion සමඟ භාවිතා කරන්න
const { files, actions } = useDropup();

// Typed metadata සමඟ යාවත්කාලීන කරන්න
actions.updateFileMeta(files[0].id, {
  category: 'documents',
  tags: ['important', 'work'],
} as CustomMeta);

// Type assertion සමඟ access කරන්න
const meta = files[0].meta as CustomMeta | undefined;
console.log(meta?.category);
```

## Dropup සමඟ Component Props

```tsx
import type { DropupFile, DropupState, DropupActions } from '@samithahansaka/dropup';

interface UploaderProps {
  onUploadComplete?: (files: DropupFile[]) => void;
  maxFiles?: number;
  accept?: string | string[];
}

function Uploader({ onUploadComplete, maxFiles, accept }: UploaderProps) {
  const { files, state, actions, getDropProps, getInputProps } = useDropup({
    maxFiles,
    accept,
    onAllComplete: onUploadComplete,
  });

  return (
    // ...
  );
}

// File preview component
interface FilePreviewProps {
  file: DropupFile;
  onRemove: (id: string) => void;
}

function FilePreview({ file, onRemove }: FilePreviewProps) {
  return (
    <div>
      <span>{file.name}</span>
      <span>{file.status}</span>
      <button onClick={() => onRemove(file.id)}>ඉවත් කරන්න</button>
    </div>
  );
}
```

## Cloud Uploader Types

```tsx
import { createS3Uploader } from '@samithahansaka/dropup/cloud/s3';
import type { DropupFile } from '@samithahansaka/dropup';

interface PresignedUrlResponse {
  url: string;
  fields?: Record<string, string>;
}

const s3Uploader = createS3Uploader({
  getPresignedUrl: async (file: DropupFile): Promise<PresignedUrlResponse> => {
    const response = await fetch('/api/presign', {
      method: 'POST',
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type,
      }),
    });
    return response.json();
  },
});
```

## Strict Mode Configuration

උපරිම type safety සඳහා:

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUncheckedIndexedAccess": true
  }
}
```

## Declaration Files

Dropup types විස්තීර්ණ කිරීමට අවශ්‍ය නම්:

```tsx
// types/dropup.d.ts
import '@samithahansaka/dropup';

declare module '@samithahansaka/dropup' {
  interface DropupFile {
    // Custom properties එකතු කරන්න
    customField?: string;
  }
}
```

## React Component Types

```tsx
import type { ReactNode, CSSProperties } from 'react';
import type { UseDropupReturn } from '@samithahansaka/dropup';

interface DropZoneProps {
  children?: ReactNode;
  style?: CSSProperties;
  className?: string;
  dropup: UseDropupReturn;
}

function DropZone({ children, style, className, dropup }: DropZoneProps) {
  const { getDropProps, getInputProps, state } = dropup;

  return (
    <div
      {...getDropProps({ style, className })}
      data-dragging={state.isDragging}
    >
      <input {...getInputProps()} />
      {children}
    </div>
  );
}
```
