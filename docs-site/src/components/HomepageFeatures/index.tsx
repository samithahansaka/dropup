import type {ReactNode} from 'react';
import clsx from 'clsx';
import Heading from '@theme/Heading';
import Translate from '@docusaurus/Translate';
import styles from './styles.module.css';

type FeatureItem = {
  titleId: string;
  title: string;
  descriptionId: string;
  description: string;
  icon: string;
};

const FeatureList: FeatureItem[] = [
  {
    titleId: 'homepage.feature.headless.title',
    title: 'Headless Design',
    descriptionId: 'homepage.feature.headless.description',
    description: 'No built-in UI components. You have complete control over the look and feel. Build exactly the upload experience you want.',
    icon: '🎨',
  },
  {
    titleId: 'homepage.feature.dragDrop.title',
    title: 'Drag & Drop',
    descriptionId: 'homepage.feature.dragDrop.description',
    description: 'Intuitive drag-and-drop file selection with visual feedback for valid and invalid file types during drag.',
    icon: '📂',
  },
  {
    titleId: 'homepage.feature.uploadProgress.title',
    title: 'Upload Progress',
    descriptionId: 'homepage.feature.uploadProgress.description',
    description: 'Real-time progress tracking for individual files and overall upload progress. Build beautiful progress indicators.',
    icon: '📊',
  },
  {
    titleId: 'homepage.feature.validation.title',
    title: 'File Validation',
    descriptionId: 'homepage.feature.validation.description',
    description: 'Built-in validation for file types, sizes, and dimensions. Add custom validation rules for your specific needs.',
    icon: '✅',
  },
  {
    titleId: 'homepage.feature.cloudStorage.title',
    title: 'Cloud Storage',
    descriptionId: 'homepage.feature.cloudStorage.description',
    description: 'Upload directly to S3, Google Cloud Storage, Azure Blob, and more using presigned URLs. No server proxy needed.',
    icon: '☁️',
  },
  {
    titleId: 'homepage.feature.chunkedUploads.title',
    title: 'Chunked Uploads',
    descriptionId: 'homepage.feature.chunkedUploads.description',
    description: 'Split large files into chunks for reliable uploads. Support for resumable uploads with the tus protocol.',
    icon: '🔄',
  },
  {
    titleId: 'homepage.feature.imageProcessing.title',
    title: 'Image Processing',
    descriptionId: 'homepage.feature.imageProcessing.description',
    description: 'Compress, resize, and crop images before upload. Fix EXIF orientation issues automatically.',
    icon: '🖼️',
  },
  {
    titleId: 'homepage.feature.reactNative.title',
    title: 'React Native',
    descriptionId: 'homepage.feature.reactNative.description',
    description: 'Works in React Native with the native adapter. Same API for web and mobile applications.',
    icon: '📱',
  },
  {
    titleId: 'homepage.feature.ssrSafe.title',
    title: 'SSR Safe',
    descriptionId: 'homepage.feature.ssrSafe.description',
    description: 'Works seamlessly with Next.js, Remix, and other SSR frameworks. No hydration issues.',
    icon: '🌐',
  },
];

function Feature({titleId, title, descriptionId, description, icon}: FeatureItem) {
  return (
    <div className={clsx('col col--4')}>
      <div className={styles.featureCard}>
        <div className={styles.featureIcon}>{icon}</div>
        <Heading as="h3">
          <Translate id={titleId} description={`Feature title: ${title}`}>
            {title}
          </Translate>
        </Heading>
        <p>
          <Translate id={descriptionId} description={`Feature description: ${title}`}>
            {description}
          </Translate>
        </p>
      </div>
    </div>
  );
}

export default function HomepageFeatures(): ReactNode {
  return (
    <section className={styles.features}>
      <div className="container">
        <Heading as="h2" className="text--center margin-bottom--lg">
          <Translate id="homepage.features" description="Features section heading">
            Features
          </Translate>
        </Heading>
        <div className="row">
          {FeatureList.map((props, idx) => (
            <Feature key={idx} {...props} />
          ))}
        </div>
      </div>
    </section>
  );
}
