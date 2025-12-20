---
sidebar_position: 2
title: TypeScriptガイド
description: TypeScriptでDropupを使用する
---

# TypeScriptガイド

DropupはTypeScriptで書かれており、包括的な型定義を提供します。

## 基本的な使い方

```tsx
import { useDropup } from '@samithahansaka/dropup';
import type { DropupFile, UseDropupOptions } from '@samithahansaka/dropup';

function Uploader() {
  const { files, actions, state } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
  });

  // filesはDropupFile[]
  // actionsはDropupActions
  // stateはDropupState

  return (
    // ...
  );
}
```

## 型のインポート

```tsx
import type {
  // コア型
  DropupFile,
  DropupState,
  DropupActions,
  DropupError,

  // オプションと設定
  UseDropupOptions,
  UploadConfig,
  CustomUploader,
  ValidationRule,

  // ステータス型
  FileStatus,
  DropupStatus,

  // 戻り値型
  UseDropupReturn,

  // 検証
  ValidationError,
} from '@samithahansaka/dropup';
```

## 型付きオプション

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
    console.log('追加:', files);
  },

  onUploadComplete: (file: DropupFile, response: unknown) => {
    console.log('完了:', file.uploadedUrl);
  },

  customRules: [
    (file: File): boolean | string => {
      if (file.name.length > 100) {
        return 'ファイル名が長すぎます';
      }
      return true;
    },
  ],
};

const { files, actions, state } = useDropup(options);
```

## 型安全なコールバック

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

## カスタムアップローダー型

```tsx
import type { CustomUploader, UploadOptions, UploadResult } from '@samithahansaka/dropup';

const myUploader: CustomUploader = async (
  file,    // DropupFile
  options  // UploadOptions
): Promise<UploadResult> => {
  const { signal, onProgress } = options;

  // ここにアップロードロジック...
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

## 検証ルール型

```tsx
import type { ValidationRule } from '@samithahansaka/dropup';

// 同期ルール
const checkFilename: ValidationRule = (file: File) => {
  if (file.name.includes('draft')) {
    return 'ドラフトファイルは許可されていません';
  }
  return true;
};

// 非同期ルール
const checkServer: ValidationRule = async (file: File) => {
  const exists = await fetch(`/api/check?name=${file.name}`);
  if (await exists.json()) {
    return 'ファイルは既に存在します';
  }
  return true;
};

useDropup({
  customRules: [checkFilename, checkServer],
});
```

## ジェネリックドロップゾーンProps

```tsx
import { useDropup } from '@samithahansaka/dropup';

function TypedDropZone() {
  const { getDropProps, getInputProps } = useDropup();

  // getDropPropsに要素型を指定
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

## ファイルステータスの型ガード

```tsx
import type { DropupFile, FileStatus } from '@samithahansaka/dropup';

// 型ガード関数
function isUploading(file: DropupFile): file is DropupFile & { status: 'uploading' } {
  return file.status === 'uploading';
}

function isComplete(file: DropupFile): file is DropupFile & { status: 'complete' } {
  return file.status === 'complete';
}

function hasError(file: DropupFile): file is DropupFile & { status: 'error' } {
  return file.status === 'error';
}

// 使い方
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

## DropupFileメタデータの拡張

```tsx
import type { DropupFile } from '@samithahansaka/dropup';

// メタデータ型を定義
interface CustomMeta {
  category: string;
  tags: string[];
  description?: string;
}

// 型アサーションで使用
const { files, actions } = useDropup();

// 型付きメタデータで更新
actions.updateFileMeta(files[0].id, {
  category: 'documents',
  tags: ['important', 'work'],
} as CustomMeta);

// 型アサーションでアクセス
const meta = files[0].meta as CustomMeta | undefined;
console.log(meta?.category);
```

## DropupとコンポーネントProps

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

// ファイルプレビューコンポーネント
interface FilePreviewProps {
  file: DropupFile;
  onRemove: (id: string) => void;
}

function FilePreview({ file, onRemove }: FilePreviewProps) {
  return (
    <div>
      <span>{file.name}</span>
      <span>{file.status}</span>
      <button onClick={() => onRemove(file.id)}>削除</button>
    </div>
  );
}
```

## クラウドアップローダー型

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

## strictモード設定

最大限の型安全性のために：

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

## 宣言ファイル

Dropup型を拡張する必要がある場合：

```tsx
// types/dropup.d.ts
import '@samithahansaka/dropup';

declare module '@samithahansaka/dropup' {
  interface DropupFile {
    // カスタムプロパティを追加
    customField?: string;
  }
}
```

## Reactコンポーネント型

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
