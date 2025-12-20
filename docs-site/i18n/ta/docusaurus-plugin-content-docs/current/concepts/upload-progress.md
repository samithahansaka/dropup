---
sidebar_position: 4
title: பதிவேற்ற முன்னேற்றம்
description: பதிவேற்ற முன்னேற்றத்தைக் கண்காணித்தல் மற்றும் காட்சிப்படுத்துதல்
---

# பதிவேற்ற முன்னேற்றம்

Dropup அனைத்து பதிவேற்றங்களுக்கும் விரிவான முன்னேற்ற கண்காணிப்பை வழங்குகிறது.

## முன்னேற்ற கண்காணிப்பு

### தனிப்பட்ட கோப்பு முன்னேற்றம்

ஒவ்வொரு கோப்பிலும் `progress` பண்பு உள்ளது (0-100):

```tsx
const { files } = useDropup({
  upload: { url: '/api/upload' },
});

{files.map(file => (
  <div key={file.id}>
    <span>{file.name}</span>
    {file.status === 'uploading' && (
      <progress value={file.progress} max={100} />
    )}
  </div>
))}
```

### ஒட்டுமொத்த முன்னேற்றம்

அனைத்து கோப்புகளிலும் முன்னேற்றத்தைக் கண்காணிக்கவும்:

```tsx
const { state } = useDropup();

// state.progress - அனைத்து கோப்புகளின் சராசரி முன்னேற்றம் (0-100)
// state.isUploading - ஏதேனும் பதிவேற்றம் நடந்துகொண்டிருக்கிறதா

<div>
  {state.isUploading && (
    <p>பதிவேறுகிறது: {state.progress}%</p>
  )}
</div>
```

## முன்னேற்ற கால்பேக்குகள்

### கோப்புக்கான முன்னேற்றம்

```tsx
useDropup({
  upload: { url: '/api/upload' },
  onUploadProgress: (file, progress) => {
    console.log(`${file.name}: ${progress}%`);
  },
});
```

### பதிவேற்ற நிகழ்வுகள்

```tsx
useDropup({
  upload: { url: '/api/upload' },

  onUploadStart: (file) => {
    console.log(`தொடங்கியது: ${file.name}`);
  },

  onUploadProgress: (file, progress) => {
    console.log(`முன்னேற்றம்: ${file.name} - ${progress}%`);
  },

  onUploadComplete: (file, response) => {
    console.log(`முடிந்தது: ${file.name}`);
    console.log(`URL: ${file.uploadedUrl}`);
  },

  onUploadError: (file, error) => {
    console.error(`தோல்வி: ${file.name}`, error);
  },

  onAllComplete: (files) => {
    console.log(`அனைத்தும் முடிந்தது! ${files.length} கோப்புகள் பதிவேற்றப்பட்டன`);
  },
});
```

## முன்னேற்ற UI கட்டமைத்தல்

### எளிய முன்னேற்ற பட்டை

```tsx
function ProgressBar({ value }: { value: number }) {
  return (
    <div style={{
      width: '100%',
      height: 8,
      backgroundColor: '#e0e0e0',
      borderRadius: 4,
    }}>
      <div style={{
        width: `${value}%`,
        height: '100%',
        backgroundColor: '#4caf50',
        borderRadius: 4,
        transition: 'width 0.2s',
      }} />
    </div>
  );
}

// பயன்பாடு
{file.status === 'uploading' && (
  <ProgressBar value={file.progress} />
)}
```

### வட்ட முன்னேற்றம்

```tsx
function CircularProgress({ value, size = 40 }: { value: number; size?: number }) {
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (value / 100) * circumference;

  return (
    <svg width={size} height={size}>
      <circle
        stroke="#e0e0e0"
        fill="transparent"
        strokeWidth={strokeWidth}
        r={radius}
        cx={size / 2}
        cy={size / 2}
      />
      <circle
        stroke="#4caf50"
        fill="transparent"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        r={radius}
        cx={size / 2}
        cy={size / 2}
        style={{
          transform: 'rotate(-90deg)',
          transformOrigin: '50% 50%',
          transition: 'stroke-dashoffset 0.2s',
        }}
      />
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dy=".3em"
        fontSize={size / 4}
      >
        {value}%
      </text>
    </svg>
  );
}
```

### முழுமையான கோப்பு பதிவேற்ற அட்டை

