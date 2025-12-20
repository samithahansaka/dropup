---
sidebar_position: 3
title: Загрузка по частям
description: Загрузка больших файлов по частям
---

# Загрузка по частям

Загружайте большие файлы, разбивая их на более мелкие части. Это обеспечивает:

- Загрузку файлов, превышающих серверные ограничения
- Возобновляемую загрузку после сбоев сети
- Лучшее отслеживание прогресса
- Сниженное использование памяти

## Базовая загрузка по частям

```tsx
import { useDropup, createChunkedUploader } from '@samithahansaka/dropup';

function ChunkedUploader() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    upload: createChunkedUploader({
      url: '/api/upload/chunk',
      chunkSize: 5 * 1024 * 1024, // 5MB chunks
    }),
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>Перетащите большие файлы сюда - они будут загружены по частям</p>
      </div>

      {files.map(file => (
        <div key={file.id} style={styles.fileItem}>
          <span>{file.name}</span>
          <span>{(file.size / 1024 / 1024).toFixed(1)} МБ</span>

          {file.status === 'uploading' && (
            <div style={styles.progressBar}>
              <div
                style={{
                  ...styles.progress,
                  width: `${file.progress}%`,
                }}
              />
            </div>
          )}

          <span>{file.status}</span>
        </div>
      ))}

      <button
        onClick={() => actions.upload()}
        disabled={state.isUploading}
      >
        Загрузить
      </button>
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
  fileItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderBottom: '1px solid #eee',
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#eee',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progress: {
    height: '100%',
    backgroundColor: '#4caf50',
    transition: 'width 0.2s',
  },
};
```

## Опции загрузки по частям

```tsx
createChunkedUploader({
  // Required
  url: '/api/upload/chunk',

  // Optional settings
  chunkSize: 5 * 1024 * 1024,  // 5MB (default)
  concurrency: 3,              // Parallel chunks (default: 1)
  retries: 3,                  // Retry failed chunks (default: 3)

  // Headers for all chunk requests
  headers: {
    'Authorization': 'Bearer token',
  },

  // Custom chunk metadata
  getChunkMeta: (file, chunkIndex, totalChunks) => ({
    fileId: file.id,
    fileName: file.name,
    chunkIndex,
    totalChunks,
  }),
});
```

## Обработка на стороне сервера

Ваш сервер должен обрабатывать загрузку частей и собирать их воедино.

### Пример: Node.js/Express

```javascript
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const upload = multer({ dest: 'chunks/' });

const uploadState = new Map();

app.post('/api/upload/chunk', upload.single('chunk'), (req, res) => {
  const { fileId, fileName, chunkIndex, totalChunks } = req.body;

  // Store chunk info
  if (!uploadState.has(fileId)) {
    uploadState.set(fileId, {
      fileName,
      totalChunks: parseInt(totalChunks),
      chunks: [],
    });
  }

  const state = uploadState.get(fileId);
  state.chunks.push({
    index: parseInt(chunkIndex),
    path: req.file.path,
  });

  // Check if all chunks received
  if (state.chunks.length === state.totalChunks) {
    // Sort chunks by index
    state.chunks.sort((a, b) => a.index - b.index);

    // Combine chunks
    const finalPath = path.join('uploads', fileName);
    const writeStream = fs.createWriteStream(finalPath);

    for (const chunk of state.chunks) {
      const data = fs.readFileSync(chunk.path);
      writeStream.write(data);
      fs.unlinkSync(chunk.path); // Clean up chunk
    }

    writeStream.end();
    uploadState.delete(fileId);

    return res.json({
      complete: true,
      url: `/uploads/${fileName}`,
    });
  }

  res.json({
    complete: false,
    received: state.chunks.length,
    total: state.totalChunks,
  });
});
```

## Протокол tus

