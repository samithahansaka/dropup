---
sidebar_position: 2
title: Processamento de Imagem
description: Comprimir, redimensionar e manipular imagens antes do upload
---

# Processamento de Imagem

Processe imagens no lado do cliente antes de enviar para reduzir custos de banda e armazenamento.

## Compressão de Imagem

```tsx
import { useDropup } from '@samithahansaka/dropup';
import { compressImage } from '@samithahansaka/dropup/image';

function CompressedUploader() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    upload: { url: '/api/upload' },

    // Processar arquivos antes do upload
    onFilesAdded: async (newFiles) => {
      for (const file of newFiles) {
        // Comprimir a imagem
        const compressed = await compressImage(file.file, {
          maxWidth: 1920,
          maxHeight: 1080,
          quality: 0.8,
        });

        // Substituir pela versão comprimida
        actions.updateFileMeta(file.id, {
          originalSize: file.size,
          compressedFile: compressed,
        });
      }
    },
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>Imagens serão comprimidas antes do upload</p>
    </div>
  );
}
```

## Opções de Compressão

```tsx
interface CompressOptions {
  // Dimensões máximas (mantém proporção)
  maxWidth?: number;   // padrão: 1920
  maxHeight?: number;  // padrão: 1080

  // Qualidade (0-1)
  quality?: number;    // padrão: 0.8

  // Formato de saída
  type?: 'image/jpeg' | 'image/png' | 'image/webp';  // padrão: tipo original
}

// Exemplos
await compressImage(file, { quality: 0.6 });                    // Qualidade menor
await compressImage(file, { maxWidth: 800, maxHeight: 600 });   // Tamanho menor
await compressImage(file, { type: 'image/webp' });              // Converter para WebP
```

## Preview com Compressão

```tsx
import { useDropup } from '@samithahansaka/dropup';
import { compressImage } from '@samithahansaka/dropup/image';
import { useState } from 'react';

function PreviewWithCompression() {
  const [compressionStats, setCompressionStats] = useState<Map<string, {
    original: number;
    compressed: number;
  }>>(new Map());

  const { files, actions, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',

    onFilesAdded: async (newFiles) => {
      for (const file of newFiles) {
        const compressed = await compressImage(file.file, {
          maxWidth: 1200,
          quality: 0.75,
        });

        setCompressionStats(prev => new Map(prev).set(file.id, {
          original: file.size,
          compressed: compressed.size,
        }));

        // Armazenar arquivo comprimido para upload
        actions.updateFileMeta(file.id, { compressedFile: compressed });
      }
    },
  });

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>Solte imagens para comprimir</p>
      </div>

      <div style={styles.grid}>
        {files.map(file => {
          const stats = compressionStats.get(file.id);
          const savings = stats
            ? ((1 - stats.compressed / stats.original) * 100).toFixed(0)
            : 0;

          return (
            <div key={file.id} style={styles.card}>
              {file.preview && (
                <img src={file.preview} alt="" style={styles.preview} />
              )}
              <p>{file.name}</p>
              {stats && (
                <p style={styles.stats}>
                  {formatSize(stats.original)} → {formatSize(stats.compressed)}
                  <span style={styles.savings}> (-{savings}%)</span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const styles = {
  dropzone: {
    border: '2px dashed #ccc',
    borderRadius: 8,
    padding: 40,
    textAlign: 'center' as const,
    marginBottom: 20,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: 16,
  },
  card: {
    border: '1px solid #eee',
    borderRadius: 8,
    padding: 12,
  },
  preview: {
    width: '100%',
    height: 150,
    objectFit: 'cover' as const,
    borderRadius: 4,
  },
  stats: {
    fontSize: 12,
    color: '#666',
  },
  savings: {
    color: '#4caf50',
    fontWeight: 'bold',
  },
};
```

## Redimensionamento de Imagem

```tsx
import { resizeImage } from '@samithahansaka/dropup/image';

// Redimensionar para dimensões exatas
const resized = await resizeImage(file, {
  width: 300,
  height: 300,
  mode: 'cover',  // 'cover' | 'contain' | 'fill'
});

// Criar miniatura
const thumbnail = await resizeImage(file, {
  width: 150,
  height: 150,
  mode: 'cover',
});
```

### Modos de Redimensionamento

| Modo | Descrição |
|------|-----------|
| `cover` | Preenche toda a área, pode cortar |
| `contain` | Cabe dentro da área, pode ter espaço vazio |
| `fill` | Estica para preencher (pode distorcer) |

## Correção de Orientação EXIF

Algumas câmeras salvam imagens com dados de rotação EXIF. Corrija a orientação antes de exibir:

```tsx
import { fixOrientation } from '@samithahansaka/dropup/image';

const corrected = await fixOrientation(file);
```

