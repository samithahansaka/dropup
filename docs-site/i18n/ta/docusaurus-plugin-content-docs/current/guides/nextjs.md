---
sidebar_position: 1
title: Next.js ஒருங்கிணைப்பு
description: Next.js உடன் Dropup ஐப் பயன்படுத்துதல்
---

# Next.js ஒருங்கிணைப்பு

App Router மற்றும் Server Components உட்பட Next.js உடன் Dropup முழுமையாக இணக்கமானது.

## நிறுவல்

```bash
npm install @samithahansaka/dropup
```

## அடிப்படை அமைப்பு

Dropup ஒரு கிளையன்ட்-பக்க நூலகமாகும், எனவே `'use client'` உத்தரவைப் பயன்படுத்தவும்:

```tsx
// components/FileUploader.tsx
'use client';

import { useDropup } from '@samithahansaka/dropup';

export function FileUploader() {
  const { files, getDropProps, getInputProps } = useDropup();

  return (
    <div {...getDropProps()} className="dropzone">
      <input {...getInputProps()} />
      <p>கோப்புகளை இங்கே விடுங்கள்</p>

      <ul>
        {files.map(file => (
          <li key={file.id}>{file.name}</li>
        ))}
      </ul>
    </div>
  );
}
```

```tsx
// app/upload/page.tsx
import { FileUploader } from '@/components/FileUploader';

export default function UploadPage() {
  return (
    <main>
      <h1>கோப்புகளைப் பதிவேற்றவும்</h1>
      <FileUploader />
    </main>
  );
}
```

## பதிவேற்றங்களுக்கான API Route

### App Router (Route Handlers)

```typescript
// app/api/upload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get('file') as File;

  if (!file) {
    return NextResponse.json(
      { error: 'கோப்பு வழங்கப்படவில்லை' },
      { status: 400 }
    );
  }

  // uploads கோப்புறை இல்லையென்றால் உருவாக்கவும்
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  await mkdir(uploadsDir, { recursive: true });

  // கோப்பைச் சேமிக்கவும்
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const filename = `${Date.now()}-${file.name}`;
  const filepath = path.join(uploadsDir, filename);

  await writeFile(filepath, buffer);

  return NextResponse.json({
    url: `/uploads/${filename}`,
    name: file.name,
    size: file.size,
  });
}

// உடல் அளவு வரம்பை கட்டமைக்கவும்
export const config = {
  api: {
    bodyParser: false,
  },
};
```

### Pages Router (API Routes)

```typescript
// pages/api/upload.ts
import type { NextApiRequest, NextApiResponse } from 'next';
import formidable from 'formidable';
import path from 'path';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'முறை அனுமதிக்கப்படவில்லை' });
  }

  const form = formidable({
    uploadDir: path.join(process.cwd(), 'public', 'uploads'),
    keepExtensions: true,
    filename: (name, ext) => `${Date.now()}-${name}${ext}`,
  });

  form.parse(req, (err, fields, files) => {
    if (err) {
      return res.status(500).json({ error: 'பதிவேற்றம் தோல்வியுற்றது' });
    }

    const file = Array.isArray(files.file) ? files.file[0] : files.file;
    const filename = path.basename(file.filepath);

    res.json({
      url: `/uploads/${filename}`,
    });
  });
}
```

## பதிவேற்றத்துடன் கிளையன்ட் கூறு