```tsx
function FileUploadCard({ file }: { file: DropupFile }) {
  const getStatusIcon = () => {
    switch (file.status) {
      case 'idle': return '⏳';
      case 'uploading': return '📤';
      case 'complete': return '✅';
      case 'error': return '❌';
      case 'paused': return '⏸️';
      default: return '📄';
    }
  };

  const getStatusColor = () => {
    switch (file.status) {
      case 'uploading': return '#2196f3';
      case 'complete': return '#4caf50';
      case 'error': return '#f44336';
      default: return '#9e9e9e';
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      padding: 12,
      border: '1px solid #e0e0e0',
      borderRadius: 8,
      marginBottom: 8,
    }}>
      {/* முன்னோட்டம் அல்லது ஐகான் */}
      {file.preview ? (
        <img
          src={file.preview}
          alt=""
          style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 4 }}
        />
      ) : (
        <span style={{ fontSize: 32 }}>{getStatusIcon()}</span>
      )}

      {/* கோப்பு தகவல் */}
      <div style={{ flex: 1, marginLeft: 12 }}>
        <div style={{ fontWeight: 500 }}>{file.name}</div>
        <div style={{ fontSize: 12, color: '#666' }}>
          {(file.size / 1024).toFixed(1)} KB
        </div>

        {/* முன்னேற்ற பட்டை */}
        {file.status === 'uploading' && (
          <div style={{
            marginTop: 4,
            height: 4,
            backgroundColor: '#e0e0e0',
            borderRadius: 2,
          }}>
            <div style={{
              width: `${file.progress}%`,
              height: '100%',
              backgroundColor: getStatusColor(),
              borderRadius: 2,
            }} />
          </div>
        )}

        {/* பிழை செய்தி */}
        {file.error && (
          <div style={{ color: '#f44336', fontSize: 12, marginTop: 4 }}>
            {file.error.message}
          </div>
        )}
      </div>

      {/* நிலை பேட்ஜ் */}
      <span style={{
        padding: '4px 8px',
        borderRadius: 4,
        fontSize: 12,
        color: 'white',
        backgroundColor: getStatusColor(),
      }}>
        {file.status === 'uploading' ? `${file.progress}%` : file.status}
      </span>
    </div>
  );
}
```

## நிலை எண்ணிக்கைகள்

பதிவேற்ற நிலை எண்ணிக்கைகளைக் கண்காணிக்கவும்:

```tsx
const { files, state } = useDropup();

const counts = {
  total: files.length,
  pending: files.filter(f => f.status === 'idle').length,
  uploading: files.filter(f => f.status === 'uploading').length,
  complete: files.filter(f => f.status === 'complete').length,
  failed: files.filter(f => f.status === 'error').length,
};

// காட்சி
<div>
  <p>மொத்தம்: {counts.total}</p>
  <p>பதிவேறுகிறது: {counts.uploading}</p>
  <p>முடிந்தது: {counts.complete}</p>
  <p>தோல்வி: {counts.failed}</p>
</div>
```

## பதிவேற்ற வேகம் & ETA

பதிவேற்ற வேகம் மற்றும் மதிப்பிடப்பட்ட நேரத்தைக் கணக்கிடுங்கள்:

```tsx
import { useState, useRef, useEffect } from 'react';

function useUploadSpeed(file: DropupFile) {
  const [speed, setSpeed] = useState(0);
  const [eta, setEta] = useState<number | null>(null);
  const lastProgress = useRef(0);
  const lastTime = useRef(Date.now());

  useEffect(() => {
    if (file.status !== 'uploading') return;

    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = (now - lastTime.current) / 1000;
      const progressDiff = file.progress - lastProgress.current;
      const bytesDiff = (progressDiff / 100) * file.size;

      if (elapsed > 0) {
        const currentSpeed = bytesDiff / elapsed;
        setSpeed(currentSpeed);

        const remaining = file.size * (1 - file.progress / 100);
        if (currentSpeed > 0) {
          setEta(remaining / currentSpeed);
        }
      }

      lastProgress.current = file.progress;
      lastTime.current = now;
    }, 1000);

    return () => clearInterval(interval);
  }, [file.status, file.progress, file.size]);

  return { speed, eta };
}

// பயன்பாடு
function FileProgress({ file }: { file: DropupFile }) {
  const { speed, eta } = useUploadSpeed(file);

  return (
    <div>
      <p>வேகம்: {formatSpeed(speed)}</p>
      <p>ETA: {formatTime(eta)}</p>
    </div>
  );
}

function formatSpeed(bytesPerSecond: number): string {
  if (bytesPerSecond < 1024) return `${bytesPerSecond.toFixed(0)} B/s`;
  if (bytesPerSecond < 1024 * 1024) return `${(bytesPerSecond / 1024).toFixed(1)} KB/s`;
  return `${(bytesPerSecond / 1024 / 1024).toFixed(1)} MB/s`;
}

function formatTime(seconds: number | null): string {
  if (!seconds) return '--';
  if (seconds < 60) return `${Math.ceil(seconds)}s`;
  return `${Math.ceil(seconds / 60)}m`;
}
```
