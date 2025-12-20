---
sidebar_position: 3
title: टेस्टिंग गाइड
description: Dropup का उपयोग करने वाले कंपोनेंट्स का परीक्षण
---

# टेस्टिंग गाइड

Dropup का उपयोग करने वाले कंपोनेंट्स का परीक्षण कैसे करें।

## सेटअप

टेस्टिंग डिपेंडेंसी इंस्टॉल करें:

```bash
npm install -D vitest @testing-library/react @testing-library/user-event jsdom
```

Vitest कॉन्फ़िगर करें:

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

## बुनियादी कंपोनेंट टेस्ट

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
      <p>यहाँ छवियाँ ड्रॉप करें</p>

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
  it('renders dropzone', () => {
    render(<Uploader />);
    expect(screen.getByTestId('dropzone')).toBeInTheDocument();
    expect(screen.getByText('यहाँ छवियाँ ड्रॉप करें')).toBeInTheDocument();
  });

  it('accepts file input', async () => {
    const user = userEvent.setup();
    render(<Uploader />);

    const input = screen.getByTestId('file-input');
    const file = new File(['test'], 'test.png', { type: 'image/png' });

    await user.upload(input, file);

    expect(screen.getByTestId('file-item')).toHaveTextContent('test.png');
  });

  it('accepts multiple files', async () => {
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

## Drag and Drop का परीक्षण

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Uploader } from './Uploader';

describe('Drag and Drop', () => {
  it('shows drag state when dragging over', () => {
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

  it('handles file drop', () => {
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

## सत्यापन का परीक्षण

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
  it('rejects wrong file type', async () => {
    const user = userEvent.setup();
    render(<ValidatedUploader />);

    const input = screen.getByTestId('file-input');
    const file = new File(['test'], 'document.pdf', { type: 'application/pdf' });

    await user.upload(input, file);

    expect(screen.getByTestId('error-list')).toBeInTheDocument();
  });

  it('rejects files over size limit', async () => {
    const user = userEvent.setup();
    render(<ValidatedUploader />);

    const input = screen.getByTestId('file-input');
    // 2MB फ़ाइल बनाएं (1MB सीमा से अधिक)
    const content = new Array(2 * 1024 * 1024).fill('a').join('');
    const file = new File([content], 'large.png', { type: 'image/png' });

    await user.upload(input, file);

    expect(screen.getByTestId('error-list')).toBeInTheDocument();
  });
});
```

## अपलोड का परीक्षण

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
          {file.status === 'uploading' && `अपलोड हो रहा है: ${file.progress}%`}
          {file.status === 'complete' && 'पूर्ण!'}
          {file.status === 'error' && `त्रुटि: ${file.error?.message}`}
        </div>
      ))}

      <button
        onClick={() => actions.upload()}
        disabled={state.isUploading}
        data-testid="upload-btn"
      >
        अपलोड करें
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

// fetch को Mock करें
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('Upload', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('uploads files successfully', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ url: 'https://example.com/file.png' }),
    });

    const user = userEvent.setup();
    render(<UploadingComponent />);

    // फ़ाइल जोड़ें
    const input = screen.getByTestId('file-input');
    const file = new File(['test'], 'test.png', { type: 'image/png' });
    await user.upload(input, file);

    // अपलोड क्लिक करें
    await user.click(screen.getByTestId('upload-btn'));

    // पूर्णता की प्रतीक्षा करें
    await waitFor(() => {
      expect(screen.getByTestId('file-status')).toHaveTextContent('पूर्ण!');
    });

    expect(mockFetch).toHaveBeenCalledWith('/api/upload', expect.anything());
  });

  it('handles upload error', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'));

    const user = userEvent.setup();
    render(<UploadingComponent />);

    const input = screen.getByTestId('file-input');
    await user.upload(input, new File(['test'], 'test.png', { type: 'image/png' }));

    await user.click(screen.getByTestId('upload-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('file-status')).toHaveTextContent('त्रुटि');
    });
  });
});
```

## useDropup को Mocking करना

अलग यूनिट टेस्ट के लिए:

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
// टेस्ट में उपयोग
import { vi } from 'vitest';
import { useDropup } from '@samithahansaka/dropup';

vi.mock('@samithahansaka/dropup');

const mockUseDropup = vi.mocked(useDropup);

describe('With mocked hook', () => {
  it('renders with files', () => {
    mockUseDropup.mockReturnValue({
      files: [
        { id: '1', name: 'test.png', status: 'idle', progress: 0, size: 1000, type: 'image/png' },
      ],
      // ... अन्य मान
    });

    render(<Uploader />);
    expect(screen.getByText('test.png')).toBeInTheDocument();
  });
});
```

## MSW के साथ टेस्टिंग

वास्तविक API टेस्टिंग के लिए Mock Service Worker का उपयोग करें:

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
      { error: 'अपलोड विफल रहा' },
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

## Playwright के साथ E2E टेस्टिंग

```typescript
// e2e/upload.spec.ts
import { test, expect } from '@playwright/test';

test.describe('File Upload', () => {
  test('uploads a file', async ({ page }) => {
    await page.goto('/upload');

    // फ़ाइल input प्राप्त करें
    const fileInput = page.locator('input[type="file"]');

    // फ़ाइल अपलोड करें
    await fileInput.setInputFiles({
      name: 'test.png',
      mimeType: 'image/png',
      buffer: Buffer.from('fake image content'),
    });

    // सत्यापित करें कि फ़ाइल सूची में दिखाई देती है
    await expect(page.locator('text=test.png')).toBeVisible();

    // अपलोड बटन पर क्लिक करें
    await page.click('button:has-text("अपलोड करें")');

    // सफलता की प्रतीक्षा करें
    await expect(page.locator('text=पूर्ण')).toBeVisible();
  });

  test('drag and drop upload', async ({ page }) => {
    await page.goto('/upload');

    const dropzone = page.locator('[data-testid="dropzone"]');

    // फ़ाइल डेटा बनाएं
    const buffer = Buffer.from('test content');

    // Drag and drop का अनुकरण करें
    const dataTransfer = await page.evaluateHandle(() => new DataTransfer());

    await page.dispatchEvent('[data-testid="dropzone"]', 'drop', {
      dataTransfer,
    });

    // सत्यापित करें कि फ़ाइल जोड़ी गई
    await expect(page.locator('[data-testid="file-item"]')).toBeVisible();
  });
});
```

## सर्वोत्तम अभ्यास

1. **व्यवहार का परीक्षण करें, कार्यान्वयन का नहीं** - उपयोगकर्ता जो देखते और करते हैं उस पर ध्यान दें
2. **विश्वसनीयता के लिए data-testid का उपयोग करें** - CSS classes द्वारा परीक्षण से बचें
3. **नेटवर्क अनुरोधों को Mock करें** - API कॉल के लिए MSW या vi.mock का उपयोग करें
4. **edge cases का परीक्षण करें** - खाली states, त्रुटियाँ, बड़ी फ़ाइलें
5. **पहुँच का परीक्षण करें** - कीबोर्ड नेविगेशन, स्क्रीन रीडर्स
