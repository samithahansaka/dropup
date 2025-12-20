---
sidebar_position: 4
title: دليل الترحيل
description: الترحيل من مكتبات الرفع الأخرى
---

# دليل الترحيل

كيفية الترحيل إلى Dropup من مكتبات الرفع الشائعة الأخرى.

## من react-dropzone

react-dropzone هي مكتبة سحب وإفلات شائعة. يوفر Dropup وظائف مماثلة مع دعم رفع مدمج.

### قبل (react-dropzone)

```tsx
import { useDropzone } from 'react-dropzone';

function OldUploader() {
  const [files, setFiles] = useState([]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'image/*': [] },
    maxSize: 10485760,
    onDrop: (acceptedFiles) => {
      setFiles(acceptedFiles.map(file => ({
        ...file,
        preview: URL.createObjectURL(file),
      })));
    },
  });

  const handleUpload = async () => {
    for (const file of files) {
      const formData = new FormData();
      formData.append('file', file);
      await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
    }
  };

  return (
    <div {...getRootProps()}>
      <input {...getInputProps()} />
      {isDragActive ? <p>أفلت هنا</p> : <p>اسحب الملفات هنا</p>}
    </div>
  );
}
```

### بعد (Dropup)

```tsx
import { useDropup } from '@samithahansaka/dropup';

function NewUploader() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
    upload: { url: '/api/upload' },  // رفع مدمج!
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      {state.isDragging ? <p>أفلت هنا</p> : <p>اسحب الملفات هنا</p>}

      {files.map(file => (
        <div key={file.id}>
          {file.preview && <img src={file.preview} />}
          <span>{file.progress}%</span>
        </div>
      ))}

      <button onClick={() => actions.upload()}>رفع</button>
    </div>
  );
}
```

### الاختلافات الرئيسية

| react-dropzone | Dropup |
|----------------|--------|
| `getRootProps()` | `getDropProps()` |
| `isDragActive` | `state.isDragging` |
| `accept: { 'image/*': [] }` | `accept: 'image/*'` |
| لا يدعم الرفع | رفع مدمج مع التقدم |
| تنظيف المعاينة يدوياً | تنظيف تلقائي |

## من react-uploady

react-uploady هي مكتبة رفع غنية بالميزات مع مكونات متعددة.

### قبل (react-uploady)

```tsx
import Uploady, { useItemProgressListener, useUploady } from '@rpldy/uploady';
import UploadDropZone from '@rpldy/upload-drop-zone';

function OldApp() {
  return (
    <Uploady destination={{ url: '/api/upload' }}>
      <UploadDropZone onDragOverClassName="drag-over">
        <div>أفلت الملفات هنا</div>
      </UploadDropZone>
      <UploadProgress />
    </Uploady>
  );
}

function UploadProgress() {
  useItemProgressListener((item) => {
    console.log(`${item.file.name}: ${item.completed}%`);
  });

  const { processPending } = useUploady();

  return <button onClick={processPending}>رفع</button>;
}
```

### بعد (Dropup)

```tsx
import { useDropup } from '@samithahansaka/dropup';

function NewApp() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },
    onUploadProgress: (file, progress) => {
      console.log(`${file.name}: ${progress}%`);
    },
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <div>أفلت الملفات هنا</div>

      {files.map(file => (
        <div key={file.id}>
          {file.name}: {file.progress}%
        </div>
      ))}

      <button onClick={() => actions.upload()}>رفع</button>
    </div>
  );
}
```

### الاختلافات الرئيسية

| react-uploady | Dropup |
|---------------|--------|
| Provider + مكونات | خطاف واحد |
| `useItemProgressListener` | استدعاء `onUploadProgress` |
| `processPending()` | `actions.upload()` |
| حزم متعددة | الكل في واحد |

## من react-dropzone-uploader

react-dropzone-uploader يجمع بين dropzone ووظائف الرفع.

### قبل (react-dropzone-uploader)

```tsx
import Dropzone from 'react-dropzone-uploader';
import 'react-dropzone-uploader/dist/styles.css';

function OldUploader() {
  const getUploadParams = () => ({ url: '/api/upload' });

  const handleChangeStatus = ({ meta, file }, status) => {
    console.log(status, meta, file);
  };

  return (
    <Dropzone
      getUploadParams={getUploadParams}
      onChangeStatus={handleChangeStatus}
      accept="image/*"
      maxSizeBytes={10485760}
    />
  );
}
```

### بعد (Dropup)

