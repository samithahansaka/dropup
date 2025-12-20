---
sidebar_position: 1
title: Exemple basique
description: Téléchargement de fichiers simple avec Dropup
---

# Exemple basique

La façon la plus simple d'utiliser Dropup.

## Configuration minimale

```tsx
import { useDropup } from '@samithahansaka/dropup';

function BasicUploader() {
  const { files, getDropProps, getInputProps } = useDropup();

  return (
    <div
      {...getDropProps()}
      style={{
        border: '2px dashed #ccc',
        borderRadius: 8,
        padding: 40,
        textAlign: 'center',
        cursor: 'pointer',
      }}
    >
      <input {...getInputProps()} />
      <p>Glissez des fichiers ici ou cliquez pour sélectionner</p>

      {files.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, marginTop: 20 }}>
          {files.map(file => (
            <li key={file.id}>
              {file.name} ({(file.size / 1024).toFixed(1)} Ko)
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

## Avec fonctionnalité de téléchargement

```tsx
import { useDropup } from '@samithahansaka/dropup';

function BasicUploadWithSubmit() {
  const {
    files,
    actions,
    state,
    getDropProps,
    getInputProps,
  } = useDropup({
    upload: {
      url: '/api/upload',
      method: 'POST',
    },
  });

  return (
    <div>
      <div
        {...getDropProps()}
        style={{
          border: '2px dashed #ccc',
          borderRadius: 8,
          padding: 40,
          textAlign: 'center',
        }}
      >
        <input {...getInputProps()} />
        <p>Déposez des fichiers ici ou cliquez pour sélectionner</p>
      </div>

      {/* Liste des fichiers */}
      {files.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>Fichiers sélectionnés :</h3>
          {files.map(file => (
            <div
              key={file.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: 10,
                borderBottom: '1px solid #eee',
              }}
            >
              <span>{file.name}</span>
              <span>{file.status}</span>
              <button onClick={() => actions.remove(file.id)}>Supprimer</button>
            </div>
          ))}
        </div>
      )}

      {/* Bouton de téléchargement */}
      <div style={{ marginTop: 20 }}>
        <button
          onClick={() => actions.upload()}
          disabled={files.length === 0 || state.isUploading}
        >
          {state.isUploading ? `Téléchargement... ${state.progress}%` : 'Tout télécharger'}
        </button>

        <button onClick={() => actions.reset()} style={{ marginLeft: 10 }}>
          Tout effacer
        </button>
      </div>
    </div>
  );
}
```

## Téléchargement de fichier unique

```tsx
import { useDropup } from '@samithahansaka/dropup';

function SingleFileUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    multiple: false, // N'autoriser qu'un seul fichier
    maxFiles: 1,
  });

  const file = files[0];

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      {file ? (
        <p>Sélectionné : {file.name}</p>
      ) : (
        <p>Déposez un fichier ici</p>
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
};
```

## Avec restriction de type de fichier

```tsx
import { useDropup } from '@samithahansaka/dropup';

function ImageOnlyUploader() {
  const { files, state, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    onValidationError: (errors) => {
      errors.forEach(({ file }) => {
        alert(`${file.name} n'est pas une image valide`);
      });
    },
  });

  return (
    <div
      {...getDropProps()}
      style={{
        ...styles.dropzone,
        borderColor: state.isDragReject ? 'red' : '#ccc',
        backgroundColor: state.isDragReject ? '#fff0f0' : 'white',
      }}
    >
      <input {...getInputProps()} />
      {state.isDragReject ? (
        <p style={{ color: 'red' }}>Seules les images sont acceptées !</p>
      ) : (
        <p>Déposez des images ici</p>
      )}
    </div>
  );
}
```

## Avec callbacks

```tsx
import { useDropup } from '@samithahansaka/dropup';

function UploaderWithCallbacks() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },

    onFilesAdded: (newFiles) => {
      console.log('Fichiers ajoutés :', newFiles.map(f => f.name));
    },

    onUploadStart: (file) => {
      console.log('Démarrage :', file.name);
    },

    onUploadProgress: (file, progress) => {
      console.log(`${file.name} : ${progress}%`);
    },

    onUploadComplete: (file, response) => {
      console.log('Terminé :', file.name, file.uploadedUrl);
    },

    onUploadError: (file, error) => {
      console.error('Échec :', file.name, error.message);
    },

    onAllComplete: (allFiles) => {
      const successful = allFiles.filter(f => f.status === 'complete');
      console.log(`Terminé ! ${successful.length}/${allFiles.length} réussis`);
    },
  });

  return (
    <div>
      <div {...getDropProps()} style={styles.dropzone}>
        <input {...getInputProps()} />
        <p>Déposez des fichiers ici</p>
      </div>

      <button onClick={() => actions.upload()}>
        Télécharger ({files.length} fichiers)
      </button>
    </div>
  );
}
```

## Bouton de déclenchement séparé

```tsx
import { useDropup } from '@samithahansaka/dropup';

function SeparateButtonUploader() {
  const {
    files,
    openFileDialog,
    getDropProps,
    getInputProps,
  } = useDropup();

  return (
    <div>
      {/* Zone de dépôt cachée qui accepte toujours les dépôts */}
      <div
        {...getDropProps()}
        style={{
          border: '2px dashed #ccc',
          padding: 20,
          marginBottom: 10,
        }}
      >
        <input {...getInputProps()} />
        <p>Déposez des fichiers ici</p>
      </div>

      {/* Bouton séparé pour ouvrir le dialogue de fichiers */}
      <button onClick={openFileDialog}>
        Parcourir les fichiers
      </button>

      {files.length > 0 && (
        <p>{files.length} fichier(s) sélectionné(s)</p>
      )}
    </div>
  );
}
```

## Téléchargement automatique

```tsx
import { useDropup } from '@samithahansaka/dropup';

function AutoUploader() {
  const { files, getDropProps, getInputProps } = useDropup({
    upload: { url: '/api/upload' },
    autoUpload: true, // Les fichiers se téléchargent automatiquement quand ajoutés
    onUploadComplete: (file) => {
      console.log('Téléchargé :', file.uploadedUrl);
    },
  });

  return (
    <div {...getDropProps()} style={styles.dropzone}>
      <input {...getInputProps()} />
      <p>Déposez des fichiers ici - ils se téléchargent automatiquement !</p>

      {files.map(file => (
        <div key={file.id}>
          {file.name} :
          {file.status === 'uploading' && ` ${file.progress}%`}
          {file.status === 'complete' && ' Terminé !'}
          {file.status === 'error' && ` Erreur : ${file.error?.message}`}
        </div>
      ))}
    </div>
  );
}
```

## Prochaines étapes

- [Avec aperçu](/docs/examples/with-preview) - Afficher les aperçus d'images
- [Zone de glisser-déposer](/docs/examples/drag-drop-zone) - Zones de dépôt personnalisées
- [Téléchargement fragmenté](/docs/examples/chunked-upload) - Télécharger de gros fichiers par morceaux
