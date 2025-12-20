---
sidebar_position: 2
title: Guide TypeScript
description: Utiliser Dropup avec TypeScript
---

# Guide TypeScript

Dropup est écrit en TypeScript et fournit des définitions de types complètes.

## Utilisation de base

```tsx
import { useDropup } from '@samithahansaka/dropup';
import type { DropupFile, UseDropupOptions } from '@samithahansaka/dropup';

function Uploader() {
  const { files, actions, state } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
  });

  // files est DropupFile[]
  // actions est DropupActions
  // state est DropupState

  return (
    // ...
  );
}
```

## Importer les types

```tsx
import type {
  // Types principaux
  DropupFile,
  DropupState,
  DropupActions,
  DropupError,

  // Options & Configuration
  UseDropupOptions,
  UploadConfig,
  CustomUploader,
  ValidationRule,

  // Types de statut
  FileStatus,
  DropupStatus,

  // Type de retour
  UseDropupReturn,

  // Validation
  ValidationError,
} from '@samithahansaka/dropup';
```

## Options typées

```tsx
const options: UseDropupOptions = {
  accept: ['image/*', 'application/pdf'],
  maxSize: 10 * 1024 * 1024,
  maxFiles: 5,

  upload: {
    url: '/api/upload',
    method: 'POST',
    headers: {
      'Authorization': 'Bearer token',
    },
  },

  onFilesAdded: (files: DropupFile[]) => {
    console.log('Ajoutés :', files);
  },

  onUploadComplete: (file: DropupFile, response: unknown) => {
    console.log('Terminé :', file.uploadedUrl);
  },

  customRules: [
    (file: File): boolean | string => {
      if (file.name.length > 100) {
        return 'Nom de fichier trop long';
      }
      return true;
    },
  ],
};

const { files, actions, state } = useDropup(options);
```

## Callbacks type-safe

```tsx
import type { DropupFile, DropupError, ValidationError } from '@samithahansaka/dropup';

const options: UseDropupOptions = {
  onFilesAdded: (files: DropupFile[]) => {
    files.forEach(file => {
      console.log(file.id);     // string
      console.log(file.name);   // string
      console.log(file.size);   // number
      console.log(file.status); // FileStatus
    });
  },

  onValidationError: (errors: ValidationError[]) => {
    errors.forEach(({ file, errors }) => {
      console.log(file.name);   // File.name
      console.log(errors);      // string[]
    });
  },

  onUploadError: (file: DropupFile, error: DropupError) => {
    console.log(error.code);    // string
    console.log(error.message); // string
    console.log(error.cause);   // Error | undefined
  },
};
```

## Type d'uploader personnalisé

```tsx
import type { CustomUploader, UploadOptions, UploadResult } from '@samithahansaka/dropup';

const myUploader: CustomUploader = async (
  file,    // DropupFile
  options  // UploadOptions
): Promise<UploadResult> => {
  const { signal, onProgress } = options;

  // Logique de téléchargement ici...
  onProgress(50);

  return {
    url: 'https://example.com/uploaded-file',
    response: { id: '123' },
  };
};

useDropup({
  upload: myUploader,
});
```

## Type des règles de validation

```tsx
import type { ValidationRule } from '@samithahansaka/dropup';

// Règle synchrone
const checkFilename: ValidationRule = (file: File) => {
  if (file.name.includes('draft')) {
    return 'Les fichiers brouillon ne sont pas autorisés';
  }
  return true;
};

// Règle asynchrone
const checkServer: ValidationRule = async (file: File) => {
  const exists = await fetch(`/api/check?name=${file.name}`);
  if (await exists.json()) {
    return 'Le fichier existe déjà';
  }
  return true;
};

useDropup({
  customRules: [checkFilename, checkServer],
});
```

## Props de zone de dépôt génériques

```tsx
import { useDropup } from '@samithahansaka/dropup';

function TypedDropZone() {
  const { getDropProps, getInputProps } = useDropup();

  // Spécifier le type d'élément pour getDropProps
  const dropProps = getDropProps<HTMLDivElement>({
    className: 'dropzone',
    'data-testid': 'upload-zone',
  });

  return (
    <div {...dropProps}>
      <input {...getInputProps()} />
    </div>
  );
}
```