```tsx
import { useDropup } from '@samithahansaka/dropup';

function NewUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
    upload: { url: '/api/upload' },
    autoUpload: true,

    onUploadStart: (file) => console.log('جاري الرفع', file),
    onUploadComplete: (file) => console.log('تم', file),
    onUploadError: (file, err) => console.log('خطأ', file, err),
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      {/* واجهتك المخصصة */}
    </div>
  );
}
```

### الاختلافات الرئيسية

| react-dropzone-uploader | Dropup |
|------------------------|--------|
| مكون مع واجهة مدمجة | بدون واجهة (أحضر واجهتك) |
| `getUploadParams` | خيار `upload` |
| `onChangeStatus` | استدعاءات محددة |
| يتطلب استيراد CSS | بدون أنماط |

## من Uppy

Uppy هي أداة رفع كاملة الميزات.

### قبل (Uppy)

```tsx
import Uppy from '@uppy/core';
import Dashboard from '@uppy/dashboard';
import XHRUpload from '@uppy/xhr-upload';
import '@uppy/core/dist/style.css';
import '@uppy/dashboard/dist/style.css';

const uppy = new Uppy()
  .use(Dashboard, { inline: true, target: '#uppy' })
  .use(XHRUpload, { endpoint: '/api/upload' });

uppy.on('upload-success', (file, response) => {
  console.log('نجاح:', file, response);
});

function OldUploader() {
  return <div id="uppy" />;
}
```

### بعد (Dropup)

```tsx
import { useDropup } from '@samithahansaka/dropup';

function NewUploader() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },
    onUploadComplete: (file, response) => {
      console.log('نجاح:', file, response);
    },
  });

  return (
    <div>
      <div {...getDropProps()}>
        <input {...getInputProps()} />
        أفلت الملفات هنا
      </div>

      {files.map(file => (
        <div key={file.id}>
          {file.preview && <img src={file.preview} />}
          <span>{file.name}</span>
          <span>{file.progress}%</span>
        </div>
      ))}

      <button onClick={() => actions.upload()}>رفع</button>
    </div>
  );
}
```

### الاختلافات الرئيسية

| Uppy | Dropup |
|------|--------|
| واجهة كاملة مضمنة | بدون واجهة |
| نظام الإضافات | الكل في واحد |
| حزمة أكبر | < 10KB |
| API أمري | خطافات React |

## خطوات الترحيل الشائعة

### 1. تثبيت Dropup

```bash
npm uninstall react-dropzone react-uploady @rpldy/uploady  # إزالة القديم
npm install @samithahansaka/dropup
```

### 2. تحديث الاستيرادات

```tsx
// قبل
import { useDropzone } from 'react-dropzone';

// بعد
import { useDropup } from '@samithahansaka/dropup';
```

### 3. تحديث استخدام الخطاف

```tsx
// قبل
const { getRootProps, getInputProps, isDragActive } = useDropzone({...});

// بعد
const { getDropProps, getInputProps, state } = useDropup({...});
// استخدم state.isDragging بدلاً من isDragActive
```

### 4. إضافة تكوين الرفع

```tsx
// Dropup يتضمن وظائف الرفع
useDropup({
  upload: { url: '/api/upload' },
});
```

### 5. تحديث معالجات الأحداث

```tsx
// قبل (react-dropzone)
onDrop: (files) => {...}

// بعد (Dropup)
onFilesAdded: (files) => {...}
onUploadComplete: (file) => {...}
```

### 6. تحديث القالب

```tsx
// قبل
<div {...getRootProps()}>
  <input {...getInputProps()} />
</div>

// بعد
<div {...getDropProps()}>
  <input {...getInputProps()} />
</div>
```

## مقارنة الميزات

| الميزة | react-dropzone | react-uploady | Uppy | Dropup |
|--------|---------------|---------------|------|--------|
| السحب والإفلات | ✓ | ✓ | ✓ | ✓ |
| الرفع | ✗ | ✓ | ✓ | ✓ |
| التقدم | ✗ | ✓ | ✓ | ✓ |
| المجزأ | ✗ | ✓ | ✓ | ✓ |
| tus | ✗ | ✓ | ✓ | ✓ |
| السحابة (S3) | ✗ | ✓ | ✓ | ✓ |
| React Native | ✗ | ✗ | ✗ | ✓ |
| حجم الحزمة | ~10KB | ~30KB | ~100KB+ | &lt;10KB |
| TypeScript | ✓ | ✓ | ✓ | ✓ |
| بدون واجهة | ✓ | جزئي | ✗ | ✓ |
