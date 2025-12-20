---
sidebar_position: 1
title: useDropup フック
description: useDropupフックの完全なAPIリファレンス
---

# useDropup フック

ドラッグ&ドロップサポート付きのファイルアップロード用のメインフック。

## インポート

```tsx
import { useDropup } from '@samithahansaka/dropup';
```

## 基本的な使い方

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

## パラメータ

### `options` (オプション)

詳細については[Options](/docs/api/options)を参照してください。

```tsx
interface UseDropupOptions {
  // 検証
  accept?: string | string[];
  maxSize?: number;
  minSize?: number;
  maxFiles?: number;
  maxWidth?: number;
  maxHeight?: number;
  minWidth?: number;
  minHeight?: number;
  customRules?: ValidationRule[];

  // 動作
  multiple?: boolean;
  disabled?: boolean;
  autoUpload?: boolean;
  generatePreviews?: boolean;

  // アップロード設定
  upload?: UploadConfig | CustomUploader;

  // コールバック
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

## 戻り値

詳細については[Return Values](/docs/api/return-values)を参照してください。

```tsx
interface UseDropupReturn {
  // 状態
  files: DropupFile[];
  state: DropupState;

  // アクション
  actions: DropupActions;

  // Props ゲッター
  getDropProps: <E extends HTMLElement>(props?: HTMLAttributes<E>) => DropZoneProps<E>;
  getInputProps: (props?: InputHTMLAttributes) => InputProps;

  // ユーティリティ
  openFileDialog: () => void;
}
```

## クイックリファレンス

### Files配列

```tsx
const { files } = useDropup();

// 各ファイルには以下が含まれます:
files[0].id          // 一意のID
files[0].file        // 元のFileオブジェクト
files[0].name        // ファイル名
files[0].size        // バイト単位のサイズ
files[0].type        // MIMEタイプ
files[0].preview     // プレビューURL（画像）
files[0].status      // 'idle' | 'uploading' | 'complete' | 'error'
files[0].progress    // 0-100
files[0].uploadedUrl // アップロード後のURL
files[0].error       // 失敗時のエラー
```

### Stateオブジェクト

```tsx
const { state } = useDropup();

state.isDragging     // ファイルがドラッグされている
state.isDragAccept   // ドラッグされたファイルが有効
state.isDragReject   // ドラッグされたファイルが無効
state.isUploading    // いずれかのファイルがアップロード中
state.progress       // 全体の進捗 0-100
state.status         // 'idle' | 'uploading' | 'complete' | 'error'
```

### Actionsオブジェクト

```tsx
const { actions } = useDropup();

actions.upload(fileIds?)     // アップロードを開始
actions.cancel(fileId?)      // アップロードをキャンセル
actions.remove(fileId)       // ファイルを削除
actions.reset()              // すべてをクリア
actions.retry(fileIds?)      // 失敗したものを再試行
actions.addFiles(files)      // プログラムでファイルを追加
actions.updateFileMeta(id, meta)  // メタデータを更新
```

### Props ゲッター

```tsx
const { getDropProps, getInputProps } = useDropup();

// ドロップゾーンに適用
<div {...getDropProps()}>
  <input {...getInputProps()} />
  ここにドロップ
</div>

// カスタムpropsと共に
<div {...getDropProps({ className: 'my-dropzone', onClick: handleClick })}>
  ...
</div>
```

## 例

### 最小限の例

```tsx
function Uploader() {
  const { files, getDropProps, getInputProps } = useDropup();

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>ここにファイルをドロップ</p>
      <ul>
        {files.map(f => <li key={f.id}>{f.name}</li>)}
      </ul>
    </div>
  );
}
```

### アップロード付き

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
        <p>ここにファイルをドロップ</p>
      </div>

      {files.map(f => (
        <div key={f.id}>
          {f.name} - {f.status}
          {f.status === 'uploading' && ` ${f.progress}%`}
        </div>
      ))}

      <button onClick={() => actions.upload()}>すべてアップロード</button>
    </div>
  );
}
```

### すべてのオプション付き

```tsx
function FullFeaturedUploader() {
  const {
    files,
    state,
    actions,
    getDropProps,
    getInputProps,
  } = useDropup({
    // 検証
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,
    maxFiles: 5,

    // 動作
    multiple: true,
    autoUpload: true,
    generatePreviews: true,

    // アップロード
    upload: {
      url: '/api/upload',
      method: 'POST',
    },

    // コールバック
    onFilesAdded: (files) => console.log('追加:', files),
    onUploadComplete: (file) => console.log('完了:', file.uploadedUrl),
    onUploadError: (file, err) => console.error('エラー:', err),
    onAllComplete: () => console.log('すべてのアップロードが完了しました！'),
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
        <p>ここに画像をドロップ（最大5個、各10MB）</p>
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

      {state.isUploading && <p>アップロード中... {state.progress}%</p>}
    </div>
  );
}
```
