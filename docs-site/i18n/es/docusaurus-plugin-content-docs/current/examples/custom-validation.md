---
sidebar_position: 5
title: Validación personalizada
description: Técnicas avanzadas de validación de archivos
---

# Validación personalizada

Crea reglas de validación sofisticadas para tus cargas.

## Reglas personalizadas básicas

```tsx
import { useDropup } from '@samithahansaka/dropup';

function CustomValidationUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    customRules: [
      // Regla 1: Verificar nombre de archivo
      (file) => {
        if (file.name.includes(' ')) {
          return 'Los nombres de archivo no pueden contener espacios';
        }
        return true;
      },

      // Regla 2: Verificar extensión
      (file) => {
        const ext = file.name.split('.').pop()?.toLowerCase();
        const blocked = ['exe', 'bat', 'cmd', 'sh'];
        if (ext && blocked.includes(ext)) {
          return 'No se permiten archivos ejecutables';
        }
        return true;
      },
    ],

    onValidationError: (errors) => {
      errors.forEach(({ file, errors }) => {
        alert(`${file.name}:\n${errors.join('\n')}`);
      });
    },
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Suelta archivos aquí (sin espacios en nombres, sin ejecutables)</p>
    </div>
  );
}
```

## Validación asíncrona

```tsx
import { useDropup } from '@samithahansaka/dropup';

function AsyncValidationUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    customRules: [
      // Verificar duplicado en el servidor
      async (file) => {
        const hash = await calculateHash(file);
        const response = await fetch('/api/check-duplicate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hash, filename: file.name }),
        });
        const { exists } = await response.json();

        if (exists) {
          return 'Este archivo ya ha sido cargado';
        }
        return true;
      },

      // Validar contenido del archivo
      async (file) => {
        if (file.type === 'application/json') {
          const text = await file.text();
          try {
            JSON.parse(text);
            return true;
          } catch {
            return 'Archivo JSON inválido';
          }
        }
        return true;
      },
    ],
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Suelta archivos aquí (validados contra el servidor)</p>
    </div>
  );
}

// Función helper para calcular hash del archivo
async function calculateHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
```

## Validación de contenido de imagen

```tsx
import { useDropup } from '@samithahansaka/dropup';

function ImageContentValidator() {
  const { files, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',

    customRules: [
      // Verificar dimensiones reales de la imagen
      async (file) => {
        if (!file.type.startsWith('image/')) return true;

        const dimensions = await getImageDimensions(file);

        if (dimensions.width < 200 || dimensions.height < 200) {
          return 'La imagen debe ser de al menos 200x200 píxeles';
        }

        if (dimensions.width > 4000 || dimensions.height > 4000) {
          return 'La imagen no puede exceder 4000x4000 píxeles';
        }

        return true;
      },

      // Verificar relación de aspecto
      async (file) => {
        if (!file.type.startsWith('image/')) return true;

        const { width, height } = await getImageDimensions(file);
        const ratio = width / height;

        // Requerir imágenes aproximadamente cuadradas (relación 0.8 a 1.2)
        if (ratio < 0.8 || ratio > 1.2) {
          return 'La imagen debe ser aproximadamente cuadrada (relación de aspecto 0.8-1.2)';
        }

        return true;
      },
    ],
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Suelta imágenes cuadradas (mín 200px, máx 4000px)</p>

      <div style={styles.gallery}>
        {files.map(file => (
          <img
            key={file.id}
            src={file.preview}
            alt=""
            style={styles.preview}
          />
        ))}
      </div>
    </div>
  );
}

// Helper para obtener dimensiones de imagen
function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
      URL.revokeObjectURL(img.src);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

const styles = {
  dropzone: {
    border: '2px dashed #ccc',
    borderRadius: 8,
    padding: 40,
    textAlign: 'center' as const,
  },
  gallery: {
    display: 'flex',
    gap: 8,
    marginTop: 16,
    justifyContent: 'center',
  },
  preview: {
    width: 80,
    height: 80,
    objectFit: 'cover' as const,
    borderRadius: 4,
  },
};
```

## Validación con dependencias