```tsx
// components/FullUploader.tsx
'use client';

import { useDropup } from '@samithahansaka/dropup';

export function FullUploader() {
  const {
    files,
    state,
    actions,
    getDropProps,
    getInputProps,
  } = useDropup({
    accept: 'image/*',
    maxSize: 10 * 1024 * 1024,

    upload: {
      url: '/api/upload',
      method: 'POST',
    },

    onUploadComplete: (file) => {
      console.log('பதிவேற்றப்பட்டது:', file.uploadedUrl);
    },
  });

  return (
    <div className="space-y-4">
      <div
        {...getDropProps()}
        className={`
          border-2 border-dashed rounded-lg p-8 text-center
          transition-colors cursor-pointer
          ${state.isDragAccept ? 'border-green-500 bg-green-50' : ''}
          ${state.isDragReject ? 'border-red-500 bg-red-50' : ''}
          ${!state.isDragging ? 'border-gray-300 hover:border-gray-400' : ''}
        `}
      >
        <input {...getInputProps()} />
        <p className="text-gray-600">
          படங்களை இங்கே விடுங்கள் அல்லது தேர்ந்தெடுக்க கிளிக் செய்யவும்
        </p>
      </div>

      {/* கோப்பு பட்டியல் */}
      <div className="space-y-2">
        {files.map(file => (
          <div
            key={file.id}
            className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg"
          >
            {file.preview && (
              <img
                src={file.preview}
                alt=""
                className="w-12 h-12 object-cover rounded"
              />
            )}
            <div className="flex-1">
              <p className="font-medium">{file.name}</p>
              {file.status === 'uploading' && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${file.progress}%` }}
                  />
                </div>
              )}
            </div>
            <button
              onClick={() => actions.remove(file.id)}
              className="text-red-500 hover:text-red-700"
            >
              நீக்கு
            </button>
          </div>
        ))}
      </div>

      {/* பதிவேற்று பொத்தான் */}
      <button
        onClick={() => actions.upload()}
        disabled={state.isUploading || files.length === 0}
        className={`
          w-full py-3 rounded-lg font-medium
          ${state.isUploading || files.length === 0
            ? 'bg-gray-300 cursor-not-allowed'
            : 'bg-blue-600 text-white hover:bg-blue-700'}
        `}
      >
        {state.isUploading
          ? `பதிவேறுகிறது... ${state.progress}%`
          : 'அனைத்தையும் பதிவேற்று'}
      </button>
    </div>
  );
}
```

## Next.js உடன் S3 Presigned URL

### API Route

```typescript
// app/api/s3/presign/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export async function POST(request: NextRequest) {
  const { filename, contentType } = await request.json();
  const key = `uploads/${Date.now()}-${filename}`;

  const command = new PutObjectCommand({
    Bucket: process.env.S3_BUCKET!,
    Key: key,
    ContentType: contentType,
  });

  const url = await getSignedUrl(s3, command, { expiresIn: 3600 });

  return NextResponse.json({
    url,
    key,
    publicUrl: `https://${process.env.S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`,
  });
}
```

### கிளையன்ட் கூறு

```tsx
// components/S3Uploader.tsx
'use client';

import { useDropup } from '@samithahansaka/dropup';
import { createS3Uploader } from '@samithahansaka/dropup/cloud/s3';

export function S3Uploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    upload: createS3Uploader({
      getPresignedUrl: async (file) => {
        const response = await fetch('/api/s3/presign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: file.name,
            contentType: file.type,
          }),
        });
        return response.json();
      },
    }),
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>S3 க்கு பதிவேற்றவும்</p>
    </div>
  );
}
```

## Server Actions (Next.js 14+)

```tsx
// app/actions.ts
'use server';

import { writeFile } from 'fs/promises';
import path from 'path';

export async function uploadFile(formData: FormData) {
  const file = formData.get('file') as File;

  if (!file) {
    throw new Error('கோப்பு வழங்கப்படவில்லை');
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const filename = `${Date.now()}-${file.name}`;
  const filepath = path.join(process.cwd(), 'public', 'uploads', filename);

  await writeFile(filepath, buffer);

  return {
    url: `/uploads/${filename}`,
  };
}
```

```tsx
// components/ServerActionUploader.tsx
'use client';

import { useDropup } from '@samithahansaka/dropup';
import { uploadFile } from '@/app/actions';

export function ServerActionUploader() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: async (file, options) => {
      const formData = new FormData();
      formData.append('file', file.file);

      const result = await uploadFile(formData);

      return { url: result.url };
    },
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>Server Actions மூலம் பதிவேற்றவும்</p>
    </div>
  );
}
```

## சூழல் மாறிகள்

```env
# .env.local
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
S3_BUCKET=your-bucket-name
```

## SSR கருத்தில் கொள்ளவேண்டியவை

Dropup SSR-பாதுகாப்பானது. உலாவி API கள் கிடைக்கும்போது மட்டுமே பயன்படுத்துகிறது:

```tsx
// இது SSR உடன் நன்றாக வேலை செய்கிறது
'use client';

import { useDropup } from '@samithahansaka/dropup';

export function Uploader() {
  // ஹூக் கிளையன்ட்-பக்கத்தில் மட்டுமே இயங்குகிறது
  const { files } = useDropup();
  // ...
}
```

## TypeScript கட்டமைப்பு

Next.js உடன் முழு வகை ஆதரவுக்கு:

```json
// tsconfig.json
{
  "compilerOptions": {
    "moduleResolution": "bundler",
    "strict": true
  }
}
```

## பதிவேற்ற வழிகளுக்கான Middleware

```typescript
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // பதிவேற்ற வழிகளுக்கு அங்கீகார சரிபார்ப்பு சேர்க்கவும்
  if (request.nextUrl.pathname.startsWith('/api/upload')) {
    const token = request.headers.get('authorization');

    if (!token) {
      return NextResponse.json(
        { error: 'அங்கீகரிக்கப்படவில்லை' },
        { status: 401 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/api/upload/:path*',
};
```
