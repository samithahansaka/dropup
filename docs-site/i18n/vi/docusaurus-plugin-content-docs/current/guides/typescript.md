---
sidebar_position: 2
title: Hướng dẫn TypeScript
description: Sử dụng Dropup với TypeScript
---

# Hướng dẫn TypeScript

Dropup được viết bằng TypeScript và cung cấp định nghĩa kiểu toàn diện.

## Sử dụng cơ bản

```tsx
import { useDropup } from '@samithahansaka/dropup';
import type { DropupFile, UseDropupOptions } from '@samithahansaka/dropup';

function Uploader() {
  const { files, actions, state } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
  });

  // files là DropupFile[]
  // actions là DropupActions
  // state là DropupState

  return (
    // ...
  );
}
```

## Import Types

```tsx
import type {
  // Kiểu cốt lõi
  DropupFile,
  DropupState,
  DropupActions,
  DropupError,

  // Tùy chọn & Cấu hình
  UseDropupOptions,
  UploadConfig,
  CustomUploader,
  ValidationRule,

  // Kiểu trạng thái
  FileStatus,
  DropupStatus,

  // Kiểu trả về
  UseDropupReturn,

  // Xác thực
  ValidationError,
} from '@samithahansaka/dropup';
```

## Options có kiểu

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
    console.log('Đã thêm:', files);
  },

  onUploadComplete: (file: DropupFile, response: unknown) => {
    console.log('Hoàn thành:', file.uploadedUrl);
  },

  customRules: [
    (file: File): boolean | string => {
      if (file.name.length > 100) {
        return 'Tên tệp quá dài';
      }
      return true;
    },
  ],
};

const { files, actions, state } = useDropup(options);
```

## Callbacks an toàn kiểu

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

## Kiểu Custom Uploader

```tsx
import type { CustomUploader, UploadOptions, UploadResult } from '@samithahansaka/dropup';

const myUploader: CustomUploader = async (
  file,    // DropupFile
  options  // UploadOptions
): Promise<UploadResult> => {
  const { signal, onProgress } = options;

  // Logic tải lên ở đây...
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

## Kiểu Validation Rules

```tsx
import type { ValidationRule } from '@samithahansaka/dropup';

// Rule đồng bộ
const checkFilename: ValidationRule = (file: File) => {
  if (file.name.includes('draft')) {
    return 'Không cho phép tệp nháp';
  }
  return true;
};

// Rule bất đồng bộ
const checkServer: ValidationRule = async (file: File) => {
  const exists = await fetch(`/api/check?name=${file.name}`);
  if (await exists.json()) {
    return 'Tệp đã tồn tại';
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

  // Chỉ định kiểu phần tử cho getDropProps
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

## Type Guards cho File Status

```tsx
import type { DropupFile, FileStatus } from '@samithahansaka/dropup';

// Hàm type guard
function isUploading(file: DropupFile): file is DropupFile & { status: 'uploading' } {
  return file.status === 'uploading';
}

function isComplete(file: DropupFile): file is DropupFile & { status: 'complete' } {
  return file.status === 'complete';
}

function hasError(file: DropupFile): file is DropupFile & { status: 'error' } {
  return file.status === 'error';
}

// Sử dụng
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

## Mở rộng Metadata DropupFile

```tsx
import type { DropupFile } from '@samithahansaka/dropup';

// Định nghĩa kiểu metadata của bạn
interface CustomMeta {
  category: string;
  tags: string[];
  description?: string;
}

// Sử dụng với type assertion
const { files, actions } = useDropup();

// Cập nhật với metadata có kiểu
actions.updateFileMeta(files[0].id, {
  category: 'documents',
  tags: ['important', 'work'],
} as CustomMeta);

// Truy cập với type assertion
const meta = files[0].meta as CustomMeta | undefined;
console.log(meta?.category);
```

## Props Component với Dropup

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

// Component xem trước tệp
interface FilePreviewProps {
  file: DropupFile;
  onRemove: (id: string) => void;
}

function FilePreview({ file, onRemove }: FilePreviewProps) {
  return (
    <div>
      <span>{file.name}</span>
      <span>{file.status}</span>
      <button onClick={() => onRemove(file.id)}>Xóa</button>
    </div>
  );
}
```

## Kiểu Cloud Uploader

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

## Cấu hình Strict Mode

Để có an toàn kiểu tối đa:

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

## Tệp Declaration

Nếu bạn cần mở rộng kiểu Dropup:

```tsx
// types/dropup.d.ts
import '@samithahansaka/dropup';

declare module '@samithahansaka/dropup' {
  interface DropupFile {
    // Thêm thuộc tính tùy chỉnh
    customField?: string;
  }
}
```

## Kiểu React Component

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
