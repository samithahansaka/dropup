---
sidebar_position: 5
title: Validation Personnalisée
description: Techniques avancées de validation de fichiers
---

# Validation Personnalisée

Créez des règles de validation sophistiquées pour vos téléversements.

## Règles Personnalisées de Base

```tsx
import { useDropup } from '@samithahansaka/dropup';

function CustomValidationUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    customRules: [
      // Règle 1 : Vérifier le nom du fichier
      (file) => {
        if (file.name.includes(' ')) {
          return 'Les noms de fichiers ne peuvent pas contenir d\'espaces';
        }
        return true;
      },

      // Règle 2 : Vérifier l'extension
      (file) => {
        const ext = file.name.split('.').pop()?.toLowerCase();
        const blocked = ['exe', 'bat', 'cmd', 'sh'];
        if (ext && blocked.includes(ext)) {
          return 'Les fichiers exécutables ne sont pas autorisés';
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
      <p>Déposez des fichiers ici (pas d'espaces dans les noms, pas d'exécutables)</p>
    </div>
  );
}
```

## Validation Asynchrone

```tsx
import { useDropup } from '@samithahansaka/dropup';

function AsyncValidationUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    customRules: [
      // Vérifier les doublons sur le serveur
      async (file) => {
        const hash = await calculateHash(file);
        const response = await fetch('/api/check-duplicate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hash, filename: file.name }),
        });
        const { exists } = await response.json();

        if (exists) {
          return 'Ce fichier a déjà été téléversé';
        }
        return true;
      },

      // Valider le contenu du fichier
      async (file) => {
        if (file.type === 'application/json') {
          const text = await file.text();
          try {
            JSON.parse(text);
            return true;
          } catch {
            return 'Fichier JSON invalide';
          }
        }
        return true;
      },
    ],
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Déposez des fichiers ici (validés contre le serveur)</p>
    </div>
  );
}

// Fonction auxiliaire pour calculer le hachage du fichier
async function calculateHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
```

## Validation du Contenu des Images

```tsx
import { useDropup } from '@samithahansaka/dropup';

function ImageContentValidator() {
  const { files, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',

    customRules: [
      // Vérifier les dimensions réelles de l'image
      async (file) => {
        if (!file.type.startsWith('image/')) return true;

        const dimensions = await getImageDimensions(file);

        if (dimensions.width < 200 || dimensions.height < 200) {
          return 'L\'image doit faire au moins 200x200 pixels';
        }

        if (dimensions.width > 4000 || dimensions.height > 4000) {
          return 'L\'image ne peut pas dépasser 4000x4000 pixels';
        }

        return true;
      },

      // Vérifier le rapport d'aspect
      async (file) => {
        if (!file.type.startsWith('image/')) return true;

        const { width, height } = await getImageDimensions(file);
        const ratio = width / height;

        // Exiger des images approximativement carrées (ratio de 0,8 à 1,2)
        if (ratio < 0.8 || ratio > 1.2) {
          return 'L\'image doit être approximativement carrée (rapport d\'aspect 0,8-1,2)';
        }

        return true;
      },
    ],
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Déposez des images carrées (min 200px, max 4000px)</p>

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

// Fonction auxiliaire pour obtenir les dimensions de l'image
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

## Validation avec Dépendances

```tsx
import { useDropup } from '@samithahansaka/dropup';
import { useState } from 'react';

function ConditionalValidation() {
  const [category, setCategory] = useState('image');

  const { files, getDropProps, getInputProps } = useDropup({
    // Accept dynamique basé sur la catégorie
    accept: category === 'image'
      ? 'image/*'
      : category === 'document'
      ? '.pdf,.doc,.docx'
      : '*/*',

    customRules: [
      (file) => {
        // Validation spécifique à la catégorie
        if (category === 'image') {
          if (!file.type.startsWith('image/')) {
            return 'Veuillez téléverser un fichier image';
          }
          if (file.size > 5 * 1024 * 1024) {
            return 'Les images doivent faire moins de 5MB';
          }
        }

        if (category === 'document') {
          if (file.size > 10 * 1024 * 1024) {
            return 'Les documents doivent faire moins de 10MB';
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
          Images (max 5MB)
        </label>
        <label style={{ marginLeft: 20 }}>
          <input
            type="radio"
            value="document"
            checked={category === 'document'}
            onChange={() => setCategory('document')}
          />
          Documents (max 10MB)
        </label>
      </div>

      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>
          Déposez des {category === 'image' ? 'images' : 'documents'} ici
        </p>
      </div>
    </div>
  );
}
```

## Détection de Virus/Malware

```tsx
import { useDropup } from '@samithahansaka/dropup';

function MalwareScanUploader() {
  const { files, state, actions, getDropProps, getInputProps } = useDropup({
    customRules: [
      // Scanner le fichier avec un service externe
      async (file) => {
        // Téléverser vers un service de scan antivirus
        const formData = new FormData();
        formData.append('file', file);

        try {
          const response = await fetch('/api/scan', {
            method: 'POST',
            body: formData,
          });

          const { safe, threat } = await response.json();

          if (!safe) {
            return `Malware détecté : ${threat}`;
          }

          return true;
        } catch (error) {
          return 'Impossible de scanner le fichier. Veuillez réessayer.';
        }
      },
    ],

    onValidationError: (errors) => {
      errors.forEach(({ file, errors }) => {
        console.error(`${file.name} rejeté :`, errors);
      });
    },
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Les fichiers sont scannés pour détecter les malwares avant le téléversement</p>
    </div>
  );
}
```

## Règles de Validation Pré-construites

```tsx
import { useDropup, commonRules } from '@samithahansaka/dropup';

function PrebuiltRulesUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    customRules: [
      // Règles intégrées
      commonRules.noExecutables,        // Bloquer .exe, .bat, etc.
      commonRules.noHiddenFiles,        // Bloquer les fichiers commençant par .
      commonRules.maxFilenameLength(50), // Max 50 caractères
      commonRules.allowedExtensions(['.jpg', '.png', '.pdf']),

      // Combiner avec des règles personnalisées
      (file) => {
        if (file.name.toLowerCase().includes('temp')) {
          return 'Les fichiers temporaires ne sont pas autorisés';
        }
        return true;
      },
    ],
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Validation stricte des fichiers activée</p>
    </div>
  );
}
```

## Affichage des Erreurs de Validation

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
          return 'Nom de fichier trop long (max 50 caractères)';
        }
        return true;
      },
    ],

    onValidationError: (errors) => {
      setValidationErrors(errors);

      // Effacer après 5 secondes
      setTimeout(() => setValidationErrors([]), 5000);
    },
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>Déposez jusqu'à 3 images (max 5MB chacune)</p>
      </div>

      {/* Erreurs de Validation */}
      {validationErrors.length > 0 && (
        <div style={styles.errorContainer}>
          <h4 style={styles.errorTitle}>Certains fichiers ont été rejetés :</h4>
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

      {/* Fichiers Acceptés */}
      {files.length > 0 && (
        <div style={styles.acceptedFiles}>
          <h4>Fichiers acceptés :</h4>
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
