import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  docsSidebar: [
    {
      type: 'doc',
      id: 'getting-started',
      label: 'Getting Started',
    },
    {
      type: 'category',
      label: 'Core Concepts',
      collapsed: false,
      items: [
        'concepts/overview',
        'concepts/file-handling',
        'concepts/validation',
        'concepts/upload-progress',
      ],
    },
    {
      type: 'category',
      label: 'API Reference',
      collapsed: false,
      items: [
        'api/use-dropup',
        'api/options',
        'api/return-values',
        'api/types',
      ],
    },
    {
      type: 'category',
      label: 'Examples',
      collapsed: false,
      items: [
        'examples/basic',
        'examples/with-preview',
        'examples/chunked-upload',
        'examples/drag-drop-zone',
        'examples/custom-validation',
        'examples/multiple-uploaders',
      ],
    },
    {
      type: 'category',
      label: 'Modules',
      collapsed: false,
      items: [
        'modules/cloud',
        'modules/image',
        'modules/tus',
        'modules/native',
      ],
    },
    {
      type: 'category',
      label: 'Guides',
      collapsed: true,
      items: [
        'guides/nextjs',
        'guides/typescript',
        'guides/testing',
        'guides/migration',
      ],
    },
    {
      type: 'doc',
      id: 'faq',
      label: 'FAQ',
    },
  ],
};

export default sidebars;
