---
sidebar_position: 1
title: Contoh Dasar
description: Upload file sederhana dengan Dropup
---

# Contoh Dasar

Cara paling sederhana untuk menggunakan Dropup.

## Setup Minimal

```tsx
import { useDropup } from '@samithahansaka/dropup';

function BasicUploader() {
  const { files, getDropProps, getInputProps } = useDropup();

  return (
    <div
      {...getDropProps()}
      style={{
        border: '2px dashed #ccc',
        borderRadius: 8,
        padding: 40,
        textAlign: 'center',
        cursor: 'pointer',
      }}
    >
      <input {...getInputProps()} />
      <p>Seret file ke sini atau klik untuk memilih</p>

      {files.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, marginTop: 20 }}>
          {files.map(file => (
            <li key={file.id}>
              {file.name} ({(file.size / 1024).toFixed(1)} KB)
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

## Dengan Fungsionalitas Upload

```tsx
import { useDropup } from '@samithahansaka/dropup';

function BasicUploadWithSubmit() {
  const {
    files,
    actions,
    state,
    getDropProps,
    getInputProps,
  } = useDropup({
    upload: {
      url: '/api/upload',
      method: 'POST',
    },
  });

  return (
    <div>
      <div
        {...getDropProps()}
        style={{
          border: '2px dashed #ccc',
          borderRadius: 8,
          padding: 40,
          textAlign: 'center',
        }}
      >
        <input {...getInputProps()} />
        <p>Lepas file di sini atau klik untuk memilih</p>
      </div>

      {/* Daftar File */}
      {files.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>File yang Dipilih:</h3>
          {files.map(file => (
            <div
              key={file.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: 10,
                borderBottom: '1px solid #eee',
              }}
            >
              <span>{file.name}</span>
              <span>{file.status}</span>
              <button onClick={() => actions.remove(file.id)}>Hapus</button>
            </div>
          ))}
        </div>
      )}

      {/* Tombol Upload */}
      <div style={{ marginTop: 20 }}>
        <button
          onClick={() => actions.upload()}
          disabled={files.length === 0 || state.isUploading}
        >
          {state.isUploading ? `Mengupload... ${state.progress}%` : 'Upload Semua'}
        </button>

        <button onClick={() => actions.reset()} style={{ marginLeft: 10 }}>
          Bersihkan Semua
        </button>
      </div>
    </div>
  );
}
```

## Upload File Tunggal

```tsx
import { useDropup } from '@samithahansaka/dropup';

function SingleFileUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    multiple: false, // Hanya izinkan satu file
    maxFiles: 1,
  });

  const file = files[0];

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      {file ? (
        <p>Dipilih: {file.name}</p>
      ) : (
        <p>Lepas file di sini</p>
      )}
    </div>
  );
}

const styles = {
  dropzone: {
    border: '2px dashed #ccc',
    borderRadius: 8,
    padding: 40,
    textAlign: 'center' as const,
  },
};
```

## Dengan Pembatasan Tipe File

```tsx
import { useDropup } from '@samithahansaka/dropup';

function ImageOnlyUploader() {
  const { files, state, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    onValidationError: (errors) => {
      errors.forEach(({ file }) => {
        alert(`${file.name} bukan gambar yang valid`);
      });
    },
  });

  return (
    <div
      {...getDropProps()}
      style={{
        ...styles.dropzone,
        borderColor: state.isDragReject ? 'red' : '#ccc',
        backgroundColor: state.isDragReject ? '#fff0f0' : 'white',
      }}
    >
      <input {...getInputProps()} />
      {state.isDragReject ? (
        <p style={{ color: 'red' }}>Hanya gambar yang diterima!</p>
      ) : (
        <p>Lepas gambar di sini</p>
      )}
    </div>
  );
}
```

## Dengan Callback

```tsx
import { useDropup } from '@samithahansaka/dropup';

function UploaderWithCallbacks() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },

    onFilesAdded: (newFiles) => {
      console.log('File ditambahkan:', newFiles.map(f => f.name));
    },

    onUploadStart: (file) => {
      console.log('Memulai:', file.name);
    },

    onUploadProgress: (file, progress) => {
      console.log(`${file.name}: ${progress}%`);
    },

    onUploadComplete: (file, response) => {
      console.log('Selesai:', file.name, file.uploadedUrl);
    },

    onUploadError: (file, error) => {
      console.error('Gagal:', file.name, error.message);
    },

    onAllComplete: (allFiles) => {
      const successful = allFiles.filter(f => f.status === 'complete');
      console.log(`Selesai! ${successful.length}/${allFiles.length} berhasil`);
    },
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>Lepas file di sini</p>
      </div>

      <button onClick={() => actions.upload()}>
        Upload ({files.length} file)
      </button>
    </div>
  );
}
```

## Trigger Tombol Terpisah

```tsx
import { useDropup } from '@samithahansaka/dropup';

function SeparateButtonUploader() {
  const {
    files,
    openFileDialog,
    getDropProps,
    getInputProps,
  } = useDropup();

  return (
    <div>
      {/* Zona drop tersembunyi yang tetap menerima drop */}
      <div
        {...getDropProps()}
        style={{
          border: '2px dashed #ccc',
          padding: 20,
          marginBottom: 10,
        }}
      >
        <input {...getInputProps()} />
        <p>Lepas file di sini</p>
      </div>

      {/* Tombol terpisah untuk membuka dialog file */}
      <button onClick={openFileDialog}>
        Jelajahi File
      </button>

      {files.length > 0 && (
        <p>{files.length} file dipilih</p>
      )}
    </div>
  );
}
```

## Auto Upload

```tsx
import { useDropup } from '@samithahansaka/dropup';

function AutoUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },
    autoUpload: true, // File otomatis diupload saat ditambahkan
    onUploadComplete: (file) => {
      console.log('Terupload:', file.uploadedUrl);
    },
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Lepas file di sini - langsung diupload otomatis!</p>

      {files.map(file => (
        <div key={file.id}>
          {file.name}:
          {file.status === 'uploading' && ` ${file.progress}%`}
          {file.status === 'complete' && ' Selesai!'}
          {file.status === 'error' && ` Error: ${file.error?.message}`}
        </div>
      ))}
    </div>
  );
}
```

## Langkah Selanjutnya

- [Dengan Preview](/docs/examples/with-preview) - Tampilkan preview gambar
- [Zona Seret & Lepas](/docs/examples/drag-drop-zone) - Zona drop dengan styling kustom
- [Upload Chunked](/docs/examples/chunked-upload) - Upload file besar dalam chunk
