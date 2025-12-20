---
sidebar_position: 4
title: Руководство по миграции
description: Миграция с других библиотек загрузки
---

# Руководство по миграции

Как мигрировать на Dropup с других популярных библиотек загрузки.

## С react-dropzone

react-dropzone - популярная библиотека для drag-and-drop. Dropup предоставляет аналогичный функционал со встроенной поддержкой загрузки.

### Раньше (react-dropzone)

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
      {isDragActive ? <p>Drop here</p> : <p>Drag files here</p>}
    </div>
  );
}
```

### Теперь (Dropup)

```tsx
import { useDropup } from '@samithahansaka/dropup';

function NewUploader() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
    upload: { url: '/api/upload' },  // Built-in upload!
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      {state.isDragging ? <p>Drop here</p> : <p>Drag files here</p>}

      {files.map(file => (
        <div key={file.id}>
          {file.preview && <img src={file.preview} />}
          <span>{file.progress}%</span>
        </div>
      ))}

      <button onClick={() => actions.upload()}>Upload</button>
    </div>
  );
}
```

### Ключевые различия

| react-dropzone | Dropup |
|----------------|--------|
| `getRootProps()` | `getDropProps()` |
| `isDragActive` | `state.isDragging` |
| `accept: { 'image/*': [] }` | `accept: 'image/*'` |
| Нет поддержки загрузки | Встроенная загрузка с прогрессом |
| Ручная очистка превью | Автоматическая очистка |

## С react-uploady

react-uploady - многофункциональная библиотека загрузки с множеством компонентов.

### Раньше (react-uploady)

```tsx
import Uploady, { useItemProgressListener, useUploady } from '@rpldy/uploady';
import UploadDropZone from '@rpldy/upload-drop-zone';

function OldApp() {
  return (
    <Uploady destination={{ url: '/api/upload' }}>
      <UploadDropZone onDragOverClassName="drag-over">
        <div>Drop files here</div>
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

  return <button onClick={processPending}>Upload</button>;
}
```

### Теперь (Dropup)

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
      <div>Drop files here</div>

      {files.map(file => (
        <div key={file.id}>
          {file.name}: {file.progress}%
        </div>
      ))}

      <button onClick={() => actions.upload()}>Upload</button>
    </div>
  );
}
```

### Ключевые различия

| react-uploady | Dropup |
|---------------|--------|
| Provider + Components | Единый хук |
| `useItemProgressListener` | Обратный вызов `onUploadProgress` |
| `processPending()` | `actions.upload()` |
| Несколько пакетов | Всё в одном |

## С react-dropzone-uploader

react-dropzone-uploader объединяет dropzone с функциональностью загрузки.

### Раньше (react-dropzone-uploader)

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

### Теперь (Dropup)

```tsx
import { useDropup } from '@samithahansaka/dropup';

function NewUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
    upload: { url: '/api/upload' },
    autoUpload: true,

    onUploadStart: (file) => console.log('uploading', file),
    onUploadComplete: (file) => console.log('done', file),
    onUploadError: (file, err) => console.log('error', file, err),
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      {/* Your custom UI */}
    </div>
  );
}
```

### Ключевые различия

| react-dropzone-uploader | Dropup |
|------------------------|--------|
| Компонент со встроенным UI | Headless (свой UI) |
| `getUploadParams` | Опция `upload` |
| `onChangeStatus` | Специфичные обратные вызовы |
| Требуется импорт CSS | Без стилей |

## С Uppy

Uppy - полнофункциональный набор инструментов для загрузки.

### Раньше (Uppy)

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
  console.log('Success:', file, response);
});

function OldUploader() {
  return <div id="uppy" />;
}
```

### Теперь (Dropup)

```tsx
import { useDropup } from '@samithahansaka/dropup';

function NewUploader() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },
    onUploadComplete: (file, response) => {
      console.log('Success:', file, response);
    },
  });

  return (
    <div>
      <div {...getDropProps()}>
        <input {...getInputProps()} />
        Drop files here
      </div>

      {files.map(file => (
        <div key={file.id}>
          {file.preview && <img src={file.preview} />}
          <span>{file.name}</span>
          <span>{file.progress}%</span>
        </div>
      ))}

      <button onClick={() => actions.upload()}>Upload</button>
    </div>
  );
}
```

### Ключевые различия

| Uppy | Dropup |
|------|--------|
| Полный UI включен | Headless |
| Система плагинов | Всё в одном |
| Больший размер бандла | < 10KB |
| Императивное API | React-хуки |

## Общие шаги миграции

### 1. Установка Dropup

```bash
npm uninstall react-dropzone react-uploady @rpldy/uploady  # Remove old
npm install @samithahansaka/dropup
```

### 2. Обновление импортов

```tsx
// Раньше
import { useDropzone } from 'react-dropzone';

// Теперь
import { useDropup } from '@samithahansaka/dropup';
```

### 3. Обновление использования хука

```tsx
// Раньше
const { getRootProps, getInputProps, isDragActive } = useDropzone({...});

// Теперь
const { getDropProps, getInputProps, state } = useDropup({...});
// Используйте state.isDragging вместо isDragActive
```

### 4. Добавление конфигурации загрузки

```tsx
// Dropup включает функциональность загрузки
useDropup({
  upload: { url: '/api/upload' },
});
```

### 5. Обновление обработчиков событий

```tsx
// Раньше (react-dropzone)
onDrop: (files) => {...}

// Теперь (Dropup)
onFilesAdded: (files) => {...}
onUploadComplete: (file) => {...}
```

### 6. Обновление шаблона

```tsx
// Раньше
<div {...getRootProps()}>
  <input {...getInputProps()} />
</div>

// Теперь
<div {...getDropProps()}>
  <input {...getInputProps()} />
</div>
```

## Сравнение функций

| Функция | react-dropzone | react-uploady | Uppy | Dropup |
|---------|---------------|---------------|------|--------|
| Drag & Drop | ✓ | ✓ | ✓ | ✓ |
| Загрузка | ✗ | ✓ | ✓ | ✓ |
| Прогресс | ✗ | ✓ | ✓ | ✓ |
| Chunked | ✗ | ✓ | ✓ | ✓ |
| tus | ✗ | ✓ | ✓ | ✓ |
| Cloud (S3) | ✗ | ✓ | ✓ | ✓ |
| React Native | ✗ | ✗ | ✗ | ✓ |
| Размер бандла | ~10KB | ~30KB | ~100KB+ | &lt;10KB |
| TypeScript | ✓ | ✓ | ✓ | ✓ |
| Headless | ✓ | Частично | ✗ | ✓ |
