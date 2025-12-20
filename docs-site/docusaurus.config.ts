import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const config: Config = {
  title: 'Dropup',
  tagline: 'Lightweight, headless React file upload library',
  favicon: 'img/favicon.svg',

  // Google Search Console verification
  headTags: [
    {
      tagName: 'meta',
      attributes: {
        name: 'google-site-verification',
        content: 'BV-rjxx2mC60HTYHKI8BBA_IG-3PSL6qtHfKrWkXWLU'
      },
    },
  ],

  future: {
    v4: true,
  },

  // GitHub Pages URL
  url: 'https://samithahansaka.github.io',
  baseUrl: '/dropup/',

  // GitHub pages deployment config
  organizationName: 'samithahansaka',
  projectName: 'dropup',
  trailingSlash: false,

  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'warn',

  // Internationalization
  i18n: {
    defaultLocale: 'en',
    locales: [
      'en',      // English
      'zh-Hans', // Chinese Simplified (Mandarin)
      'zh-Hant', // Chinese Traditional (Cantonese)
      'si',      // Sinhala
      'hi',      // Hindi
      'ta',      // Tamil
      'ja',      // Japanese
      'ko',      // Korean
      'es',      // Spanish
      'pt',      // Portuguese
      'vi',      // Vietnamese
      'th',      // Thai
      'km',      // Khmer (Cambodian)
      'lo',      // Lao
      'id',      // Indonesian
      'de',      // German
      'fr',      // French
      'ar',      // Arabic
      'ru',      // Russian
    ],
    localeConfigs: {
      en: { label: 'English', htmlLang: 'en-US' },
      'zh-Hans': { label: '简体中文', htmlLang: 'zh-Hans' },
      'zh-Hant': { label: '繁體中文', htmlLang: 'zh-Hant' },
      si: { label: 'සිංහල', htmlLang: 'si-LK' },
      hi: { label: 'हिन्दी', htmlLang: 'hi-IN' },
      ta: { label: 'தமிழ்', htmlLang: 'ta-IN' },
      ja: { label: '日本語', htmlLang: 'ja-JP' },
      ko: { label: '한국어', htmlLang: 'ko-KR' },
      es: { label: 'Español', htmlLang: 'es-ES' },
      pt: { label: 'Português', htmlLang: 'pt-BR' },
      vi: { label: 'Tiếng Việt', htmlLang: 'vi-VN' },
      th: { label: 'ไทย', htmlLang: 'th-TH' },
      km: { label: 'ភាសាខ្មែរ', htmlLang: 'km-KH' },
      lo: { label: 'ລາວ', htmlLang: 'lo-LA' },
      id: { label: 'Bahasa Indonesia', htmlLang: 'id-ID' },
      de: { label: 'Deutsch', htmlLang: 'de-DE' },
      fr: { label: 'Français', htmlLang: 'fr-FR' },
      ar: { label: 'العربية', htmlLang: 'ar-SA', direction: 'rtl' },
      ru: { label: 'Русский', htmlLang: 'ru-RU' },
    },
  },

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          editUrl: 'https://github.com/samithahansaka/dropup/tree/main/docs-site/',
          showLastUpdateAuthor: true,
          showLastUpdateTime: true,
        },
        blog: false, // Disable blog
        theme: {
          customCss: './src/css/custom.css',
        },
        sitemap: {
          lastmod: 'date',
          changefreq: 'weekly',
          priority: 0.5,
          ignorePatterns: ['/tags/**'],
          filename: 'sitemap.xml',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'img/dropup-social-card.png',
    colorMode: {
      defaultMode: 'light',
      respectPrefersColorScheme: true,
    },
    // Algolia search (can be configured later)
    // algolia: {
    //   appId: 'YOUR_APP_ID',
    //   apiKey: 'YOUR_API_KEY',
    //   indexName: 'dropup',
    // },
    navbar: {
      title: 'Dropup',
      logo: {
        alt: 'Dropup Logo',
        src: 'img/logo.svg',
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'docsSidebar',
          position: 'left',
          label: 'Documentation',
        },
        {
          href: 'https://codesandbox.io/p/sandbox/2q74hf',
          label: 'Demo',
          position: 'left',
        },
        {
          type: 'localeDropdown',
          position: 'right',
        },
        {
          href: 'https://www.npmjs.com/package/@samithahansaka/dropup',
          label: 'npm',
          position: 'right',
        },
        {
          href: 'https://github.com/samithahansaka/dropup',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Documentation',
          items: [
            { label: 'Getting Started', to: '/docs/getting-started' },
            { label: 'API Reference', to: '/docs/api/use-dropup' },
            { label: 'Examples', to: '/docs/examples/basic' },
          ],
        },
        {
          title: 'Modules',
          items: [
            { label: 'Cloud Storage', to: '/docs/modules/cloud' },
            { label: 'Image Processing', to: '/docs/modules/image' },
            { label: 'TUS Protocol', to: '/docs/modules/tus' },
            { label: 'React Native', to: '/docs/modules/native' },
          ],
        },
        {
          title: 'Community',
          items: [
            {
              label: 'GitHub Issues',
              href: 'https://github.com/samithahansaka/dropup/issues',
            },
            {
              label: 'GitHub Discussions',
              href: 'https://github.com/samithahansaka/dropup/discussions',
            },
          ],
        },
        {
          title: 'More',
          items: [
            {
              label: 'npm Package',
              href: 'https://www.npmjs.com/package/@samithahansaka/dropup',
            },
            {
              label: 'CodeSandbox Demo',
              href: 'https://codesandbox.io/p/sandbox/2q74hf',
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Samitha Widanage. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash', 'json', 'typescript'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
