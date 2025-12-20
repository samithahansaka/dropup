---
sidebar_position: 1
title: Хук useDropup
description: Полная справка по API для хука useDropup
---

# Хук useDropup

Основной хук для загрузки файлов с поддержкой drag-and-drop.

## Импорт

```tsx
import { useDropup } from '@samithahansaka/dropup';
```

## Базовое использование

```tsx
const {
  files,
  state,
  actions,
  getDropProps,
  getInputProps,
  openFileDialog,
} = useDropup(options);
```

## Параметры

### `options` (необязательно)

См. [Опции](/docs/api/options) для полной информации.

```tsx
interface UseDropupOptions {
  // Валидация
  accept?: string | string[];
  maxSize?: number;
  minSize?: number;
  maxFiles?: number;
  maxWidth?: number;
  maxHeight?: number;
  minWidth?: number;
  minHeight?: number;
  customRules?: ValidationRule[];

  // Поведение
  multiple?: boolean;
  disabled?: boolean;
  autoUpload?: boolean;
  generatePreviews?: boolean;

  // Конфигурация загрузки
  upload?: UploadConfig | CustomUploader;

  // Колбэки
  onFilesAdded?: (files: DropupFile[]) => void;
  onFileRemoved?: (file: DropupFile) => void;
  onValidationError?: (errors: ValidationError[]) => void;
  onUploadStart?: (file: DropupFile) => void;
  onUploadProgress?: (file: DropupFile, progress: number) => void;
  onUploadComplete?: (file: DropupFile, response: unknown) => void;
  onUploadError?: (file: DropupFile, error: DropupError) => void;
  onAllComplete?: (files: DropupFile[]) => void;
}
```

## Возвращаемое значение

См. [Возвращаемые значения](/docs/api/return-values) для полной информации.

```tsx
interface UseDropupReturn {
  // Состояние
  files: DropupFile[];
  state: DropupState;

  // Действия
  actions: DropupActions;

  // Геттеры свойств
  getDropProps: <E extends HTMLElement>(props?: HTMLAttributes<E>) => DropZoneProps<E>;
  getInputProps: (props?: InputHTMLAttributes) => InputProps;

  // Утилиты
  openFileDialog: () => void;
}
```

## Краткий справочник

### Массив Files

```tsx
const { files } = useDropup();

// Каждый файл содержит:
files[0].id          // Уникальный ID
files[0].file        // Исходный объект File
files[0].name        // Имя файла
files[0].size        // Размер в байтах
files[0].type        // MIME тип
files[0].preview     // URL превью (изображения)
files[0].status      // 'idle' | 'uploading' | 'complete' | 'error'
files[0].progress    // 0-100
files[0].uploadedUrl // URL после загрузки
files[0].error       // Ошибка при неудаче
```

### Объект State

```tsx
const { state } = useDropup();

state.isDragging     // Файлы перетаскиваются
state.isDragAccept   // Перетаскиваемые файлы валидны
state.isDragReject   // Перетаскиваемые файлы невалидны
state.isUploading    // Идет загрузка файла
state.progress       // Общий прогресс 0-100
state.status         // 'idle' | 'uploading' | 'complete' | 'error'
```

### Объект Actions

```tsx
const { actions } = useDropup();

actions.upload(fileIds?)     // Начать загрузку
actions.cancel(fileId?)      // Отменить загрузку
actions.remove(fileId)       // Удалить файл
actions.reset()              // Очистить все
actions.retry(fileIds?)      // Повторить неудавшиеся
actions.addFiles(files)      // Добавить файлы программно
actions.updateFileMeta(id, meta)  // Обновить метаданные
```

### Геттеры свойств

```tsx
const { getDropProps, getInputProps } = useDropup();

// Применить к вашей зоне сброса
<div {...getDropProps()}>
  <input {...getInputProps()} />
  Перетащите сюда
</div>

// С пользовательскими свойствами
<div {...getDropProps({ className: 'my-dropzone', onClick: handleClick })}>
  ...
</div>
```

## Примеры

### Минимальный пример

```tsx
function Uploader() {
  const { files, getDropProps, getInputProps } = useDropup();

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>Перетащите файлы сюда</p>
      <ul>
        {files.map(f => <li key={f.id}>{f.name}</li>)}
      </ul>
    </div>
  );
}
```

### С загрузкой

```tsx
function Uploader() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: {
      url: '/api/upload',
      method: 'POST',
      headers: { 'Authorization': 'Bearer token' },
    },
  });

  return (
    <div>
      <div {...getDropProps()}>
        <input {...getInputProps()} />
        <p>Перетащите файлы сюда</p>
      </div>

      {files.map(f => (
        <div key={f.id}>
          {f.name} - {f.status}
          {f.status === 'uploading' && ` ${f.progress}%`}
        </div>
      ))}

      <button onClick={() => actions.upload()}>Загрузить все</button>
    </div>
  );
}
```

### Со всеми опциями

```tsx
function FullFeaturedUploader() {
  const {
    files,
    state,
    actions,
    getDropProps,
    getInputProps,
  } = useDropup({
    // Валидация
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
    maxFiles: 5,

    // Поведение
    multiple: true,
    autoUpload: true,
    generatePreviews: true,

    // Загрузка
    upload: {
      url: '/api/upload',
      method: 'POST',
    },

    // Колбэки
    onFilesAdded: (files) => console.log('Добавлено:', files),
    onUploadComplete: (file) => console.log('Готово:', file.uploadedUrl),
    onUploadError: (file, err) => console.error('Ошибка:', err),
    onAllComplete: () => console.log('Все загрузки завершены!'),
  });

  return (
    <div>
      <div
        {...getDropProps()}
        style={{
          border: `2px dashed ${state.isDragAccept ? 'green' : state.isDragReject ? 'red' : 'gray'}`,
          padding: 40,
        }}
      >
        <input {...getInputProps()} />
        <p>Перетащите изображения сюда (макс 5, по 10МБ каждое)</p>
      </div>

      {files.map(file => (
        <div key={file.id}>
          {file.preview && <img src={file.preview} width={50} />}
          <span>{file.name}</span>
          <span>{file.status}</span>
          {file.status === 'uploading' && <span>{file.progress}%</span>}
          <button onClick={() => actions.remove(file.id)}>×</button>
        </div>
      ))}

      {state.isUploading && <p>Загрузка... {state.progress}%</p>}
    </div>
  );
}
```