## Cortar Imagem

```tsx
import { cropImage } from '@samithahansaka/dropup/image';

const cropped = await cropImage(file, {
  x: 100,      // X inicial
  y: 50,       // Y inicial
  width: 400,  // Largura do corte
  height: 400, // Altura do corte
});
```

## Componente Editor de Imagem

```tsx
import { useDropup } from '@samithahansaka/dropup';
import { compressImage, cropImage } from '@samithahansaka/dropup/image';
import { useState, useRef } from 'react';

function ImageEditor() {
  const [selectedFile, setSelectedFile] = useState<DropupFile | null>(null);
  const [cropArea, setCropArea] = useState({ x: 0, y: 0, width: 200, height: 200 });

  const { files, actions, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    maxFiles: 1,
    multiple: false,
  });

  const handleCrop = async () => {
    if (!selectedFile) return;

    const cropped = await cropImage(selectedFile.file, cropArea);

    // Substituir original pela versão cortada
    actions.updateFileMeta(selectedFile.id, {
      processedFile: cropped,
    });
  };

  const handleCompress = async () => {
    if (!selectedFile) return;

    const compressed = await compressImage(selectedFile.file, {
      quality: 0.7,
    });

    actions.updateFileMeta(selectedFile.id, {
      processedFile: compressed,
    });
  };

  return (
    <div style={styles.container}>
      {files.length === 0 ? (
        <div {...getDropProps()} style={styles.dropzone}>
          <input {...getInputProps()} />
          <p>Solte uma imagem para editar</p>
        </div>
      ) : (
        <div style={styles.editor}>
          <div style={styles.preview}>
            <img
              src={files[0].preview}
              alt=""
              style={styles.image}
              onClick={() => setSelectedFile(files[0])}
            />
          </div>

          <div style={styles.tools}>
            <h4>Ferramentas</h4>
            <button onClick={handleCrop}>Cortar</button>
            <button onClick={handleCompress}>Comprimir</button>
            <button onClick={() => actions.reset()}>Remover</button>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: 600,
    margin: '0 auto',
  },
  dropzone: {
    border: '2px dashed #ccc',
    borderRadius: 8,
    padding: 60,
    textAlign: 'center' as const,
  },
  editor: {
    display: 'flex',
    gap: 20,
  },
  preview: {
    flex: 1,
  },
  image: {
    maxWidth: '100%',
    borderRadius: 8,
  },
  tools: {
    width: 150,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 8,
  },
};
```

## Converter Formato de Imagem

```tsx
import { convertImage } from '@samithahansaka/dropup/image';

// Converter para WebP para arquivo menor
const webp = await convertImage(file, 'image/webp');

// Converter para JPEG
const jpeg = await convertImage(file, 'image/jpeg', { quality: 0.9 });

// Converter para PNG (sem perdas)
const png = await convertImage(file, 'image/png');
```

## Obter Metadados da Imagem

```tsx
import { getImageMetadata } from '@samithahansaka/dropup/image';

const metadata = await getImageMetadata(file);
console.log(metadata);
// {
//   width: 1920,
//   height: 1080,
//   aspectRatio: 1.78,
//   orientation: 1,  // orientação EXIF
//   hasAlpha: false,
//   format: 'image/jpeg',
// }
```

## Processamento em Pipeline

Encadeie múltiplas operações:

```tsx
import {
  compressImage,
  fixOrientation,
  resizeImage,
} from '@samithahansaka/dropup/image';

async function processImage(file: File): Promise<File> {
  let processed = file;

  // Passo 1: Corrigir orientação
  processed = await fixOrientation(processed);

  // Passo 2: Redimensionar se muito grande
  const metadata = await getImageMetadata(processed);
  if (metadata.width > 2000 || metadata.height > 2000) {
    processed = await resizeImage(processed, {
      maxWidth: 2000,
      maxHeight: 2000,
    });
  }

  // Passo 3: Comprimir
  processed = await compressImage(processed, {
    quality: 0.8,
    type: 'image/webp',
  });

  return processed;
}

// Usar no uploader
const { files } = useDropup({
  accept: 'image/*',
  onFilesAdded: async (newFiles) => {
    for (const file of newFiles) {
      const processed = await processImage(file.file);
      actions.updateFileMeta(file.id, { processedFile: processed });
    }
  },
});
```

## Suporte de Navegadores

O processamento de imagem usa a API Canvas e é suportado em todos os navegadores modernos:

| Recurso | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Redimensionar/Cortar | ✓ | ✓ | ✓ | ✓ |
| JPEG/PNG | ✓ | ✓ | ✓ | ✓ |
| WebP | ✓ | ✓ | 14+ | ✓ |
| Correção EXIF | ✓ | ✓ | ✓ | ✓ |