Для надежной возобновляемой загрузки используйте [протокол tus](https://tus.io/):

```tsx
import { useDropup } from '@samithahansaka/dropup';
import { createTusUploader } from '@samithahansaka/dropup/tus';

function TusUploader() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    upload: createTusUploader({
      endpoint: 'https://tusd.tusdemo.net/files/',

      // Optional settings
      chunkSize: 5 * 1024 * 1024,
      retryDelays: [0, 1000, 3000, 5000],

      // Metadata for the server
      metadata: {
        filetype: 'file.type',
        filename: 'file.name',
      },

      // Resume from localStorage
      storeFingerprintForResuming: true,
    }),

    onUploadComplete: (file) => {
      console.log('Загрузка tus завершена:', file.uploadedUrl);
    },
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>Перетащите файлы для возобновляемой загрузки</p>
      </div>

      {files.map(file => (
        <div key={file.id} style={styles.fileItem}>
          <span>{file.name}</span>
          <span>{file.progress}%</span>
          <span>{file.status}</span>
        </div>
      ))}

      <button onClick={() => actions.upload()}>
        Загрузить
      </button>
    </div>
  );
}
```

## Пауза и возобновление

При загрузке по частям вы можете приостанавливать и возобновлять:

```tsx
function PausableUploader() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: createChunkedUploader({
      url: '/api/upload/chunk',
    }),
  });

  return (
    <div>
      <div {...getDropProps()}>
        <input {...getInputProps()} />
        <p>Перетащите файлы сюда</p>
      </div>

      {files.map(file => (
        <div key={file.id}>
          <span>{file.name}</span>
          <span>{file.progress}%</span>
          <span>{file.status}</span>

          {file.status === 'uploading' && (
            <button onClick={() => actions.cancel(file.id)}>
              Пауза
            </button>
          )}

          {file.status === 'paused' && (
            <button onClick={() => actions.retry([file.id])}>
              Возобновить
            </button>
          )}
        </div>
      ))}

      <button onClick={() => actions.upload()}>
        Начать все
      </button>
    </div>
  );
}
```

## Отслеживание прогресса с частями

```tsx
import { useState } from 'react';

function DetailedChunkProgress() {
  const [chunkProgress, setChunkProgress] = useState<Map<string, number[]>>(
    new Map()
  );

  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: createChunkedUploader({
      url: '/api/upload/chunk',
      chunkSize: 1024 * 1024, // 1MB chunks for visibility

      onChunkProgress: (file, chunkIndex, progress) => {
        setChunkProgress(prev => {
          const next = new Map(prev);
          const fileProgress = next.get(file.id) || [];
          fileProgress[chunkIndex] = progress;
          next.set(file.id, fileProgress);
          return next;
        });
      },
    }),
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>Перетащите файлы сюда</p>
      </div>

      {files.map(file => {
        const chunks = chunkProgress.get(file.id) || [];
        const totalChunks = Math.ceil(file.size / (1024 * 1024));

        return (
          <div key={file.id} style={styles.fileCard}>
            <p>{file.name}</p>

            {/* Chunk progress visualization */}
            <div style={styles.chunkGrid}>
              {Array.from({ length: totalChunks }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    ...styles.chunkBlock,
                    backgroundColor: chunks[i] === 100
                      ? '#4caf50'
                      : chunks[i] > 0
                      ? '#8bc34a'
                      : '#eee',
                  }}
                  title={`Часть ${i + 1}: ${chunks[i] || 0}%`}
                />
              ))}
            </div>

            <p>Общий прогресс: {file.progress}%</p>
          </div>
        );
      })}

      <button onClick={() => actions.upload()}>
        Загрузить
      </button>
    </div>
  );
}

const styles = {
  dropzone: {
    border: '2px dashed #ccc',
    padding: 40,
    textAlign: 'center' as const,
    marginBottom: 20,
  },
  fileCard: {
    padding: 16,
    border: '1px solid #eee',
    borderRadius: 8,
    marginBottom: 12,
  },
  chunkGrid: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    gap: 4,
    margin: '12px 0',
  },
  chunkBlock: {
    width: 20,
    height: 20,
    borderRadius: 4,
    transition: 'background-color 0.2s',
  },
};
```

## Рекомендации по размеру части

| Размер файла | Рекомендуемый размер части |
|-----------|----------------------|
| < 10 МБ | Разбиение не требуется |
| 10-100 МБ | 5 МБ |
| 100 МБ - 1 ГБ | 10 МБ |
| > 1 ГБ | 20-50 МБ |

:::tip Производительность
Большие части = меньше запросов, но более длительное восстановление при сбое.
Меньшие части = больше накладных расходов, но лучшая возобновляемость.
:::
