---
sidebar_position: 1
title: Hook useDropup
description: Referensi API lengkap untuk hook useDropup
---

# Hook useDropup

Hook utama untuk upload file dengan dukungan seret-dan-lepas.

## Import

```tsx
import { useDropup } from '@samithahansaka/dropup';
```

## Penggunaan Dasar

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

## Parameter

### `options` (opsional)

Lihat [Opsi](/docs/api/options) untuk detail lengkap.

```tsx
interface UseDropupOptions {
  // Validasi
  accept?: string | string[];
  maxSize?: number;
  minSize?: number;
  maxFiles?: number;
  maxWidth?: number;
  maxHeight?: number;
  minWidth?: number;
  minHeight?: number;
  customRules?: ValidationRule[];

  // Perilaku
  multiple?: boolean;
  disabled?: boolean;
  autoUpload?: boolean;
  generatePreviews?: boolean;

  // Konfigurasi upload
  upload?: UploadConfig | CustomUploader;

  // Callback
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

## Nilai Return

Lihat [Nilai Return](/docs/api/return-values) untuk detail lengkap.

```tsx
interface UseDropupReturn {
  // State
  files: DropupFile[];
  state: DropupState;

  // Actions
  actions: DropupActions;

  // Prop getters
  getDropProps: <E extends HTMLElement>(props?: HTMLAttributes<E>) => DropZoneProps<E>;
  getInputProps: (props?: InputHTMLAttributes) => InputProps;

  // Utilitas
  openFileDialog: () => void;
}
```

## Referensi Cepat

### Array Files

```tsx
const { files } = useDropup();

// Setiap file memiliki:
files[0].id          // ID unik
files[0].file        // Objek File asli
files[0].name        // Nama file
files[0].size        // Ukuran dalam bytes
files[0].type        // Tipe MIME
files[0].preview     // URL preview (gambar)
files[0].status      // 'idle' | 'uploading' | 'complete' | 'error'
files[0].progress    // 0-100
files[0].uploadedUrl // URL setelah upload
files[0].error       // Error jika gagal
```

### Objek State

```tsx
const { state } = useDropup();

state.isDragging     // File sedang diseret
state.isDragAccept   // File yang diseret valid
state.isDragReject   // File yang diseret tidak valid
state.isUploading    // Ada file yang sedang diupload
state.progress       // Progres keseluruhan 0-100
state.status         // 'idle' | 'uploading' | 'complete' | 'error'
```

### Objek Actions

```tsx
const { actions } = useDropup();

actions.upload(fileIds?)     // Mulai upload
actions.cancel(fileId?)      // Batalkan upload
actions.remove(fileId)       // Hapus file
actions.reset()              // Bersihkan semua
actions.retry(fileIds?)      // Coba ulang yang gagal
actions.addFiles(files)      // Tambahkan file secara programatik
actions.updateFileMeta(id, meta)  // Perbarui metadata
```

### Prop Getters

```tsx
const { getDropProps, getInputProps } = useDropup();

// Terapkan ke zona drop Anda
<div {...getDropProps()}>
  <input {...getInputProps()} />
  Lepas di sini
</div>

// Dengan props kustom
<div {...getDropProps({ className: 'my-dropzone', onClick: handleClick })}>
  ...
</div>
```

## Contoh

### Contoh Minimal

```tsx
function Uploader() {
  const { files, getDropProps, getInputProps } = useDropup();

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>Lepas file di sini</p>
      <ul>
        {files.map(f => <li key={f.id}>{f.name}</li>)}
      </ul>
    </div>
  );
}
```

### Dengan Upload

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
        <p>Lepas file di sini</p>
      </div>

      {files.map(f => (
        <div key={f.id}>
          {f.name} - {f.status}
          {f.status === 'uploading' && ` ${f.progress}%`}
        </div>
      ))}

      <button onClick={() => actions.upload()}>Upload Semua</button>
    </div>
  );
}
```

### Dengan Semua Opsi

```tsx
function FullFeaturedUploader() {
  const {
    files,
    state,
    actions,
    getDropProps,
    getInputProps,
  } = useDropup({
    // Validasi
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
    maxFiles: 5,

    // Perilaku
    multiple: true,
    autoUpload: true,
    generatePreviews: true,

    // Upload
    upload: {
      url: '/api/upload',
      method: 'POST',
    },

    // Callback
    onFilesAdded: (files) => console.log('Ditambahkan:', files),
    onUploadComplete: (file) => console.log('Selesai:', file.uploadedUrl),
    onUploadError: (file, err) => console.error('Error:', err),
    onAllComplete: () => console.log('Semua upload selesai!'),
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
        <p>Lepas gambar di sini (maks 5, 10MB per file)</p>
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

      {state.isUploading && <p>Mengupload... {state.progress}%</p>}
    </div>
  );
}
```
