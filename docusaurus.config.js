// @ts-check
// EpikDoc internal knowledge base — Docusaurus config.
// Renders docs/ into a searchable site. Deployed on Vercel.

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'EpikDoc Knowledge Base',
  tagline: 'PRDs, architecture decisions, and engineering docs — the source of truth.',
  favicon: 'img/favicon.ico',

  url: 'https://docs.epikdoc.ai',
  baseUrl: '/',

  organizationName: 'Doc-Shnkr',
  projectName: 'Docomax',

  onBrokenLinks: 'warn',
  onBrokenMarkdownLinks: 'warn',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          routeBasePath: '/', // docs are the homepage
          sidebarPath: './sidebars.js',
          editUrl: 'https://github.com/Doc-Shnkr/Docomax/edit/main/',
          showLastUpdateTime: true,
          showLastUpdateAuthor: true,
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/og-image.png',
      colorMode: {
        defaultMode: 'light',
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: 'EpikDoc KB',
        logo: {
          alt: 'EpikDoc',
          src: 'img/logo.svg',
        },
        items: [
          { type: 'docSidebar', sidebarId: 'kbSidebar', position: 'left', label: 'Docs' },
          { to: '/prd/', label: 'PRDs', position: 'left' },
          { to: '/adr/', label: 'ADRs', position: 'left' },
          { to: '/engineering/architecture-overview', label: 'Engineering', position: 'left' },
          { href: 'https://github.com/Doc-Shnkr/Docomax', label: 'GitHub', position: 'right' },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Knowledge Base',
            items: [
              { label: 'Overview', to: '/' },
              { label: 'Products', to: '/products/epikdoc-pro' },
              { label: 'PRDs', to: '/prd/' },
              { label: 'ADRs', to: '/adr/' },
            ],
          },
          {
            title: 'EpikDoc',
            items: [
              { label: 'epikdoc.ai', href: 'https://www.epikdoc.ai' },
              { label: 'epikdoc Pro', href: 'https://pro.epikdoc.ai' },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} EpikDoc AI. Internal — confidential.`,
      },
      prism: {
        theme: require('prism-react-renderer').themes.github,
        darkTheme: require('prism-react-renderer').themes.dracula,
      },
    }),
};

module.exports = config;