```tsx
import { useDropup } from '@samithahansaka/dropup';
import { useState } from 'react';

function ConditionalValidation() {
  const [category, setCategory] = useState('image');

  const { files, getDropProps, getInputProps } = useDropup({
    // Accept dinámico basado en categoría
    accept: category === 'image'
      ? 'image/*'
      : category === 'document'
      ? '.pdf,.doc,.docx'
      : '*/*',

    customRules: [
      (file) => {
        // Validación específica por categoría
        if (category === 'image') {
          if (!file.type.startsWith('image/')) {
            return 'Por favor sube un archivo de imagen';
          }
          if (file.size > 5 * 1024 * 1024) {
            return 'Las imágenes deben ser menores a 5MB';
          }
        }

        if (category === 'document') {
          if (file.size > 10 * 1024 * 1024) {
            return 'Los documentos deben ser menores a 10MB';
          }
        }

        return true;
      },
    ],
  });

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <label>
          <input
            type="radio"
            value="image"
            checked={category === 'image'}
            onChange={() => setCategory('image')}
          />
          Imágenes (máx 5MB)
        </label>
        <label style={{ marginLeft: 20 }}>
          <input
            type="radio"
            value="document"
            checked={category === 'document'}
            onChange={() => setCategory('document')}
          />
          Documentos (máx 10MB)
        </label>
      </div>

      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>
          Suelta {category === 'image' ? 'imágenes' : 'documentos'} aquí
        </p>
      </div>
    </div>
  );
}
```

## Escaneo de virus/malware

```tsx
import { useDropup } from '@samithahansaka/dropup';

function MalwareScanUploader() {
  const { files, state, actions, getDropProps, getInputProps } = useDropup({
    customRules: [
      // Escanear archivo con servicio externo
      async (file) => {
        // Subir al servicio de escaneo de virus
        const formData = new FormData();
        formData.append('file', file);

        try {
          const response = await fetch('/api/scan', {
            method: 'POST',
            body: formData,
          });

          const { safe, threat } = await response.json();

          if (!safe) {
            return `Malware detectado: ${threat}`;
          }

          return true;
        } catch (error) {
          return 'No se pudo escanear el archivo. Por favor intenta de nuevo.';
        }
      },
    ],

    onValidationError: (errors) => {
      errors.forEach(({ file, errors }) => {
        console.error(`${file.name} rechazado:`, errors);
      });
    },
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Los archivos son escaneados por malware antes de cargar</p>
    </div>
  );
}
```

## Reglas de validación pre-construidas

```tsx
import { useDropup, commonRules } from '@samithahansaka/dropup';

function PrebuiltRulesUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    customRules: [
      // Reglas incorporadas
      commonRules.noExecutables,        // Bloquear .exe, .bat, etc.
      commonRules.noHiddenFiles,        // Bloquear archivos que empiecen con .
      commonRules.maxFilenameLength(50), // Máx 50 caracteres
      commonRules.allowedExtensions(['.jpg', '.png', '.pdf']),

      // Combinar con reglas personalizadas
      (file) => {
        if (file.name.toLowerCase().includes('temp')) {
          return 'No se permiten archivos temporales';
        }
        return true;
      },
    ],
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Validación estricta de archivos habilitada</p>
    </div>
  );
}
```

## Mostrar errores de validación

```tsx
import { useDropup } from '@samithahansaka/dropup';
import { useState } from 'react';

type ValidationErrorType = { file: File; errors: string[] };

function ValidationErrorDisplay() {
  const [validationErrors, setValidationErrors] = useState<ValidationErrorType[]>([]);

  const { files, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    maxSize: 5 * 1024 * 1024,
    maxFiles: 3,

    customRules: [
      (file) => {
        if (file.name.length > 50) {
          return 'Nombre de archivo muy largo (máx 50 caracteres)';
        }
        return true;
      },
    ],

    onValidationError: (errors) => {
      setValidationErrors(errors);

      // Limpiar después de 5 segundos
      setTimeout(() => setValidationErrors([]), 5000);
    },
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>Suelta hasta 3 imágenes (máx 5MB cada una)</p>
      </div>

      {/* Errores de validación */}
      {validationErrors.length > 0 && (
        <div style={styles.errorContainer}>
          <h4 style={styles.errorTitle}>Algunos archivos fueron rechazados:</h4>
          {validationErrors.map(({ file, errors }, index) => (
            <div key={index} style={styles.errorItem}>
              <strong>{file.name}</strong>
              <ul style={styles.errorList}>
                {errors.map((error, i) => (
                  <li key={i}>{error}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Archivos aceptados */}
      {files.length > 0 && (
        <div style={styles.acceptedFiles}>
          <h4>Archivos aceptados:</h4>
          {files.map(file => (
            <div key={file.id}>{file.name}</div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  dropzone: {
    border: '2px dashed #ccc',
    borderRadius: 8,
    padding: 40,
    textAlign: 'center' as const,
  },
  errorContainer: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#ffebee',
    borderRadius: 8,
    border: '1px solid #f44336',
  },
  errorTitle: {
    color: '#c62828',
    margin: '0 0 12px',
  },
  errorItem: {
    marginBottom: 8,
  },
  errorList: {
    margin: '4px 0 0',
    paddingLeft: 20,
    color: '#c62828',
  },
  acceptedFiles: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#e8f5e9',
    borderRadius: 8,
  },
};
```
