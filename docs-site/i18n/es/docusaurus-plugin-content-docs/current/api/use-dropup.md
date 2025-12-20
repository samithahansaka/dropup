---
sidebar_position: 1
title: Hook useDropup
description: Referencia completa de la API para el hook useDropup
---

# Hook useDropup

El hook principal para cargas de archivos con soporte de arrastrar y soltar.

## Importar

```tsx
import { useDropup } from '@samithahansaka/dropup';
```

## Uso básico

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

## Parámetros

### `options` (opcional)

Ver [Opciones](/docs/api/options) para detalles completos.

```tsx
interface UseDropupOptions {
  // Validación
  accept?: string | string[];
  maxSize?: number;
  minSize?: number;
  maxFiles?: number;
  maxWidth?: number;
  maxHeight?: number;
  minWidth?: number;
  minHeight?: number;
  customRules?: ValidationRule[];

  // Comportamiento
  multiple?: boolean;
  disabled?: boolean;
  autoUpload?: boolean;
  generatePreviews?: boolean;

  // Configuración de carga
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

## Valor de retorno

Ver [Valores de retorno](/docs/api/return-values) para detalles completos.

```tsx
interface UseDropupReturn {
  // Estado
  files: DropupFile[];
  state: DropupState;

  // Acciones
  actions: DropupActions;

  // Getters de props
  getDropProps: <E extends HTMLElement>(props?: HTMLAttributes<E>) => DropZoneProps<E>;
  getInputProps: (props?: InputHTMLAttributes) => InputProps;

  // Utilidades
  openFileDialog: () => void;
}
```

## Referencia rápida

### Array de archivos

```tsx
const { files } = useDropup();

// Cada archivo tiene:
files[0].id          // ID único
files[0].file        // Objeto File original
files[0].name        // Nombre del archivo
files[0].size        // Tamaño en bytes
files[0].type        // Tipo MIME
files[0].preview     // URL de vista previa (imágenes)
files[0].status      // 'idle' | 'uploading' | 'complete' | 'error'
files[0].progress    // 0-100
files[0].uploadedUrl // URL después de carga
files[0].error       // Error si falló
```

### Objeto de estado

```tsx
const { state } = useDropup();

state.isDragging     // Archivos arrastrándose encima
state.isDragAccept   // Archivos arrastrados son válidos
state.isDragReject   // Archivos arrastrados son inválidos
state.isUploading    // Algún archivo cargándose
state.progress       // Progreso general 0-100
state.status         // 'idle' | 'uploading' | 'complete' | 'error'
```

### Objeto de acciones

```tsx
const { actions } = useDropup();

actions.upload(fileIds?)     // Iniciar carga
actions.cancel(fileId?)      // Cancelar carga
actions.remove(fileId)       // Eliminar archivo
actions.reset()              // Limpiar todo
actions.retry(fileIds?)      // Reintentar fallidos
actions.addFiles(files)      // Agregar archivos programáticamente
actions.updateFileMeta(id, meta)  // Actualizar metadatos
```

### Getters de props

```tsx
const { getDropProps, getInputProps } = useDropup();

// Aplicar a tu zona de soltar
<div {...getDropProps()}>
  <input {...getInputProps()} />
  Soltar aquí
</div>

// Con props personalizadas
<div {...getDropProps({ className: 'my-dropzone', onClick: handleClick })}>
  ...
</div>
```

## Ejemplos

### Ejemplo mínimo

```tsx
function Uploader() {
  const { files, getDropProps, getInputProps } = useDropup();

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>Suelta archivos aquí</p>
      <ul>
        {files.map(f => <li key={f.id}>{f.name}</li>)}
      </ul>
    </div>
  );
}
```

### Con carga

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
        <p>Suelta archivos aquí</p>
      </div>

      {files.map(f => (
        <div key={f.id}>
          {f.name} - {f.status}
          {f.status === 'uploading' && ` ${f.progress}%`}
        </div>
      ))}

      <button onClick={() => actions.upload()}>Cargar todo</button>
    </div>
  );
}
```

### Con todas las opciones

```tsx
function FullFeaturedUploader() {
  const {
    files,
    state,
    actions,
    getDropProps,
    getInputProps,
  } = useDropup({
    // Validación
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
    maxFiles: 5,

    // Comportamiento
    multiple: true,
    autoUpload: true,
    generatePreviews: true,

    // Carga
    upload: {
      url: '/api/upload',
      method: 'POST',
    },

    // Callbacks
    onFilesAdded: (files) => console.log('Agregados:', files),
    onUploadComplete: (file) => console.log('Listo:', file.uploadedUrl),
    onUploadError: (file, err) => console.error('Error:', err),
    onAllComplete: () => console.log('¡Todas las cargas completadas!'),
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
        <p>Suelta imágenes aquí (máximo 5, 10MB cada una)</p>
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

      {state.isUploading && <p>Cargando... {state.progress}%</p>}
    </div>
  );
}
```
