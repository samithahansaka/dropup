---
sidebar_position: 3
title: 分块上传
description: 将大文件分块上传
---

# 分块上传

通过将大文件拆分成小块来上传。这可以实现：

- 上传超过服务器限制的大文件
- 网络故障后可恢复上传
- 更好的进度追踪
- 减少内存使用

## 基础分块上传

```tsx
import { useDropup, createChunkedUploader } from '@samithahansaka/dropup';

function ChunkedUploader() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    upload: createChunkedUploader({
      url: '/api/upload/chunk',
      chunkSize: 5 * 1024 * 1024, // 5MB 分块
    }),
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>拖放大文件到此处 - 将会分块上传</p>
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
        上传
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

## 分块上传选项

```tsx
createChunkedUploader({
  // 必填
  url: '/api/upload/chunk',

  // 可选设置
  chunkSize: 5 * 1024 * 1024,  // 5MB（默认）
  concurrency: 3,              // 并行分块数（默认：1）
  retries: 3,                  // 重试失败分块次数（默认：3）

  // 所有分块请求的请求头
  headers: {
    'Authorization': 'Bearer token',
  },

  // 自定义分块元数据
  getChunkMeta: (file, chunkIndex, totalChunks) => ({
    fileId: file.id,
    fileName: file.name,
    chunkIndex,
    totalChunks,
  }),
});
```

## 服务端处理

您的服务器需要处理分块上传并重新组装它们。

### 示例：Node.js/Express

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

  // 存储分块信息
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

  // 检查是否收到所有分块
  if (state.chunks.length === state.totalChunks) {
    // 按索引排序分块
    state.chunks.sort((a, b) => a.index - b.index);

    // 合并分块
    const finalPath = path.join('uploads', fileName);
    const writeStream = fs.createWriteStream(finalPath);

    for (const chunk of state.chunks) {
      const data = fs.readFileSync(chunk.path);
      writeStream.write(data);
      fs.unlinkSync(chunk.path); // 清理分块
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

## tus 协议

对于健壮的可恢复上传，使用 [tus 协议](https://tus.io/)：

```tsx
import { useDropup } from '@samithahansaka/dropup';
import { createTusUploader } from '@samithahansaka/dropup/tus';

function TusUploader() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    upload: createTusUploader({
      endpoint: 'https://tusd.tusdemo.net/files/',

      // 可选设置
      chunkSize: 5 * 1024 * 1024,
      retryDelays: [0, 1000, 3000, 5000],

      // 服务器元数据
      metadata: {
        filetype: 'file.type',
        filename: 'file.name',
      },

      // 从 localStorage 恢复
      storeFingerprintForResuming: true,
    }),

    onUploadComplete: (file) => {
      console.log('tus 上传完成:', file.uploadedUrl);
    },
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>拖放文件进行可恢复上传</p>
      </div>

      {files.map(file => (
        <div key={file.id} style={styles.fileItem}>
          <span>{file.name}</span>
          <span>{file.progress}%</span>
          <span>{file.status}</span>
        </div>
      ))}

      <button onClick={() => actions.upload()}>
        上传
      </button>
    </div>
  );
}
```

## 暂停和恢复

使用分块上传，您可以暂停和恢复：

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
        <p>拖放文件到此处</p>
      </div>

      {files.map(file => (
        <div key={file.id}>
          <span>{file.name}</span>
          <span>{file.progress}%</span>
          <span>{file.status}</span>

          {file.status === 'uploading' && (
            <button onClick={() => actions.cancel(file.id)}>
              暂停
            </button>
          )}

          {file.status === 'paused' && (
            <button onClick={() => actions.retry([file.id])}>
              恢复
            </button>
          )}
        </div>
      ))}

      <button onClick={() => actions.upload()}>
        全部开始
      </button>
    </div>
  );
}
```

## 分块进度追踪

```tsx
import { useState } from 'react';

function DetailedChunkProgress() {
  const [chunkProgress, setChunkProgress] = useState<Map<string, number[]>>(
    new Map()
  );

  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: createChunkedUploader({
      url: '/api/upload/chunk',
      chunkSize: 1024 * 1024, // 1MB 分块以便可视化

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
        <p>拖放文件到此处</p>
      </div>

      {files.map(file => {
        const chunks = chunkProgress.get(file.id) || [];
        const totalChunks = Math.ceil(file.size / (1024 * 1024));

        return (
          <div key={file.id} style={styles.fileCard}>
            <p>{file.name}</p>

            {/* 分块进度可视化 */}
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
                  title={`分块 ${i + 1}: ${chunks[i] || 0}%`}
                />
              ))}
            </div>

            <p>总进度: {file.progress}%</p>
          </div>
        );
      })}

      <button onClick={() => actions.upload()}>
        上传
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

## 分块大小建议

| 文件大小 | 建议分块大小 |
|-----------|----------------------|
| < 10 MB | 不需要分块 |
| 10-100 MB | 5 MB |
| 100 MB - 1 GB | 10 MB |
| > 1 GB | 20-50 MB |

:::tip 性能提示
更大的分块 = 更少的请求，但失败后恢复时间更长。
更小的分块 = 更多的开销，但可恢复性更好。
:::
