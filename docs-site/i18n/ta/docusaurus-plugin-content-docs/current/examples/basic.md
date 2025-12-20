---
sidebar_position: 1
title: Basic Example
description: Simple file upload with Dropup
---

# Basic Example

The simplest way to use Dropup.

## Minimal Setup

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
      <p>Drag files here or click to select</p>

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

## With Upload Functionality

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
        <p>Drop files here or click to select</p>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>Selected Files:</h3>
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
              <button onClick={() => actions.remove(file.id)}>Remove</button>
            </div>
          ))}
        </div>
      )}

      {/* Upload Button */}
      <div style={{ marginTop: 20 }}>
        <button
          onClick={() => actions.upload()}
          disabled={files.length === 0 || state.isUploading}
        >
          {state.isUploading ? `Uploading... ${state.progress}%` : 'Upload All'}
        </button>

        <button onClick={() => actions.reset()} style={{ marginLeft: 10 }}>
          Clear All
        </button>
      </div>
    </div>
  );
}
```

## Single File Upload

```tsx
import { useDropup } from '@samithahansaka/dropup';

function SingleFileUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    multiple: false, // Only allow one file
    maxFiles: 1,
  });

  const file = files[0];

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      {file ? (
        <p>Selected: {file.name}</p>
      ) : (
        <p>Drop a file here</p>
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

## With File Type Restriction

```tsx
import { useDropup } from '@samithahansaka/dropup';

function ImageOnlyUploader() {
  const { files, state, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    onValidationError: (errors) => {
      errors.forEach(({ file }) => {
        alert(`${file.name} is not a valid image`);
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
        <p style={{ color: 'red' }}>Only images are accepted!</p>
      ) : (
        <p>Drop images here</p>
      )}
    </div>
  );
}
```

## With Callbacks

```tsx
import { useDropup } from '@samithahansaka/dropup';

function UploaderWithCallbacks() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },

    onFilesAdded: (newFiles) => {
      console.log('Files added:', newFiles.map(f => f.name));
    },

    onUploadStart: (file) => {
      console.log('Starting:', file.name);
    },

    onUploadProgress: (file, progress) => {
      console.log(`${file.name}: ${progress}%`);
    },

    onUploadComplete: (file, response) => {
      console.log('Complete:', file.name, file.uploadedUrl);
    },

    onUploadError: (file, error) => {
      console.error('Failed:', file.name, error.message);
    },

    onAllComplete: (allFiles) => {
      const successful = allFiles.filter(f => f.status === 'complete');
      console.log(`Done! ${successful.length}/${allFiles.length} succeeded`);
    },
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>Drop files here</p>
      </div>

      <button onClick={() => actions.upload()}>
        Upload ({files.length} files)
      </button>
    </div>
  );
}
```

## Separate Button Trigger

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
      {/* Hidden drop zone that still accepts drops */}
      <div
        {...getDropProps()}
        style={{
          border: '2px dashed #ccc',
          padding: 20,
          marginBottom: 10,
        }}
      >
        <input {...getInputProps()} />
        <p>Drop files here</p>
      </div>

      {/* Separate button to open file dialog */}
      <button onClick={openFileDialog}>
        Browse Files
      </button>

      {files.length > 0 && (
        <p>{files.length} file(s) selected</p>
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
    autoUpload: true, // Files upload automatically when added
    onUploadComplete: (file) => {
      console.log('Uploaded:', file.uploadedUrl);
    },
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Drop files here - they upload automatically!</p>

      {files.map(file => (
        <div key={file.id}>
          {file.name}:
          {file.status === 'uploading' && ` ${file.progress}%`}
          {file.status === 'complete' && ' Done!'}
          {file.status === 'error' && ` Error: ${file.error?.message}`}
        </div>
      ))}
    </div>
  );
}
```

## Next Steps

- [With Preview](/docs/examples/with-preview) - Show image previews
- [Drag & Drop Zone](/docs/examples/drag-drop-zone) - Custom styled drop zones
- [Chunked Upload](/docs/examples/chunked-upload) - Upload large files in chunks
