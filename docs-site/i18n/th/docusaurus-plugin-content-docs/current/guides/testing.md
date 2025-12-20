---
sidebar_position: 3
title: คู่มือการทดสอบ
description: การทดสอบ components ที่ใช้ Dropup
---

# คู่มือการทดสอบ

วิธีการทดสอบ components ที่ใช้ Dropup

## การตั้งค่า

ติดตั้ง dependencies สำหรับการทดสอบ:

```bash
npm install -D vitest @testing-library/react @testing-library/user-event jsdom
```

กำหนดค่า Vitest:

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
});
```

```typescript
// src/test/setup.ts
import '@testing-library/jest-dom';
```

## การทดสอบ Component พื้นฐาน

```tsx
// components/Uploader.tsx
import { useDropup } from '@samithahansaka/dropup';

export function Uploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
  });

  return (
    <div {...getDropProps()} data-testid="dropzone">
      <input {...getInputProps()} data-testid="file-input" />
      <p>วางรูปภาพที่นี่</p>

      <ul data-testid="file-list">
        {files.map(file => (
          <li key={file.id} data-testid="file-item">
            {file.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

```tsx
// components/Uploader.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { Uploader } from './Uploader';

describe('Uploader', () => {
  it('แสดง dropzone', () => {
    render(<Uploader />);
    expect(screen.getByTestId('dropzone')).toBeInTheDocument();
    expect(screen.getByText('วางรูปภาพที่นี่')).toBeInTheDocument();
  });

  it('รับ file input', async () => {
    const user = userEvent.setup();
    render(<Uploader />);

    const input = screen.getByTestId('file-input');
    const file = new File(['test'], 'test.png', { type: 'image/png' });

    await user.upload(input, file);

    expect(screen.getByTestId('file-item')).toHaveTextContent('test.png');
  });

  it('รับหลายไฟล์', async () => {
    const user = userEvent.setup();
    render(<Uploader />);

    const input = screen.getByTestId('file-input');
    const files = [
      new File(['test1'], 'photo1.png', { type: 'image/png' }),
      new File(['test2'], 'photo2.png', { type: 'image/png' }),
    ];

    await user.upload(input, files);

    const items = screen.getAllByTestId('file-item');
    expect(items).toHaveLength(2);
  });
});
```

## การทดสอบลากและวาง

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Uploader } from './Uploader';

describe('ลากและวาง', () => {
  it('แสดงสถานะลากเมื่อลากเข้ามา', () => {
    render(<Uploader />);

    const dropzone = screen.getByTestId('dropzone');

    fireEvent.dragEnter(dropzone, {
      dataTransfer: {
        types: ['Files'],
        items: [{ kind: 'file' }],
      },
    });

    expect(dropzone).toHaveAttribute('data-dragging', 'true');
  });

  it('จัดการการวางไฟล์', () => {
    render(<Uploader />);

    const dropzone = screen.getByTestId('dropzone');
    const file = new File(['test'], 'dropped.png', { type: 'image/png' });

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [file],
        types: ['Files'],
      },
    });

    expect(screen.getByText('dropped.png')).toBeInTheDocument();
  });
});
```

## การทดสอบการตรวจสอบ

```tsx
// components/ValidatedUploader.tsx
import { useDropup } from '@samithahansaka/dropup';
import { useState } from 'react';

export function ValidatedUploader() {
  const [errors, setErrors] = useState<string[]>([]);

  const { files, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    maxSize: 1024 * 1024, // 1MB

    onValidationError: (validationErrors) => {
      const messages = validationErrors.flatMap(e => e.errors);
      setErrors(messages);
    },
  });

  return (
    <div {...getDropProps()} data-testid="dropzone">
      <input {...getInputProps()} data-testid="file-input" />

      {errors.length > 0 && (
        <ul data-testid="error-list">
          {errors.map((error, i) => (
            <li key={i} data-testid="error-item">{error}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

```tsx
// components/ValidatedUploader.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { ValidatedUploader } from './ValidatedUploader';

describe('การตรวจสอบ', () => {
  it('ปฏิเสธประเภทไฟล์ที่ไม่ถูกต้อง', async () => {
    const user = userEvent.setup();
    render(<ValidatedUploader />);

    const input = screen.getByTestId('file-input');
    const file = new File(['test'], 'document.pdf', { type: 'application/pdf' });

    await user.upload(input, file);

    expect(screen.getByTestId('error-list')).toBeInTheDocument();
  });

  it('ปฏิเสธไฟล์ที่เกินขีดจำกัดขนาด', async () => {
    const user = userEvent.setup();
    render(<ValidatedUploader />);

    const input = screen.getByTestId('file-input');
    // สร้างไฟล์ 2MB (เกินขีดจำกัด 1MB)
    const content = new Array(2 * 1024 * 1024).fill('a').join('');
    const file = new File([content], 'large.png', { type: 'image/png' });

    await user.upload(input, file);

    expect(screen.getByTestId('error-list')).toBeInTheDocument();
  });
});
```

## การทดสอบการอัปโหลด

```tsx
// components/UploadingComponent.tsx
import { useDropup } from '@samithahansaka/dropup';

export function UploadingComponent() {
  const { files, actions, state, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },
  });

  return (
    <div {...getDropProps()} data-testid="dropzone">
      <input {...getInputProps()} data-testid="file-input" />

      {files.map(file => (
        <div key={file.id} data-testid="file-status">
          {file.status === 'uploading' && `กำลังอัปโหลด: ${file.progress}%`}
          {file.status === 'complete' && 'เสร็จแล้ว!'}
          {file.status === 'error' && `ข้อผิดพลาด: ${file.error?.message}`}
        </div>
      ))}

      <button
        onClick={() => actions.upload()}
        disabled={state.isUploading}
        data-testid="upload-btn"
      >
        อัปโหลด
      </button>
    </div>
  );
}
```

```tsx
// components/UploadingComponent.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UploadingComponent } from './UploadingComponent';

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('การอัปโหลด', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('อัปโหลดไฟล์สำเร็จ', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ url: 'https://example.com/file.png' }),
    });

    const user = userEvent.setup();
    render(<UploadingComponent />);

    // เพิ่มไฟล์
    const input = screen.getByTestId('file-input');
    const file = new File(['test'], 'test.png', { type: 'image/png' });
    await user.upload(input, file);

    // คลิกอัปโหลด
    await user.click(screen.getByTestId('upload-btn'));

    // รอให้เสร็จ
    await waitFor(() => {
      expect(screen.getByTestId('file-status')).toHaveTextContent('เสร็จแล้ว!');
    });

    expect(mockFetch).toHaveBeenCalledWith('/api/upload', expect.anything());
  });

  it('จัดการข้อผิดพลาดการอัปโหลด', async () => {
    mockFetch.mockRejectedValue(new Error('ข้อผิดพลาดเครือข่าย'));

    const user = userEvent.setup();
    render(<UploadingComponent />);

    const input = screen.getByTestId('file-input');
    await user.upload(input, new File(['test'], 'test.png', { type: 'image/png' }));

    await user.click(screen.getByTestId('upload-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('file-status')).toHaveTextContent('ข้อผิดพลาด');
    });
  });
});
```

## การ Mock useDropup

สำหรับ unit tests ที่แยกออกมา:

```tsx
// __mocks__/@samithahansaka/dropup.ts
import { vi } from 'vitest';

export const useDropup = vi.fn(() => ({
  files: [],
  state: {
    isDragging: false,
    isDragAccept: false,
    isDragReject: false,
    isUploading: false,
    progress: 0,
    status: 'idle',
  },
  actions: {
    upload: vi.fn(),
    cancel: vi.fn(),
    remove: vi.fn(),
    reset: vi.fn(),
    retry: vi.fn(),
    addFiles: vi.fn(),
    updateFileMeta: vi.fn(),
  },
  getDropProps: vi.fn(() => ({})),
  getInputProps: vi.fn(() => ({ type: 'file' })),
  openFileDialog: vi.fn(),
}));
```

```tsx
// การใช้งานในการทดสอบ
import { vi } from 'vitest';
import { useDropup } from '@samithahansaka/dropup';

vi.mock('@samithahansaka/dropup');

const mockUseDropup = vi.mocked(useDropup);

describe('กับ hook ที่ถูก mock', () => {
  it('แสดงผลพร้อมไฟล์', () => {
    mockUseDropup.mockReturnValue({
      files: [
        { id: '1', name: 'test.png', status: 'idle', progress: 0, size: 1000, type: 'image/png' },
      ],
      // ... ค่าอื่นๆ
    });

    render(<Uploader />);
    expect(screen.getByText('test.png')).toBeInTheDocument();
  });
});
```

## การทดสอบด้วย MSW

ใช้ Mock Service Worker สำหรับการทดสอบ API ที่สมจริง:

```typescript
// src/test/handlers.ts
import { http, HttpResponse } from 'msw';

export const handlers = [
  http.post('/api/upload', async ({ request }) => {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    return HttpResponse.json({
      url: `https://example.com/uploads/${file.name}`,
    });
  }),

  http.post('/api/upload-error', () => {
    return HttpResponse.json(
      { error: 'อัปโหลดล้มเหลว' },
      { status: 500 }
    );
  }),
];
```

```typescript
// src/test/setup.ts
import { setupServer } from 'msw/node';
import { handlers } from './handlers';

export const server = setupServer(...handlers);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

## การทดสอบ E2E ด้วย Playwright

```typescript
// e2e/upload.spec.ts
import { test, expect } from '@playwright/test';

test.describe('การอัปโหลดไฟล์', () => {
  test('อัปโหลดไฟล์', async ({ page }) => {
    await page.goto('/upload');

    // หา file input
    const fileInput = page.locator('input[type="file"]');

    // อัปโหลดไฟล์
    await fileInput.setInputFiles({
      name: 'test.png',
      mimeType: 'image/png',
      buffer: Buffer.from('fake image content'),
    });

    // ตรวจสอบว่าไฟล์ปรากฏในรายการ
    await expect(page.locator('text=test.png')).toBeVisible();

    // คลิกปุ่มอัปโหลด
    await page.click('button:has-text("อัปโหลด")');

    // รอสำเร็จ
    await expect(page.locator('text=เสร็จ')).toBeVisible();
  });

  test('อัปโหลดด้วยการลากและวาง', async ({ page }) => {
    await page.goto('/upload');

    const dropzone = page.locator('[data-testid="dropzone"]');

    // สร้างข้อมูลไฟล์
    const buffer = Buffer.from('test content');

    // จำลองการลากและวาง
    const dataTransfer = await page.evaluateHandle(() => new DataTransfer());

    await page.dispatchEvent('[data-testid="dropzone"]', 'drop', {
      dataTransfer,
    });

    // ตรวจสอบว่าไฟล์ถูกเพิ่ม
    await expect(page.locator('[data-testid="file-item"]')).toBeVisible();
  });
});
```

## แนวทางปฏิบัติที่ดี

1. **ทดสอบพฤติกรรม ไม่ใช่การ implementation** - มุ่งเน้นที่สิ่งที่ผู้ใช้เห็นและทำ
2. **ใช้ data-testid เพื่อความน่าเชื่อถือ** - หลีกเลี่ยงการทดสอบด้วย CSS classes
3. **Mock network requests** - ใช้ MSW หรือ vi.mock สำหรับ API calls
4. **ทดสอบ edge cases** - สถานะว่าง, ข้อผิดพลาด, ไฟล์ขนาดใหญ่
5. **ทดสอบ accessibility** - การนำทางด้วยคีย์บอร์ด, screen readers