## Gardes de type pour le statut des fichiers

```tsx
import type { DropupFile, FileStatus } from '@samithahansaka/dropup';

// Fonctions de garde de type
function isUploading(file: DropupFile): file is DropupFile & { status: 'uploading' } {
  return file.status === 'uploading';
}

function isComplete(file: DropupFile): file is DropupFile & { status: 'complete' } {
  return file.status === 'complete';
}

function hasError(file: DropupFile): file is DropupFile & { status: 'error' } {
  return file.status === 'error';
}

// Utilisation
function FileList({ files }: { files: DropupFile[] }) {
  const uploading = files.filter(isUploading);
  const completed = files.filter(isComplete);
  const failed = files.filter(hasError);

  return (
    <>
      {uploading.map(file => (
        <div key={file.id}>
          {file.name} - {file.progress}%
        </div>
      ))}
    </>
  );
}
```

## Extension des métadonnées de DropupFile

```tsx
import type { DropupFile } from '@samithahansaka/dropup';

// Définir votre type de métadonnées
interface CustomMeta {
  category: string;
  tags: string[];
  description?: string;
}

// Utiliser avec assertion de type
const { files, actions } = useDropup();

// Mettre à jour avec des métadonnées typées
actions.updateFileMeta(files[0].id, {
  category: 'documents',
  tags: ['important', 'travail'],
} as CustomMeta);

// Accéder avec assertion de type
const meta = files[0].meta as CustomMeta | undefined;
console.log(meta?.category);
```

## Props de composant avec Dropup

```tsx
import type { DropupFile, DropupState, DropupActions } from '@samithahansaka/dropup';

interface UploaderProps {
  onUploadComplete?: (files: DropupFile[]) => void;
  maxFiles?: number;
  accept?: string | string[];
}

function Uploader({ onUploadComplete, maxFiles, accept }: UploaderProps) {
  const { files, state, actions, getDropProps, getInputProps } = useDropup({
    maxFiles,
    accept,
    onAllComplete: onUploadComplete,
  });

  return (
    // ...
  );
}

// Composant d'aperçu de fichier
interface FilePreviewProps {
  file: DropupFile;
  onRemove: (id: string) => void;
}

function FilePreview({ file, onRemove }: FilePreviewProps) {
  return (
    <div>
      <span>{file.name}</span>
      <span>{file.status}</span>
      <button onClick={() => onRemove(file.id)}>Supprimer</button>
    </div>
  );
}
```

## Types d'uploader cloud

```tsx
import { createS3Uploader } from '@samithahansaka/dropup/cloud/s3';
import type { DropupFile } from '@samithahansaka/dropup';

interface PresignedUrlResponse {
  url: string;
  fields?: Record<string, string>;
}

const s3Uploader = createS3Uploader({
  getPresignedUrl: async (file: DropupFile): Promise<PresignedUrlResponse> => {
    const response = await fetch('/api/presign', {
      method: 'POST',
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type,
      }),
    });
    return response.json();
  },
});
```

## Configuration du mode strict

Pour une sécurité de type maximale :

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUncheckedIndexedAccess": true
  }
}
```

## Fichiers de déclaration

Si vous devez étendre les types de Dropup :

```tsx
// types/dropup.d.ts
import '@samithahansaka/dropup';

declare module '@samithahansaka/dropup' {
  interface DropupFile {
    // Ajouter des propriétés personnalisées
    customField?: string;
  }
}
```

## Types de composants React

```tsx
import type { ReactNode, CSSProperties } from 'react';
import type { UseDropupReturn } from '@samithahansaka/dropup';

interface DropZoneProps {
  children?: ReactNode;
  style?: CSSProperties;
  className?: string;
  dropup: UseDropupReturn;
}

function DropZone({ children, style, className, dropup }: DropZoneProps) {
  const { getDropProps, getInputProps, state } = dropup;

  return (
    <div
      {...getDropProps({ style, className })}
      data-dragging={state.isDragging}
    >
      <input {...getInputProps()} />
      {children}
    </div>
  );
}
```
