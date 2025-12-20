---
sidebar_position: 1
title: Hook useDropup
description: Référence API complète pour le hook useDropup
---

# Hook useDropup

Le hook principal pour les téléversements de fichiers avec prise en charge du glisser-déposer.

## Import

```tsx
import { useDropup } from '@samithahansaka/dropup';
```

## Utilisation de base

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

## Paramètres

### `options` (optionnel)

Voir [Options](/docs/api/options) pour plus de détails.

```tsx
interface UseDropupOptions {
  // Validation
  accept?: string | string[];
  maxSize?: number;
  minSize?: number;
  maxFiles?: number;
  maxWidth?: number;
  maxHeight?: number;
  minWidth?: number;
  minHeight?: number;
  customRules?: ValidationRule[];

  // Comportement
  multiple?: boolean;
  disabled?: boolean;
  autoUpload?: boolean;
  generatePreviews?: boolean;

  // Configuration de téléversement
  upload?: UploadConfig | CustomUploader;

  // Callbacks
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

## Valeur de retour

Voir [Valeurs de retour](/docs/api/return-values) pour plus de détails.

```tsx
interface UseDropupReturn {
  // État
  files: DropupFile[];
  state: DropupState;

  // Actions
  actions: DropupActions;

  // Prop getters
  getDropProps: <E extends HTMLElement>(props?: HTMLAttributes<E>) => DropZoneProps<E>;
  getInputProps: (props?: InputHTMLAttributes) => InputProps;

  // Utilitaires
  openFileDialog: () => void;
}
```

## Référence rapide

### Tableau de fichiers

```tsx
const { files } = useDropup();

// Chaque fichier possède :
files[0].id          // ID unique
files[0].file        // Objet File original
files[0].name        // Nom du fichier
files[0].size        // Taille en octets
files[0].type        // Type MIME
files[0].preview     // URL d'aperçu (images)
files[0].status      // 'idle' | 'uploading' | 'complete' | 'error'
files[0].progress    // 0-100
files[0].uploadedUrl // URL après téléversement
files[0].error       // Erreur si échec
```

### Objet d'état

```tsx
const { state } = useDropup();

state.isDragging     // Fichiers glissés au-dessus
state.isDragAccept   // Fichiers glissés sont valides
state.isDragReject   // Fichiers glissés sont invalides
state.isUploading    // Un fichier en cours de téléversement
state.progress       // Progression globale 0-100
state.status         // 'idle' | 'uploading' | 'complete' | 'error'
```

### Objet d'actions

```tsx
const { actions } = useDropup();

actions.upload(fileIds?)     // Démarrer le téléversement
actions.cancel(fileId?)      // Annuler le téléversement
actions.remove(fileId)       // Supprimer le fichier
actions.reset()              // Tout effacer
actions.retry(fileIds?)      // Réessayer les échecs
actions.addFiles(files)      // Ajouter des fichiers programmatiquement
actions.updateFileMeta(id, meta)  // Mettre à jour les métadonnées
```

### Prop Getters

```tsx
const { getDropProps, getInputProps } = useDropup();

// Appliquer à votre zone de dépôt
<div {...getDropProps()}>
  <input {...getInputProps()} />
  Déposer ici
</div>

// Avec des props personnalisées
<div {...getDropProps({ className: 'my-dropzone', onClick: handleClick })}>
  ...
</div>
```

## Exemples

### Exemple minimal

```tsx
function Uploader() {
  const { files, getDropProps, getInputProps } = useDropup();

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>Déposer les fichiers ici</p>
      <ul>
        {files.map(f => <li key={f.id}>{f.name}</li>)}
      </ul>
    </div>
  );
}
```

### Avec téléversement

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
        <p>Déposer les fichiers ici</p>
      </div>

      {files.map(f => (
        <div key={f.id}>
          {f.name} - {f.status}
          {f.status === 'uploading' && ` ${f.progress}%`}
        </div>
      ))}

      <button onClick={() => actions.upload()}>Tout téléverser</button>
    </div>
  );
}
```

### Avec toutes les options

```tsx
function FullFeaturedUploader() {
  const {
    files,
    state,
    actions,
    getDropProps,
    getInputProps,
  } = useDropup({
    // Validation
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
    maxFiles: 5,

    // Comportement
    multiple: true,
    autoUpload: true,
    generatePreviews: true,

    // Téléversement
    upload: {
      url: '/api/upload',
      method: 'POST',
    },

    // Callbacks
    onFilesAdded: (files) => console.log('Ajoutés:', files),
    onUploadComplete: (file) => console.log('Terminé:', file.uploadedUrl),
    onUploadError: (file, err) => console.error('Erreur:', err),
    onAllComplete: () => console.log('Tous les téléversements terminés !'),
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
        <p>Déposer les images ici (max 5, 10 Mo chacune)</p>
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

      {state.isUploading && <p>Téléversement en cours... {state.progress}%</p>}
    </div>
  );
}
```
