---
sidebar_position: 1
title: क्लाउड स्टोरेज
description: सीधे S3, GCS, Azure, और अधिक पर अपलोड करें
---

# क्लाउड स्टोरेज

अपने सर्वर के माध्यम से प्रॉक्सी किए बिना फ़ाइलों को सीधे क्लाउड स्टोरेज प्रदाताओं पर अपलोड करें।

## Amazon S3

### इंस्टॉलेशन

```bash
npm install @samithahansaka/dropup
```

### बुनियादी उपयोग

```tsx
import { useDropup } from '@samithahansaka/dropup';
import { createS3Uploader } from '@samithahansaka/dropup/cloud/s3';

function S3Uploader() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: createS3Uploader({
      getPresignedUrl: async (file) => {
        // presigned URL प्राप्त करने के लिए अपने बैकएंड को कॉल करें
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

    onUploadComplete: (file) => {
      console.log('S3 पर अपलोड किया गया:', file.uploadedUrl);
    },
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>S3 पर अपलोड करने के लिए फ़ाइलें छोड़ें</p>
    </div>
  );
}
```

### बैकएंड: Presigned URL जेनरेट करें

```javascript
// Node.js / Express उदाहरण
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

app.post('/api/s3/presign', async (req, res) => {
  const { filename, contentType } = req.body;
  const key = `uploads/${Date.now()}-${filename}`;

  const command = new PutObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    ContentType: contentType,
  });

  const url = await getSignedUrl(s3, command, { expiresIn: 3600 });

  res.json({
    url,
    fields: {}, // सरल PUT के लिए, कोई अतिरिक्त फ़ील्ड की आवश्यकता नहीं
  });
});
```

### S3 के साथ POST (Multipart Form)

S3 POST पॉलिसियों के लिए:

```tsx
createS3Uploader({
  getPresignedUrl: async (file) => {
    const response = await fetch('/api/s3/presign-post', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type,
      }),
    });

    const { url, fields } = await response.json();

    return {
      url,      // S3 bucket URL
      fields,   // फॉर्म में शामिल करने के लिए पॉलिसी फ़ील्ड्स
    };
  },
});
```

## Google Cloud Storage

```tsx
import { createGCSUploader } from '@samithahansaka/dropup/cloud/gcs';

function GCSUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    upload: createGCSUploader({
      getSignedUrl: async (file) => {
        const response = await fetch('/api/gcs/sign', {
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
      <p>Google Cloud Storage पर अपलोड करें</p>
    </div>
  );
}
```

### बैकएंड: GCS Signed URL

```javascript
// Node.js उदाहरण
import { Storage } from '@google-cloud/storage';

const storage = new Storage();
const bucket = storage.bucket(process.env.GCS_BUCKET);

app.post('/api/gcs/sign', async (req, res) => {
  const { filename, contentType } = req.body;
  const blob = bucket.file(`uploads/${Date.now()}-${filename}`);

  const [url] = await blob.getSignedUrl({
    version: 'v4',
    action: 'write',
    expires: Date.now() + 15 * 60 * 1000, // 15 मिनट
    contentType,
  });

  res.json({ url });
});
```

## Azure Blob Storage

```tsx
import { createAzureUploader } from '@samithahansaka/dropup/cloud/azure';

function AzureUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    upload: createAzureUploader({
      getSasUrl: async (file) => {
        const response = await fetch('/api/azure/sas', {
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
      <p>Azure Blob Storage पर अपलोड करें</p>
    </div>
  );
}
```

### बैकएंड: Azure SAS URL

```javascript
// Node.js उदाहरण
import {
  BlobServiceClient,
  generateBlobSASQueryParameters,
  BlobSASPermissions,
} from '@azure/storage-blob';

const blobServiceClient = BlobServiceClient.fromConnectionString(
  process.env.AZURE_STORAGE_CONNECTION_STRING
);

app.post('/api/azure/sas', async (req, res) => {
  const { filename, contentType } = req.body;
  const containerClient = blobServiceClient.getContainerClient('uploads');
  const blobName = `${Date.now()}-${filename}`;
  const blobClient = containerClient.getBlockBlobClient(blobName);

  const sasToken = generateBlobSASQueryParameters(
    {
      containerName: 'uploads',
      blobName,
      permissions: BlobSASPermissions.parse('cw'), // Create, Write
      expiresOn: new Date(Date.now() + 15 * 60 * 1000),
    },
    blobServiceClient.credential
  ).toString();

  res.json({
    url: `${blobClient.url}?${sasToken}`,
    headers: {
      'x-ms-blob-type': 'BlockBlob',
      'Content-Type': contentType,
    },
  });
});
```

