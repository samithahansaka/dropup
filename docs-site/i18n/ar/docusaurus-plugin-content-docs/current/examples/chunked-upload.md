---
sidebar_position: 3
title: الرفع المجزأ
description: رفع الملفات الكبيرة في أجزاء
---

# الرفع المجزأ

رفع الملفات الكبيرة بتقسيمها إلى أجزاء أصغر. هذا يمكّن من:

- رفع ملفات أكبر من حدود الخادم
- رفع قابل للاستئناف بعد انقطاع الشبكة
- تتبع أفضل للتقدم
- استخدام أقل للذاكرة

## رفع مجزأ أساسي

```tsx
import { useDropup, createChunkedUploader } from '@samithahansaka/dropup';

function ChunkedUploader() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    upload: createChunkedUploader({
      url: '/api/upload/chunk',
      chunkSize: 5 * 1024 * 1024, // أجزاء 5MB
    }),
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>أفلت الملفات الكبيرة هنا - سيتم رفعها في أجزاء</p>
      </div>

      {files.map(file => (
        <div key={file.id} style={styles.fileItem}>
          <span>{file.name}</span>
          <span>{(file.size / 1024 / 1024).toFixed(1)} MB</span>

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
        رفع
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

## خيارات الرفع المجزأ

```tsx
createChunkedUploader({
  // مطلوب
  url: '/api/upload/chunk',

  // إعدادات اختيارية
  chunkSize: 5 * 1024 * 1024,  // 5MB (الافتراضي)
  concurrency: 3,              // أجزاء متوازية (الافتراضي: 1)
  retries: 3,                  // إعادة محاولة الأجزاء الفاشلة (الافتراضي: 3)

  // ترويسات لجميع طلبات الأجزاء
  headers: {
    'Authorization': 'Bearer token',
  },

  // بيانات وصفية مخصصة للأجزاء
  getChunkMeta: (file, chunkIndex, totalChunks) => ({
    fileId: file.id,
    fileName: file.name,
    chunkIndex,
    totalChunks,
  }),
});
```

## المعالجة على جانب الخادم

يحتاج خادمك للتعامل مع رفع الأجزاء وإعادة تجميعها.

### مثال: Node.js/Express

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

  // تخزين معلومات الجزء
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

  // التحقق من استلام جميع الأجزاء
  if (state.chunks.length === state.totalChunks) {
    // ترتيب الأجزاء حسب الفهرس
    state.chunks.sort((a, b) => a.index - b.index);

    // دمج الأجزاء
    const finalPath = path.join('uploads', fileName);
    const writeStream = fs.createWriteStream(finalPath);

    for (const chunk of state.chunks) {
      const data = fs.readFileSync(chunk.path);
      writeStream.write(data);
      fs.unlinkSync(chunk.path); // تنظيف الجزء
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

## بروتوكول tus

لرفع قوي وقابل للاستئناف، استخدم [بروتوكول tus](https://tus.io/):

```tsx
import { useDropup } from '@samithahansaka/dropup';
import { createTusUploader } from '@samithahansaka/dropup/tus';

function TusUploader() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    upload: createTusUploader({
      endpoint: 'https://tusd.tusdemo.net/files/',

      // إعدادات اختيارية
      chunkSize: 5 * 1024 * 1024,
      retryDelays: [0, 1000, 3000, 5000],

      // بيانات وصفية للخادم
      metadata: {
        filetype: 'file.type',
        filename: 'file.name',
      },

      // الاستئناف من localStorage
      storeFingerprintForResuming: true,
    }),

    onUploadComplete: (file) => {
      console.log('اكتمل رفع tus:', file.uploadedUrl);
    },
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>أفلت الملفات للرفع القابل للاستئناف</p>
      </div>

      {files.map(file => (
        <div key={file.id} style={styles.fileItem}>
          <span>{file.name}</span>
          <span>{file.progress}%</span>
          <span>{file.status}</span>
        </div>
      ))}

      <button onClick={() => actions.upload()}>
        رفع
      </button>
    </div>
  );
}
```

## الإيقاف والاستئناف

مع الرفع المجزأ، يمكنك الإيقاف والاستئناف:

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
        <p>أفلت الملفات هنا</p>
      </div>

      {files.map(file => (
        <div key={file.id}>
          <span>{file.name}</span>
          <span>{file.progress}%</span>
          <span>{file.status}</span>

          {file.status === 'uploading' && (
            <button onClick={() => actions.cancel(file.id)}>
              إيقاف
            </button>
          )}

          {file.status === 'paused' && (
            <button onClick={() => actions.retry([file.id])}>
              استئناف
            </button>
          )}
        </div>
      ))}

      <button onClick={() => actions.upload()}>
        بدء الكل
      </button>
    </div>
  );
}
```

## تتبع التقدم مع الأجزاء

```tsx
import { useState } from 'react';

function DetailedChunkProgress() {
  const [chunkProgress, setChunkProgress] = useState<Map<string, number[]>>(
    new Map()
  );

  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: createChunkedUploader({
      url: '/api/upload/chunk',
      chunkSize: 1024 * 1024, // أجزاء 1MB للرؤية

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
        <p>أفلت الملفات هنا</p>
      </div>

      {files.map(file => {
        const chunks = chunkProgress.get(file.id) || [];
        const totalChunks = Math.ceil(file.size / (1024 * 1024));

        return (
          <div key={file.id} style={styles.fileCard}>
            <p>{file.name}</p>

            {/* تصور تقدم الأجزاء */}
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
                  title={`الجزء ${i + 1}: ${chunks[i] || 0}%`}
                />
              ))}
            </div>

            <p>الإجمالي: {file.progress}%</p>
          </div>
        );
      })}

      <button onClick={() => actions.upload()}>
        رفع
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

## توصيات حجم الجزء

| حجم الملف | حجم الجزء الموصى |
|-----------|-----------------|
| < 10 MB | لا حاجة للتجزئة |
| 10-100 MB | 5 MB |
| 100 MB - 1 GB | 10 MB |
| > 1 GB | 20-50 MB |

:::tip الأداء
أجزاء أكبر = طلبات أقل، لكن وقت تعافي أطول عند الفشل.
أجزاء أصغر = حمل أكثر، لكن قابلية استئناف أفضل.
:::
