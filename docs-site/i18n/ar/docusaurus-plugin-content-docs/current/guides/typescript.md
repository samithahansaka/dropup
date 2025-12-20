---
sidebar_position: 2
title: دليل TypeScript
description: استخدام Dropup مع TypeScript
---

# دليل TypeScript

Dropup مكتوب بـ TypeScript ويوفر تعريفات أنواع شاملة.

## الاستخدام الأساسي

```tsx
import { useDropup } from '@samithahansaka/dropup';
import type { DropupFile, UseDropupOptions } from '@samithahansaka/dropup';

function Uploader() {
  const { files, actions, state } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
  });

  // files من نوع DropupFile[]
  // actions من نوع DropupActions
  // state من نوع DropupState

  return (
    // ...
  );
}
```

## استيراد الأنواع

```tsx
import type {
  // الأنواع الأساسية
  DropupFile,
  DropupState,
  DropupActions,
  DropupError,

  // الخيارات والتكوين
  UseDropupOptions,
  UploadConfig,
  CustomUploader,
  ValidationRule,

  // أنواع الحالة
  FileStatus,
  DropupStatus,

  // نوع الإرجاع
  UseDropupReturn,

  // التحقق
  ValidationError,
} from '@samithahansaka/dropup';
```

## خيارات مُنمطة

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
    console.log('تمت الإضافة:', files);
  },

  onUploadComplete: (file: DropupFile, response: unknown) => {
    console.log('اكتمل:', file.uploadedUrl);
  },

  customRules: [
    (file: File): boolean | string => {
      if (file.name.length > 100) {
        return 'اسم الملف طويل جداً';
      }
      return true;
    },
  ],
};

const { files, actions, state } = useDropup(options);
```

## استدعاءات آمنة الأنواع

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

## نوع الرافع المخصص

```tsx
import type { CustomUploader, UploadOptions, UploadResult } from '@samithahansaka/dropup';

const myUploader: CustomUploader = async (
  file,    // DropupFile
  options  // UploadOptions
): Promise<UploadResult> => {
  const { signal, onProgress } = options;

  // منطق الرفع هنا...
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

## نوع قواعد التحقق

```tsx
import type { ValidationRule } from '@samithahansaka/dropup';

// قاعدة متزامنة
const checkFilename: ValidationRule = (file: File) => {
  if (file.name.includes('draft')) {
    return 'ملفات المسودة غير مسموح بها';
  }
  return true;
};

// قاعدة غير متزامنة
const checkServer: ValidationRule = async (file: File) => {
  const exists = await fetch(`/api/check?name=${file.name}`);
  if (await exists.json()) {
    return 'الملف موجود مسبقاً';
  }
  return true;
};

useDropup({
  customRules: [checkFilename, checkServer],
});
```

## خصائص منطقة الإفلات العامة

```tsx
import { useDropup } from '@samithahansaka/dropup';

function TypedDropZone() {
  const { getDropProps, getInputProps } = useDropup();

  // تحديد نوع العنصر لـ getDropProps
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

## حراس أنواع حالة الملف

```tsx
import type { DropupFile, FileStatus } from '@samithahansaka/dropup';

// دوال حراسة الأنواع
function isUploading(file: DropupFile): file is DropupFile & { status: 'uploading' } {
  return file.status === 'uploading';
}

function isComplete(file: DropupFile): file is DropupFile & { status: 'complete' } {
  return file.status === 'complete';
}

function hasError(file: DropupFile): file is DropupFile & { status: 'error' } {
  return file.status === 'error';
}

// الاستخدام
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

## توسيع البيانات الوصفية لـ DropupFile

```tsx
import type { DropupFile } from '@samithahansaka/dropup';

// تعريف نوع البيانات الوصفية
interface CustomMeta {
  category: string;
  tags: string[];
  description?: string;
}

// الاستخدام مع تأكيد النوع
const { files, actions } = useDropup();

// التحديث مع بيانات وصفية مُنمطة
actions.updateFileMeta(files[0].id, {
  category: 'documents',
  tags: ['important', 'work'],
} as CustomMeta);

// الوصول مع تأكيد النوع
const meta = files[0].meta as CustomMeta | undefined;
console.log(meta?.category);
```

## خصائص المكون مع Dropup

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

// مكون معاينة الملف
interface FilePreviewProps {
  file: DropupFile;
  onRemove: (id: string) => void;
}

function FilePreview({ file, onRemove }: FilePreviewProps) {
  return (
    <div>
      <span>{file.name}</span>
      <span>{file.status}</span>
      <button onClick={() => onRemove(file.id)}>إزالة</button>
    </div>
  );
}
```

## أنواع رافع السحابة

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

## تكوين الوضع الصارم

لأقصى درجات أمان الأنواع:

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

## ملفات التصريح

إذا كنت بحاجة لتوسيع أنواع Dropup:

```tsx
// types/dropup.d.ts
import '@samithahansaka/dropup';

declare module '@samithahansaka/dropup' {
  interface DropupFile {
    // إضافة خصائص مخصصة
    customField?: string;
  }
}
```

## أنواع مكونات React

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