## Cloudflare R2

R2 S3-संगत है, इसलिए S3 अपलोडर का उपयोग करें:

```tsx
import { createS3Uploader } from '@samithahansaka/dropup/cloud/s3';

function R2Uploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    upload: createS3Uploader({
      getPresignedUrl: async (file) => {
        const response = await fetch('/api/r2/presign', {
          method: 'POST',
          body: JSON.stringify({ filename: file.name }),
        });
        return response.json();
      },
    }),
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>Cloudflare R2 पर अपलोड करें</p>
    </div>
  );
}
```

### बैकएंड: R2 Presigned URL

```javascript
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.CF_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

app.post('/api/r2/presign', async (req, res) => {
  const { filename } = req.body;

  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET,
    Key: `uploads/${Date.now()}-${filename}`,
  });

  const url = await getSignedUrl(s3, command, { expiresIn: 3600 });
  res.json({ url });
});
```

## DigitalOcean Spaces

यह भी S3-संगत है:

```tsx
// S3 के समान, बस अपने बैकएंड एंडपॉइंट कॉन्फ़िग को अपडेट करें
const s3 = new S3Client({
  region: 'nyc3',
  endpoint: 'https://nyc3.digitaloceanspaces.com',
  credentials: {
    accessKeyId: process.env.DO_SPACES_KEY,
    secretAccessKey: process.env.DO_SPACES_SECRET,
  },
});
```

## कस्टम क्लाउड प्रदाता

किसी भी क्लाउड सेवा के लिए अपना स्वयं का अपलोडर बनाएं:

```tsx
import { useDropup, type CustomUploader } from '@samithahansaka/dropup';

const customCloudUploader: CustomUploader = async (file, options) => {
  // 1. अपने बैकएंड से अपलोड URL प्राप्त करें
  const { uploadUrl, fileUrl } = await fetch('/api/custom-cloud/init', {
    method: 'POST',
    body: JSON.stringify({ filename: file.name, size: file.size }),
  }).then(r => r.json());

  // 2. फ़ाइल अपलोड करें
  const xhr = new XMLHttpRequest();

  return new Promise((resolve, reject) => {
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        options.onProgress((e.loaded / e.total) * 100);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ url: fileUrl });
      } else {
        reject(new Error('अपलोड विफल'));
      }
    };

    xhr.onerror = () => reject(new Error('नेटवर्क त्रुटि'));

    // रद्दीकरण को संभालें
    options.signal.addEventListener('abort', () => xhr.abort());

    xhr.open('PUT', uploadUrl);
    xhr.send(file.file);
  });
};

function CustomCloudUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    upload: customCloudUploader,
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>कस्टम क्लाउड पर अपलोड करें</p>
    </div>
  );
}
```

## सुरक्षा सर्वोत्तम प्रथाएं

1. **क्लाइंट पर क्रेडेंशियल्स कभी भी एक्सपोज़ न करें** - हमेशा अपने बैकएंड पर signed URLs जेनरेट करें
2. **छोटे समाप्ति समय का उपयोग करें** - 5-15 मिनट आमतौर पर पर्याप्त है
3. **बैकएंड पर फ़ाइल प्रकारों को सत्यापित करें** - केवल क्लाइंट-साइड सत्यापन पर निर्भर न रहें
4. **अपने क्लाउड स्टोरेज पर उचित CORS नीतियां सेट करें**
5. **अपनी presigned URL नीतियों में फ़ाइल आकार सीमित करें**
6. **यूज़र अपलोड बनाम एप्लिकेशन एसेट्स के लिए अलग बकेट का उपयोग करें**
