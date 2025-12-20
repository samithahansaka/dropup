---
sidebar_position: 4
title: Guide de migration
description: Migration depuis d'autres bibliothèques de téléchargement
---

# Guide de migration

Comment migrer vers Dropup depuis d'autres bibliothèques de téléchargement populaires.

## Depuis react-dropzone

react-dropzone est une bibliothèque populaire de glisser-déposer. Dropup fournit des fonctionnalités similaires avec un support de téléchargement intégré.

### Avant (react-dropzone)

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
      {isDragActive ? <p>Déposez ici</p> : <p>Glissez des fichiers ici</p>}
    </div>
  );
}
```

### Après (Dropup)

```tsx
import { useDropup } from '@samithahansaka/dropup';

function NewUploader() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
    upload: { url: '/api/upload' },  // Téléchargement intégré !
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      {state.isDragging ? <p>Déposez ici</p> : <p>Glissez des fichiers ici</p>}

      {files.map(file => (
        <div key={file.id}>
          {file.preview && <img src={file.preview} />}
          <span>{file.progress}%</span>
        </div>
      ))}

      <button onClick={() => actions.upload()}>Télécharger</button>
    </div>
  );
}
```

### Différences clés

| react-dropzone | Dropup |
|----------------|--------|
| `getRootProps()` | `getDropProps()` |
| `isDragActive` | `state.isDragging` |
| `accept: { 'image/*': [] }` | `accept: 'image/*'` |
| Pas de support de téléchargement | Téléchargement intégré avec progression |
| Nettoyage manuel des aperçus | Nettoyage automatique |

## Depuis react-uploady

react-uploady est une bibliothèque de téléchargement riche en fonctionnalités avec plusieurs composants.

### Avant (react-uploady)

```tsx
import Uploady, { useItemProgressListener, useUploady } from '@rpldy/uploady';
import UploadDropZone from '@rpldy/upload-drop-zone';

function OldApp() {
  return (
    <Uploady destination={{ url: '/api/upload' }}>
      <UploadDropZone onDragOverClassName="drag-over">
        <div>Déposez des fichiers ici</div>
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

  return <button onClick={processPending}>Télécharger</button>;
}
```

### Après (Dropup)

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
      <div>Déposez des fichiers ici</div>

      {files.map(file => (
        <div key={file.id}>
          {file.name}: {file.progress}%
        </div>
      ))}

      <button onClick={() => actions.upload()}>Télécharger</button>
    </div>
  );
}
```

### Différences clés

| react-uploady | Dropup |
|---------------|--------|
| Provider + Composants | Un seul hook |
| `useItemProgressListener` | Callback `onUploadProgress` |
| `processPending()` | `actions.upload()` |
| Plusieurs packages | Tout-en-un |

## Depuis react-dropzone-uploader

react-dropzone-uploader combine dropzone avec la fonctionnalité de téléchargement.

### Avant (react-dropzone-uploader)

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

### Après (Dropup)

```tsx
import { useDropup } from '@samithahansaka/dropup';

function NewUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
    upload: { url: '/api/upload' },
    autoUpload: true,

    onUploadStart: (file) => console.log('téléchargement', file),
    onUploadComplete: (file) => console.log('terminé', file),
    onUploadError: (file, err) => console.log('erreur', file, err),
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      {/* Votre UI personnalisée */}
    </div>
  );
}
```

### Différences clés

| react-dropzone-uploader | Dropup |
|------------------------|--------|
| Composant avec UI intégrée | Headless (créez votre propre UI) |
| `getUploadParams` | Option `upload` |
| `onChangeStatus` | Callbacks spécifiques |
| Import CSS requis | Pas de styles |

## Depuis Uppy

Uppy est une boîte à outils de téléchargement complète.

### Avant (Uppy)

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
  console.log('Succès :', file, response);
});

function OldUploader() {
  return <div id="uppy" />;
}
```

### Après (Dropup)

```tsx
import { useDropup } from '@samithahansaka/dropup';

function NewUploader() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },
    onUploadComplete: (file, response) => {
      console.log('Succès :', file, response);
    },
  });

  return (
    <div>
      <div {...getDropProps()}>
        <input {...getInputProps()} />
        Déposez des fichiers ici
      </div>

      {files.map(file => (
        <div key={file.id}>
          {file.preview && <img src={file.preview} />}
          <span>{file.name}</span>
          <span>{file.progress}%</span>
        </div>
      ))}

      <button onClick={() => actions.upload()}>Télécharger</button>
    </div>
  );
}
```

### Différences clés

| Uppy | Dropup |
|------|--------|
| UI complète incluse | Headless |
| Système de plugins | Tout-en-un |
| Bundle plus large | < 10KB |
| API impérative | Hooks React |

## Étapes de migration courantes

### 1. Installer Dropup

```bash
npm uninstall react-dropzone react-uploady @rpldy/uploady  # Supprimer l'ancien
npm install @samithahansaka/dropup
```

### 2. Mettre à jour les imports

```tsx
// Avant
import { useDropzone } from 'react-dropzone';

// Après
import { useDropup } from '@samithahansaka/dropup';
```

### 3. Mettre à jour l'utilisation du hook

```tsx
// Avant
const { getRootProps, getInputProps, isDragActive } = useDropzone({...});

// Après
const { getDropProps, getInputProps, state } = useDropup({...});
// Utilisez state.isDragging au lieu de isDragActive
```

### 4. Ajouter la configuration de téléchargement

```tsx
// Dropup inclut la fonctionnalité de téléchargement
useDropup({
  upload: { url: '/api/upload' },
});
```

### 5. Mettre à jour les gestionnaires d'événements

```tsx
// Avant (react-dropzone)
onDrop: (files) => {...}

// Après (Dropup)
onFilesAdded: (files) => {...}
onUploadComplete: (file) => {...}
```

### 6. Mettre à jour le template

```tsx
// Avant
<div {...getRootProps()}>
  <input {...getInputProps()} />
</div>

// Après
<div {...getDropProps()}>
  <input {...getInputProps()} />
</div>
```

## Comparaison des fonctionnalités

| Fonctionnalité | react-dropzone | react-uploady | Uppy | Dropup |
|----------------|---------------|---------------|------|--------|
| Glisser-déposer | ✓ | ✓ | ✓ | ✓ |
| Téléchargement | ✗ | ✓ | ✓ | ✓ |
| Progression | ✗ | ✓ | ✓ | ✓ |
| Fragmenté | ✗ | ✓ | ✓ | ✓ |
| tus | ✗ | ✓ | ✓ | ✓ |
| Cloud (S3) | ✗ | ✓ | ✓ | ✓ |
| React Native | ✗ | ✗ | ✗ | ✓ |
| Taille du bundle | ~10KB | ~30KB | ~100KB+ | &lt;10KB |
| TypeScript | ✓ | ✓ | ✓ | ✓ |
| Headless | ✓ | Partiel | ✗ | ✓ |
