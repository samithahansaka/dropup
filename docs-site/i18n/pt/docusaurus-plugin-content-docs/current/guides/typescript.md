---
sidebar_position: 2
title: Guia TypeScript
description: Usando Dropup com TypeScript
---

# Guia TypeScript

Dropup é escrito em TypeScript e fornece definições de tipos abrangentes.

## Uso Básico

```tsx
import { useDropup } from '@samithahansaka/dropup';
import type { DropupFile, UseDropupOptions } from '@samithahansaka/dropup';

function Uploader() {
  const { files, actions, state } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
  });

  // files é DropupFile[]
  // actions é DropupActions
  // state é DropupState

  return (
    // ...
  );
}
```

## Importando Tipos

```tsx
import type {
  // Tipos principais
  DropupFile,
  DropupState,
  DropupActions,
  DropupError,

  // Opções e Configuração
  UseDropupOptions,
  UploadConfig,
  CustomUploader,
  ValidationRule,

  // Tipos de status
  FileStatus,
  DropupStatus,

  // Tipo de retorno
  UseDropupReturn,

  // Validação
  ValidationError,
} from '@samithahansaka/dropup';
```

## Opções Tipadas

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
    console.log('Adicionados:', files);
  },

  onUploadComplete: (file: DropupFile, response: unknown) => {
    console.log('Completo:', file.uploadedUrl);
  },

  customRules: [
    (file: File): boolean | string => {
      if (file.name.length > 100) {
        return 'Nome do arquivo muito longo';
      }
      return true;
    },
  ],
};

const { files, actions, state } = useDropup(options);
```

## Callbacks Type-Safe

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

## Tipo de Uploader Personalizado

```tsx
import type { CustomUploader, UploadOptions, UploadResult } from '@samithahansaka/dropup';

const myUploader: CustomUploader = async (
  file,    // DropupFile
  options  // UploadOptions
): Promise<UploadResult> => {
  const { signal, onProgress } = options;

  // Lógica de upload aqui...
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

## Tipo de Regras de Validação

```tsx
import type { ValidationRule } from '@samithahansaka/dropup';

// Regra síncrona
const checkFilename: ValidationRule = (file: File) => {
  if (file.name.includes('draft')) {
    return 'Arquivos de rascunho não permitidos';
  }
  return true;
};

// Regra assíncrona
const checkServer: ValidationRule = async (file: File) => {
  const exists = await fetch(`/api/check?name=${file.name}`);
  if (await exists.json()) {
    return 'Arquivo já existe';
  }
  return true;
};

useDropup({
  customRules: [checkFilename, checkServer],
});
```

## Props Genéricas da Zona de Soltar

```tsx
import { useDropup } from '@samithahansaka/dropup';

function TypedDropZone() {
  const { getDropProps, getInputProps } = useDropup();

  // Especifique o tipo do elemento para getDropProps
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

## Type Guards de Status de Arquivo

```tsx
import type { DropupFile, FileStatus } from '@samithahansaka/dropup';

// Funções type guard
function isUploading(file: DropupFile): file is DropupFile & { status: 'uploading' } {
  return file.status === 'uploading';
}

function isComplete(file: DropupFile): file is DropupFile & { status: 'complete' } {
  return file.status === 'complete';
}

function hasError(file: DropupFile): file is DropupFile & { status: 'error' } {
  return file.status === 'error';
}

// Uso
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

## Estendendo Metadados do DropupFile

```tsx
import type { DropupFile } from '@samithahansaka/dropup';

// Defina seu tipo de metadados
interface CustomMeta {
  category: string;
  tags: string[];
  description?: string;
}

// Use com type assertion
const { files, actions } = useDropup();

// Atualizar com metadados tipados
actions.updateFileMeta(files[0].id, {
  category: 'documents',
  tags: ['importante', 'trabalho'],
} as CustomMeta);

// Acessar com type assertion
const meta = files[0].meta as CustomMeta | undefined;
console.log(meta?.category);
```

## Props de Componentes com Dropup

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

// Componente de preview de arquivo
interface FilePreviewProps {
  file: DropupFile;
  onRemove: (id: string) => void;
}

function FilePreview({ file, onRemove }: FilePreviewProps) {
  return (
    <div>
      <span>{file.name}</span>
      <span>{file.status}</span>
      <button onClick={() => onRemove(file.id)}>Remover</button>
    </div>
  );
}
```

## Tipos de Uploader para Nuvem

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

## Configuração de Modo Estrito

Para máxima segurança de tipos:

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

## Arquivos de Declaração

Se você precisar estender os tipos do Dropup:

```tsx
// types/dropup.d.ts
import '@samithahansaka/dropup';

declare module '@samithahansaka/dropup' {
  interface DropupFile {
    // Adicionar propriedades personalizadas
    customField?: string;
  }
}
```

## Tipos de Componentes React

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
