---
sidebar_position: 1
title: Hook useDropup
description: Referência completa da API do hook useDropup
---

# Hook useDropup

O hook principal para uploads de arquivos com suporte a arrastar e soltar.

## Importação

```tsx
import { useDropup } from '@samithahansaka/dropup';
```

## Uso Básico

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

## Parâmetros

### `options` (opcional)

Veja [Opções](/docs/api/options) para detalhes completos.

```tsx
interface UseDropupOptions {
  // Validação
  accept?: string | string[];
  maxSize?: number;
  minSize?: number;
  maxFiles?: number;
  maxWidth?: number;
  maxHeight?: number;
  minWidth?: number;
  minHeight?: number;
  customRules?: ValidationRule[];

  // Comportamento
  multiple?: boolean;
  disabled?: boolean;
  autoUpload?: boolean;
  generatePreviews?: boolean;

  // Configuração de upload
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

## Valor de Retorno

Veja [Valores de Retorno](/docs/api/return-values) para detalhes completos.

```tsx
interface UseDropupReturn {
  // Estado
  files: DropupFile[];
  state: DropupState;

  // Ações
  actions: DropupActions;

  // Prop getters
  getDropProps: <E extends HTMLElement>(props?: HTMLAttributes<E>) => DropZoneProps<E>;
  getInputProps: (props?: InputHTMLAttributes) => InputProps;

  // Utilitários
  openFileDialog: () => void;
}
```

## Referência Rápida

### Array de Arquivos

```tsx
const { files } = useDropup();

// Cada arquivo tem:
files[0].id          // ID único
files[0].file        // Objeto File original
files[0].name        // Nome do arquivo
files[0].size        // Tamanho em bytes
files[0].type        // Tipo MIME
files[0].preview     // URL de preview (imagens)
files[0].status      // 'idle' | 'uploading' | 'complete' | 'error'
files[0].progress    // 0-100
files[0].uploadedUrl // URL após upload
files[0].error       // Erro se falhou
```

### Objeto de Estado

```tsx
const { state } = useDropup();

state.isDragging     // Arquivos sendo arrastados sobre
state.isDragAccept   // Arquivos arrastados são válidos
state.isDragReject   // Arquivos arrastados são inválidos
state.isUploading    // Algum arquivo enviando
state.progress       // Progresso geral 0-100
state.status         // 'idle' | 'uploading' | 'complete' | 'error'
```

### Objeto de Ações

```tsx
const { actions } = useDropup();

actions.upload(fileIds?)     // Iniciar upload
actions.cancel(fileId?)      // Cancelar upload
actions.remove(fileId)       // Remover arquivo
actions.reset()              // Limpar tudo
actions.retry(fileIds?)      // Tentar novamente os falhos
actions.addFiles(files)      // Adicionar arquivos programaticamente
actions.updateFileMeta(id, meta)  // Atualizar metadados
```

### Prop Getters

```tsx
const { getDropProps, getInputProps } = useDropup();

// Aplicar à sua zona de drop
<div {...getDropProps()}>
  <input {...getInputProps()} />
  Solte aqui
</div>

// Com props personalizadas
<div {...getDropProps({ className: 'minha-dropzone', onClick: handleClick })}>
  ...
</div>
```

## Exemplos

### Exemplo Mínimo

```tsx
function Uploader() {
  const { files, getDropProps, getInputProps } = useDropup();

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>Solte arquivos aqui</p>
      <ul>
        {files.map(f => <li key={f.id}>{f.name}</li>)}
      </ul>
    </div>
  );
}
```

### Com Upload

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
        <p>Solte arquivos aqui</p>
      </div>

      {files.map(f => (
        <div key={f.id}>
          {f.name} - {f.status}
          {f.status === 'uploading' && ` ${f.progress}%`}
        </div>
      ))}

      <button onClick={() => actions.upload()}>Enviar Todos</button>
    </div>
  );
}
```

### Com Todas as Opções

```tsx
function UploaderCompleto() {
  const {
    files,
    state,
    actions,
    getDropProps,
    getInputProps,
  } = useDropup({
    // Validação
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
    maxFiles: 5,

    // Comportamento
    multiple: true,
    autoUpload: true,
    generatePreviews: true,

    // Upload
    upload: {
      url: '/api/upload',
      method: 'POST',
    },

    // Callbacks
    onFilesAdded: (files) => console.log('Adicionados:', files),
    onUploadComplete: (file) => console.log('Pronto:', file.uploadedUrl),
    onUploadError: (file, err) => console.error('Erro:', err),
    onAllComplete: () => console.log('Todos os uploads completos!'),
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
        <p>Solte imagens aqui (máx 5, 10MB cada)</p>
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

      {state.isUploading && <p>Enviando... {state.progress}%</p>}
    </div>
  );
}
```
