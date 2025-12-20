---
sidebar_position: 1
title: बुनियादी उदाहरण
description: Dropup के साथ सरल फ़ाइल अपलोड
---

# बुनियादी उदाहरण

Dropup का उपयोग करने का सबसे सरल तरीका।

## न्यूनतम सेटअप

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
      <p>यहाँ फ़ाइलें खींचें या चुनने के लिए क्लिक करें</p>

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

## अपलोड कार्यक्षमता के साथ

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
        <p>यहाँ फ़ाइलें छोड़ें या चुनने के लिए क्लिक करें</p>
      </div>

      {/* फ़ाइल सूची */}
      {files.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>चयनित फ़ाइलें:</h3>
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
              <button onClick={() => actions.remove(file.id)}>हटाएं</button>
            </div>
          ))}
        </div>
      )}

      {/* अपलोड बटन */}
      <div style={{ marginTop: 20 }}>
        <button
          onClick={() => actions.upload()}
          disabled={files.length === 0 || state.isUploading}
        >
          {state.isUploading ? `अपलोड हो रहा है... ${state.progress}%` : 'सभी अपलोड करें'}
        </button>

        <button onClick={() => actions.reset()} style={{ marginLeft: 10 }}>
          सभी साफ़ करें
        </button>
      </div>
    </div>
  );
}
```

## एकल फ़ाइल अपलोड

```tsx
import { useDropup } from '@samithahansaka/dropup';

function SingleFileUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    multiple: false, // केवल एक फ़ाइल की अनुमति दें
    maxFiles: 1,
  });

  const file = files[0];

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      {file ? (
        <p>चयनित: {file.name}</p>
      ) : (
        <p>यहाँ एक फ़ाइल छोड़ें</p>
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

## फ़ाइल प्रकार प्रतिबंध के साथ

```tsx
import { useDropup } from '@samithahansaka/dropup';

function ImageOnlyUploader() {
  const { files, state, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    onValidationError: (errors) => {
      errors.forEach(({ file }) => {
        alert(`${file.name} एक मान्य छवि नहीं है`);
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
        <p style={{ color: 'red' }}>केवल छवियाँ स्वीकार की जाती हैं!</p>
      ) : (
        <p>यहाँ छवियाँ छोड़ें</p>
      )}
    </div>
  );
}
```

## कॉलबैक के साथ

```tsx
import { useDropup } from '@samithahansaka/dropup';

function UploaderWithCallbacks() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },

    onFilesAdded: (newFiles) => {
      console.log('फ़ाइलें जोड़ी गईं:', newFiles.map(f => f.name));
    },

    onUploadStart: (file) => {
      console.log('शुरू हो रहा है:', file.name);
    },

    onUploadProgress: (file, progress) => {
      console.log(`${file.name}: ${progress}%`);
    },

    onUploadComplete: (file, response) => {
      console.log('पूर्ण:', file.name, file.uploadedUrl);
    },

    onUploadError: (file, error) => {
      console.error('विफल:', file.name, error.message);
    },

    onAllComplete: (allFiles) => {
      const successful = allFiles.filter(f => f.status === 'complete');
      console.log(`पूर्ण! ${successful.length}/${allFiles.length} सफल रहे`);
    },
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>यहाँ फ़ाइलें छोड़ें</p>
      </div>

      <button onClick={() => actions.upload()}>
        अपलोड करें ({files.length} फ़ाइलें)
      </button>
    </div>
  );
}
```

## अलग बटन ट्रिगर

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
      {/* छिपा हुआ ड्रॉप ज़ोन जो अभी भी ड्रॉप स्वीकार करता है */}
      <div
        {...getDropProps()}
        style={{
          border: '2px dashed #ccc',
          padding: 20,
          marginBottom: 10,
        }}
      >
        <input {...getInputProps()} />
        <p>यहाँ फ़ाइलें छोड़ें</p>
      </div>

      {/* फ़ाइल डायलॉग खोलने के लिए अलग बटन */}
      <button onClick={openFileDialog}>
        फ़ाइलें ब्राउज़ करें
      </button>

      {files.length > 0 && (
        <p>{files.length} फ़ाइल(एं) चयनित</p>
      )}
    </div>
  );
}
```

## स्वचालित अपलोड

```tsx
import { useDropup } from '@samithahansaka/dropup';

function AutoUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },
    autoUpload: true, // जोड़ने पर फ़ाइलें स्वचालित रूप से अपलोड होती हैं
    onUploadComplete: (file) => {
      console.log('अपलोड की गई:', file.uploadedUrl);
    },
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>यहाँ फ़ाइलें छोड़ें - वे स्वचालित रूप से अपलोड होती हैं!</p>

      {files.map(file => (
        <div key={file.id}>
          {file.name}:
          {file.status === 'uploading' && ` ${file.progress}%`}
          {file.status === 'complete' && ' पूर्ण!'}
          {file.status === 'error' && ` त्रुटि: ${file.error?.message}`}
        </div>
      ))}
    </div>
  );
}
```

## अगले चरण

- [पूर्वावलोकन के साथ](/docs/examples/with-preview) - छवि पूर्वावलोकन दिखाएं
- [ड्रैग और ड्रॉप ज़ोन](/docs/examples/drag-drop-zone) - कस्टम स्टाइल वाले ड्रॉप ज़ोन
- [खंडित अपलोड](/docs/examples/chunked-upload) - बड़ी फ़ाइलों को खंडों में अपलोड करें
