---
sidebar_position: 2
title: TypeScript 指南
description: 在 TypeScript 中使用 Dropup
---

# TypeScript 指南

Dropup 使用 TypeScript 編寫，並提供完整的型別定義。

## 基本用法

```tsx
import { useDropup } from '@samithahansaka/dropup';
import type { DropupFile, UseDropupOptions } from '@samithahansaka/dropup';

function Uploader() {
  const { files, actions, state } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
  });

  // files 是 DropupFile[]
  // actions 是 DropupActions
  // state 是 DropupState

  return (
    // ...
  );
}
```

## 匯入型別

```tsx
import type {
  // 核心型別
  DropupFile,
  DropupState,
  DropupActions,
  DropupError,

  // 選項與設定
  UseDropupOptions,
  UploadConfig,
  CustomUploader,
  ValidationRule,

  // 狀態型別
  FileStatus,
  DropupStatus,

  // 回傳型別
  UseDropupReturn,

  // 驗證
  ValidationError,
} from '@samithahansaka/dropup';
```

## 型別安全的選項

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
    console.log('已新增:', files);
  },

  onUploadComplete: (file: DropupFile, response: unknown) => {
    console.log('完成:', file.uploadedUrl);
  },

  customRules: [
    (file: File): boolean | string => {
      if (file.name.length > 100) {
        return '檔案名稱過長';
      }
      return true;
    },
  ],
};

const { files, actions, state } = useDropup(options);
```

## 型別安全的回呼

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

## 自訂上傳器型別

```tsx
import type { CustomUploader, UploadOptions, UploadResult } from '@samithahansaka/dropup';

const myUploader: CustomUploader = async (
  file,    // DropupFile
  options  // UploadOptions
): Promise<UploadResult> => {
  const { signal, onProgress } = options;

  // 上傳邏輯...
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

## 驗證規則型別

```tsx
import type { ValidationRule } from '@samithahansaka/dropup';

// 同步規則
const checkFilename: ValidationRule = (file: File) => {
  if (file.name.includes('draft')) {
    return '不允許草稿檔案';
  }
  return true;
};

// 非同步規則
const checkServer: ValidationRule = async (file: File) => {
  const exists = await fetch(`/api/check?name=${file.name}`);
  if (await exists.json()) {
    return '檔案已存在';
  }
  return true;
};

useDropup({
  customRules: [checkFilename, checkServer],
});
```

## 泛型拖放區域屬性

```tsx
import { useDropup } from '@samithahansaka/dropup';

function TypedDropZone() {
  const { getDropProps, getInputProps } = useDropup();

  // 為 getDropProps 指定元素型別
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

## 檔案狀態型別守衛

```tsx
import type { DropupFile, FileStatus } from '@samithahansaka/dropup';

// 型別守衛函式
function isUploading(file: DropupFile): file is DropupFile & { status: 'uploading' } {
  return file.status === 'uploading';
}

function isComplete(file: DropupFile): file is DropupFile & { status: 'complete' } {
  return file.status === 'complete';
}

function hasError(file: DropupFile): file is DropupFile & { status: 'error' } {
  return file.status === 'error';
}

// 用法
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

## 擴展 DropupFile 的 Metadata

```tsx
import type { DropupFile } from '@samithahansaka/dropup';

// 定義您的 metadata 型別
interface CustomMeta {
  category: string;
  tags: string[];
  description?: string;
}

// 使用型別斷言
const { files, actions } = useDropup();

// 使用型別化的 metadata 更新
actions.updateFileMeta(files[0].id, {
  category: 'documents',
  tags: ['important', 'work'],
} as CustomMeta);

// 使用型別斷言存取
const meta = files[0].meta as CustomMeta | undefined;
console.log(meta?.category);
```

## 使用 Dropup 的元件 Props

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

// 檔案預覽元件
interface FilePreviewProps {
  file: DropupFile;
  onRemove: (id: string) => void;
}

function FilePreview({ file, onRemove }: FilePreviewProps) {
  return (
    <div>
      <span>{file.name}</span>
      <span>{file.status}</span>
      <button onClick={() => onRemove(file.id)}>移除</button>
    </div>
  );
}
```

## 雲端上傳器型別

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

## 嚴格模式設定

為獲得最大型別安全性：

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

## 宣告檔案

如果需要擴展 Dropup 型別：

```tsx
// types/dropup.d.ts
import '@samithahansaka/dropup';

declare module '@samithahansaka/dropup' {
  interface DropupFile {
    // 新增自訂屬性
    customField?: string;
  }
}
```

## React 元件型別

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
