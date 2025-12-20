---
sidebar_position: 1
title: அடிப்படை உதாரணம்
description: Dropup உடன் எளிய கோப்பு பதிவேற்றம்
---

# அடிப்படை உதாரணம்

Dropup ஐப் பயன்படுத்துவதற்கான எளிய வழி.

## குறைந்தபட்ச அமைப்பு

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
      <p>கோப்புகளை இங்கே இழுக்கவும் அல்லது தேர்ந்தெடுக்க கிளிக் செய்யவும்</p>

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

## பதிவேற்ற செயல்பாட்டுடன்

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
        <p>கோப்புகளை இங்கே விடுங்கள் அல்லது தேர்ந்தெடுக்க கிளிக் செய்யவும்</p>
      </div>

      {/* கோப்பு பட்டியல் */}
      {files.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>தேர்ந்தெடுக்கப்பட்ட கோப்புகள்:</h3>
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
              <button onClick={() => actions.remove(file.id)}>நீக்கு</button>
            </div>
          ))}
        </div>
      )}

      {/* பதிவேற்று பொத்தான் */}
      <div style={{ marginTop: 20 }}>
        <button
          onClick={() => actions.upload()}
          disabled={files.length === 0 || state.isUploading}
        >
          {state.isUploading ? `பதிவேறுகிறது... ${state.progress}%` : 'அனைத்தையும் பதிவேற்று'}
        </button>

        <button onClick={() => actions.reset()} style={{ marginLeft: 10 }}>
          அனைத்தையும் அழி
        </button>
      </div>
    </div>
  );
}
```

## ஒற்றை கோப்பு பதிவேற்றம்

```tsx
import { useDropup } from '@samithahansaka/dropup';

function SingleFileUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    multiple: false, // ஒரு கோப்பு மட்டும் அனுமதி
    maxFiles: 1,
  });

  const file = files[0];

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      {file ? (
        <p>தேர்ந்தெடுக்கப்பட்டது: {file.name}</p>
      ) : (
        <p>இங்கே ஒரு கோப்பை விடுங்கள்</p>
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

## கோப்பு வகை கட்டுப்பாட்டுடன்

```tsx
import { useDropup } from '@samithahansaka/dropup';

function ImageOnlyUploader() {
  const { files, state, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    onValidationError: (errors) => {
      errors.forEach(({ file }) => {
        alert(`${file.name} சரியான படம் அல்ல`);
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
        <p style={{ color: 'red' }}>படங்கள் மட்டுமே ஏற்கப்படும்!</p>
      ) : (
        <p>படங்களை இங்கே விடுங்கள்</p>
      )}
    </div>
  );
}
```

## கால்பேக்குகளுடன்

```tsx
import { useDropup } from '@samithahansaka/dropup';

function UploaderWithCallbacks() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },

    onFilesAdded: (newFiles) => {
      console.log('சேர்க்கப்பட்ட கோப்புகள்:', newFiles.map(f => f.name));
    },

    onUploadStart: (file) => {
      console.log('தொடங்குகிறது:', file.name);
    },

    onUploadProgress: (file, progress) => {
      console.log(`${file.name}: ${progress}%`);
    },

    onUploadComplete: (file, response) => {
      console.log('முடிந்தது:', file.name, file.uploadedUrl);
    },

    onUploadError: (file, error) => {
      console.error('தோல்வி:', file.name, error.message);
    },

    onAllComplete: (allFiles) => {
      const successful = allFiles.filter(f => f.status === 'complete');
      console.log(`முடிந்தது! ${successful.length}/${allFiles.length} வெற்றி`);
    },
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>கோப்புகளை இங்கே விடுங்கள்</p>
      </div>

      <button onClick={() => actions.upload()}>
        பதிவேற்று ({files.length} கோப்புகள்)
      </button>
    </div>
  );
}
```

## தனி பொத்தான் தூண்டுதல்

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
      {/* விடுவதை ஏற்கும் மறைக்கப்பட்ட விடு மண்டலம் */}
      <div
        {...getDropProps()}
        style={{
          border: '2px dashed #ccc',
          padding: 20,
          marginBottom: 10,
        }}
      >
        <input {...getInputProps()} />
        <p>கோப்புகளை இங்கே விடுங்கள்</p>
      </div>

      {/* கோப்பு உரையாடலைத் திறக்க தனி பொத்தான் */}
      <button onClick={openFileDialog}>
        கோப்புகளை உலாவு
      </button>

      {files.length > 0 && (
        <p>{files.length} கோப்பு(கள்) தேர்ந்தெடுக்கப்பட்டது</p>
      )}
    </div>
  );
}
```

## தானியங்கி பதிவேற்றம்

```tsx
import { useDropup } from '@samithahansaka/dropup';

function AutoUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },
    autoUpload: true, // சேர்க்கப்படும்போது கோப்புகள் தானாக பதிவேறும்
    onUploadComplete: (file) => {
      console.log('பதிவேற்றப்பட்டது:', file.uploadedUrl);
    },
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>கோப்புகளை இங்கே விடுங்கள் - அவை தானாக பதிவேறும்!</p>

      {files.map(file => (
        <div key={file.id}>
          {file.name}:
          {file.status === 'uploading' && ` ${file.progress}%`}
          {file.status === 'complete' && ' முடிந்தது!'}
          {file.status === 'error' && ` பிழை: ${file.error?.message}`}
        </div>
      ))}
    </div>
  );
}
```

## அடுத்த படிகள்

- [முன்னோட்டத்துடன்](/docs/examples/with-preview) - பட முன்னோட்டங்களைக் காட்டு
- [இழுத்து விடு மண்டலம்](/docs/examples/drag-drop-zone) - தனிப்பயன் பாணி விடு மண்டலங்கள்
- [துண்டு பதிவேற்றம்](/docs/examples/chunked-upload) - பெரிய கோப்புகளை துண்டுகளாக பதிவேற்றவும்
