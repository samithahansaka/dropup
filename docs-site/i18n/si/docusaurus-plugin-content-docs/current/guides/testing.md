---
sidebar_position: 3
title: Testing මාර්ගෝපදේශය
description: Dropup භාවිතා කරන components test කිරීම
---

# Testing මාර්ගෝපදේශය

Dropup භාවිතා කරන components test කරන ආකාරය.

## Setup

Testing dependencies install කරන්න:

```bash
npm install -D vitest @testing-library/react @testing-library/user-event jsdom
```

Vitest configure කරන්න:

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

## මූලික Component Test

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
      <p>Images මෙතැනට දමන්න</p>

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
  it('dropzone render වේ', () => {
    render(<Uploader />);
    expect(screen.getByTestId('dropzone')).toBeInTheDocument();
    expect(screen.getByText('Images මෙතැනට දමන්න')).toBeInTheDocument();
  });

  it('file input accept කරයි', async () => {
    const user = userEvent.setup();
    render(<Uploader />);

    const input = screen.getByTestId('file-input');
    const file = new File(['test'], 'test.png', { type: 'image/png' });

    await user.upload(input, file);

    expect(screen.getByTestId('file-item')).toHaveTextContent('test.png');
  });

  it('බහු ගොනු accept කරයි', async () => {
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

## Drag and Drop Testing

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Uploader } from './Uploader';

describe('Drag and Drop', () => {
  it('drag කරන විට drag state පෙන්වයි', () => {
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

  it('file drop හසුරුවයි', () => {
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

## Validation Testing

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

describe('Validation', () => {
  it('වැරදි ගොනු වර්ගය reject කරයි', async () => {
    const user = userEvent.setup();
    render(<ValidatedUploader />);

    const input = screen.getByTestId('file-input');
    const file = new File(['test'], 'document.pdf', { type: 'application/pdf' });

    await user.upload(input, file);

    expect(screen.getByTestId('error-list')).toBeInTheDocument();
  });

  it('ප්‍රමාණ සීමාවට වඩා විශාල ගොනු reject කරයි', async () => {
    const user = userEvent.setup();
    render(<ValidatedUploader />);

    const input = screen.getByTestId('file-input');
    // 2MB ගොනුවක් සාදන්න (1MB සීමාවට වඩා වැඩි)
    const content = new Array(2 * 1024 * 1024).fill('a').join('');
    const file = new File([content], 'large.png', { type: 'image/png' });

    await user.upload(input, file);

    expect(screen.getByTestId('error-list')).toBeInTheDocument();
  });
});
```

## Upload Testing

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
          {file.status === 'uploading' && `උඩුගත වෙමින්: ${file.progress}%`}
          {file.status === 'complete' && 'සම්පූර්ණයි!'}
          {file.status === 'error' && `දෝෂය: ${file.error?.message}`}
        </div>
      ))}

      <button
        onClick={() => actions.upload()}
        disabled={state.isUploading}
        data-testid="upload-btn"
      >
        Upload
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

// fetch mock කරන්න
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('Upload', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('ගොනු සාර්ථකව upload කරයි', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ url: 'https://example.com/file.png' }),
    });

    const user = userEvent.setup();
    render(<UploadingComponent />);

    // ගොනුව එකතු කරන්න
    const input = screen.getByTestId('file-input');
    const file = new File(['test'], 'test.png', { type: 'image/png' });
    await user.upload(input, file);

    // Upload click කරන්න
    await user.click(screen.getByTestId('upload-btn'));

    // සම්පූර්ණ වීමට රැඳී සිටින්න
    await waitFor(() => {
      expect(screen.getByTestId('file-status')).toHaveTextContent('සම්පූර්ණයි!');
    });

    expect(mockFetch).toHaveBeenCalledWith('/api/upload', expect.anything());
  });

  it('upload දෝෂ හසුරුවයි', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'));

    const user = userEvent.setup();
    render(<UploadingComponent />);

    const input = screen.getByTestId('file-input');
    await user.upload(input, new File(['test'], 'test.png', { type: 'image/png' }));

    await user.click(screen.getByTestId('upload-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('file-status')).toHaveTextContent('දෝෂය');
    });
  });
});
```

## useDropup Mock කිරීම

Isolated unit tests සඳහා:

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
// Tests වල භාවිතය
import { vi } from 'vitest';
import { useDropup } from '@samithahansaka/dropup';

vi.mock('@samithahansaka/dropup');

const mockUseDropup = vi.mocked(useDropup);

describe('Mocked hook සමඟ', () => {
  it('ගොනු සමඟ render වේ', () => {
    mockUseDropup.mockReturnValue({
      files: [
        { id: '1', name: 'test.png', status: 'idle', progress: 0, size: 1000, type: 'image/png' },
      ],
      // ... අනෙකුත් අගයන්
    });

    render(<Uploader />);
    expect(screen.getByText('test.png')).toBeInTheDocument();
  });
});
```

## MSW සමඟ Testing

යථාර්ථවාදී API testing සඳහා Mock Service Worker භාවිතා කරන්න:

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
      { error: 'Upload අසාර්ථකයි' },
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

## Playwright සමඟ E2E Testing

```typescript
// e2e/upload.spec.ts
import { test, expect } from '@playwright/test';

test.describe('File Upload', () => {
  test('ගොනුවක් upload කරයි', async ({ page }) => {
    await page.goto('/upload');

    // File input ලබා ගන්න
    const fileInput = page.locator('input[type="file"]');

    // ගොනුව upload කරන්න
    await fileInput.setInputFiles({
      name: 'test.png',
      mimeType: 'image/png',
      buffer: Buffer.from('fake image content'),
    });

    // ගොනුව ලැයිස්තුවේ දිස්වන බව සත්‍යාපනය කරන්න
    await expect(page.locator('text=test.png')).toBeVisible();

    // Upload button click කරන්න
    await page.click('button:has-text("Upload")');

    // සාර්ථකත්වය බලා සිටින්න
    await expect(page.locator('text=Done')).toBeVisible();
  });

  test('drag and drop upload', async ({ page }) => {
    await page.goto('/upload');

    const dropzone = page.locator('[data-testid="dropzone"]');

    // File data සාදන්න
    const buffer = Buffer.from('test content');

    // Drag and drop simulate කරන්න
    const dataTransfer = await page.evaluateHandle(() => new DataTransfer());

    await page.dispatchEvent('[data-testid="dropzone"]', 'drop', {
      dataTransfer,
    });

    // ගොනුව එකතු වූ බව සත්‍යාපනය කරන්න
    await expect(page.locator('[data-testid="file-item"]')).toBeVisible();
  });
});
```

## හොඳම පරිචයන්

1. **Implementation නොව behavior test කරන්න** - Users දකින සහ කරන දේ කෙරෙහි අවධානය යොමු කරන්න
2. **විශ්වසනීයත්වය සඳහා data-testid භාවිතා කරන්න** - CSS classes මගින් test කිරීම වළක්වන්න
3. **Network requests mock කරන්න** - API calls සඳහා MSW හෝ vi.mock භාවිතා කරන්න
4. **Edge cases test කරන්න** - Empty states, errors, විශාල ගොනු
5. **Accessibility test කරන්න** - Keyboard navigation, screen readers
