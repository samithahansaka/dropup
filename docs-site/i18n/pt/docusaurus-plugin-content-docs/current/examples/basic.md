---
sidebar_position: 1
title: Exemplo Básico
description: Upload simples de arquivos com Dropup
---

# Exemplo Básico

A forma mais simples de usar o Dropup.

## Configuração Mínima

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
      <p>Arraste arquivos aqui ou clique para selecionar</p>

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

## Com Funcionalidade de Upload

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
        <p>Solte arquivos aqui ou clique para selecionar</p>
      </div>

      {/* Lista de Arquivos */}
      {files.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>Arquivos Selecionados:</h3>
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
              <button onClick={() => actions.remove(file.id)}>Remover</button>
            </div>
          ))}
        </div>
      )}

      {/* Botão de Upload */}
      <div style={{ marginTop: 20 }}>
        <button
          onClick={() => actions.upload()}
          disabled={files.length === 0 || state.isUploading}
        >
          {state.isUploading ? `Enviando... ${state.progress}%` : 'Enviar Todos'}
        </button>

        <button onClick={() => actions.reset()} style={{ marginLeft: 10 }}>
          Limpar Tudo
        </button>
      </div>
    </div>
  );
}
```

## Upload de Arquivo Único

```tsx
import { useDropup } from '@samithahansaka/dropup';

function SingleFileUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    multiple: false, // Permite apenas um arquivo
    maxFiles: 1,
  });

  const file = files[0];

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      {file ? (
        <p>Selecionado: {file.name}</p>
      ) : (
        <p>Solte um arquivo aqui</p>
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

## Com Restrição de Tipo de Arquivo

```tsx
import { useDropup } from '@samithahansaka/dropup';

function ImageOnlyUploader() {
  const { files, state, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    onValidationError: (errors) => {
      errors.forEach(({ file }) => {
        alert(`${file.name} não é uma imagem válida`);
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
        <p style={{ color: 'red' }}>Apenas imagens são aceitas!</p>
      ) : (
        <p>Solte imagens aqui</p>
      )}
    </div>
  );
}
```

## Com Callbacks

```tsx
import { useDropup } from '@samithahansaka/dropup';

function UploaderWithCallbacks() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },

    onFilesAdded: (newFiles) => {
      console.log('Arquivos adicionados:', newFiles.map(f => f.name));
    },

    onUploadStart: (file) => {
      console.log('Iniciando:', file.name);
    },

    onUploadProgress: (file, progress) => {
      console.log(`${file.name}: ${progress}%`);
    },

    onUploadComplete: (file, response) => {
      console.log('Completo:', file.name, file.uploadedUrl);
    },

    onUploadError: (file, error) => {
      console.error('Falhou:', file.name, error.message);
    },

    onAllComplete: (allFiles) => {
      const successful = allFiles.filter(f => f.status === 'complete');
      console.log(`Pronto! ${successful.length}/${allFiles.length} sucesso`);
    },
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>Solte arquivos aqui</p>
      </div>

      <button onClick={() => actions.upload()}>
        Enviar ({files.length} arquivos)
      </button>
    </div>
  );
}
```

## Botão Separado para Disparar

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
      {/* Zona de soltar oculta que ainda aceita arquivos */}
      <div
        {...getDropProps()}
        style={{
          border: '2px dashed #ccc',
          padding: 20,
          marginBottom: 10,
        }}
      >
        <input {...getInputProps()} />
        <p>Solte arquivos aqui</p>
      </div>

      {/* Botão separado para abrir diálogo de arquivo */}
      <button onClick={openFileDialog}>
        Procurar Arquivos
      </button>

      {files.length > 0 && (
        <p>{files.length} arquivo(s) selecionado(s)</p>
      )}
    </div>
  );
}
```

## Upload Automático

```tsx
import { useDropup } from '@samithahansaka/dropup';

function AutoUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },
    autoUpload: true, // Arquivos são enviados automaticamente quando adicionados
    onUploadComplete: (file) => {
      console.log('Enviado:', file.uploadedUrl);
    },
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Solte arquivos aqui - eles são enviados automaticamente!</p>

      {files.map(file => (
        <div key={file.id}>
          {file.name}:
          {file.status === 'uploading' && ` ${file.progress}%`}
          {file.status === 'complete' && ' Pronto!'}
          {file.status === 'error' && ` Erro: ${file.error?.message}`}
        </div>
      ))}
    </div>
  );
}
```

## Próximos Passos

- [Com Preview](/docs/examples/with-preview) - Mostrar previews de imagens
- [Zona de Arrastar e Soltar](/docs/examples/drag-drop-zone) - Zonas de soltar com estilo personalizado
- [Upload em Partes](/docs/examples/chunked-upload) - Enviar arquivos grandes em partes
