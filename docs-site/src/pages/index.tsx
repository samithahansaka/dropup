import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import HomepageFeatures from '@site/src/components/HomepageFeatures';
import Heading from '@theme/Heading';
import CodeBlock from '@theme/CodeBlock';
import Translate, {translate} from '@docusaurus/Translate';

import styles from './index.module.css';

const installCode = `npm install @samithahansaka/dropup`;

const usageCode = `import { useDropup } from '@samithahansaka/dropup';

function Uploader() {
  const { files, actions, getDropProps, getInputProps } = useDropup({
    accept: 'image/*',
    upload: { url: '/api/upload' },
  });

  return (
    <div {...getDropProps()}>
      <input {...getInputProps()} />
      <p>Drop files here</p>

      {files.map(file => (
        <div key={file.id}>
          {file.name} - {file.progress}%
        </div>
      ))}

      <button onClick={() => actions.upload()}>Upload</button>
    </div>
  );
}`;

function HomepageHeader() {
  const {siteConfig} = useDocusaurusContext();
  return (
    <header className={clsx('hero hero--primary', styles.heroBanner)}>
      <div className="container">
        <Heading as="h1" className="hero__title">
          {siteConfig.title}
        </Heading>
        <p className="hero__subtitle">
          <Translate id="homepage.tagline" description="The tagline on the homepage">
            Lightweight, headless React file upload library
          </Translate>
        </p>
        <div className={styles.buttons}>
          <Link
            className="button button--secondary button--lg"
            to="/docs/getting-started">
            <Translate id="homepage.getStarted" description="Get Started button on homepage">
              Get Started
            </Translate>
          </Link>
          <Link
            className="button button--outline button--secondary button--lg"
            to="https://codesandbox.io/p/sandbox/2q74hf"
            style={{marginLeft: '1rem'}}>
            <Translate id="homepage.liveDemo" description="Live Demo button on homepage">
              Live Demo
            </Translate>
          </Link>
        </div>
        <div className={styles.badges}>
          <img src="https://img.shields.io/npm/v/@samithahansaka/dropup?style=flat-square" alt="npm version" />
          <img src="https://img.shields.io/bundlephobia/minzip/@samithahansaka/dropup?style=flat-square&label=size" alt="bundle size" />
          <img src="https://img.shields.io/npm/l/@samithahansaka/dropup?style=flat-square" alt="license" />
        </div>
      </div>
    </header>
  );
}

function QuickStart() {
  return (
    <section className={styles.quickStart}>
      <div className="container">
        <div className="row">
          <div className="col col--12">
            <Heading as="h2" className="text--center margin-bottom--lg">
              <Translate id="homepage.quickStart" description="Quick Start section heading">
                Quick Start
              </Translate>
            </Heading>
          </div>
        </div>
        <div className="row">
          <div className="col col--6">
            <Heading as="h3">
              <Translate id="homepage.install" description="Install step heading">
                1. Install
              </Translate>
            </Heading>
            <CodeBlock language="bash">{installCode}</CodeBlock>
          </div>
          <div className="col col--6">
            <Heading as="h3">
              <Translate id="homepage.use" description="Use step heading">
                2. Use
              </Translate>
            </Heading>
            <CodeBlock language="tsx">{usageCode}</CodeBlock>
          </div>
        </div>
      </div>
    </section>
  );
}

function Highlights() {
  return (
    <section className={styles.highlights}>
      <div className="container">
        <div className="row">
          <div className="col col--4 text--center">
            <div className={styles.highlightCard}>
              <div className={styles.highlightIcon}>10KB</div>
              <Heading as="h3">
                <Translate id="homepage.highlight.lightweight.title" description="Lightweight highlight title">
                  Lightweight
                </Translate>
              </Heading>
              <p>
                <Translate id="homepage.highlight.lightweight.description" description="Lightweight highlight description">
                  Core bundle under 10KB gzipped. Tree-shakeable for optimal size.
                </Translate>
              </p>
            </div>
          </div>
          <div className="col col--4 text--center">
            <div className={styles.highlightCard}>
              <div className={styles.highlightIcon}>TS</div>
              <Heading as="h3">
                <Translate id="homepage.highlight.typescript.title" description="TypeScript highlight title">
                  TypeScript
                </Translate>
              </Heading>
              <p>
                <Translate id="homepage.highlight.typescript.description" description="TypeScript highlight description">
                  Written in TypeScript with comprehensive type definitions.
                </Translate>
              </p>
            </div>
          </div>
          <div className="col col--4 text--center">
            <div className={styles.highlightCard}>
              <div className={styles.highlightIcon}>0</div>
              <Heading as="h3">
                <Translate id="homepage.highlight.zeroDeps.title" description="Zero Dependencies highlight title">
                  Zero Dependencies
                </Translate>
              </Heading>
              <p>
                <Translate id="homepage.highlight.zeroDeps.description" description="Zero Dependencies highlight description">
                  No runtime dependencies. Only requires React as a peer.
                </Translate>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  return (
    <Layout
      title={translate({
        id: 'homepage.title',
        message: 'Headless React File Upload',
        description: 'The page title for the homepage',
      })}
      description={translate({
        id: 'homepage.description',
        message: 'A lightweight, headless React hook for file uploads with drag-and-drop, progress tracking, chunked uploads, and cloud storage support.',
        description: 'The meta description for the homepage',
      })}>
      <HomepageHeader />
      <main>
        <Highlights />
        <HomepageFeatures />
        <QuickStart />
      </main>
    </Layout>
  );
}
