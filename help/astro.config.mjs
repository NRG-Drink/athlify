import { existsSync } from 'node:fs'
import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import starlightImageZoom from 'starlight-image-zoom'
import starlightLinksValidator from 'starlight-links-validator'

const pageExists = (path) => existsSync(new URL(`./src/content/docs/${path}`, import.meta.url))

/** A sidebar entry appears with its first page, so the site never lists an empty one. */
const section = (label, directory, badge) =>
  pageExists(directory) ? [{ label, badge, collapsed: true, items: [{ autogenerate: { directory } }] }] : []
const page = (label, slug) =>
  pageExists(`${slug}.md`) || pageExists(`${slug}.mdx`) ? [{ label, slug }] : []

export default defineConfig({
  // The GitHub Pages address. Change both values for a custom domain.
  site: 'https://nrg-drink.github.io',
  base: '/athlify',
  integrations: [
    starlight({
      title: 'Athlify Help',
      favicon: '/favicon.svg',
      logo: { src: './public/favicon.svg' },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/NRG-Drink/athlify' }],
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
      },
      sidebar: [
        ...section('Getting started', 'getting-started'),
        ...section('Connect your data', 'connect-your-data'),
        ...section('Dashboard', 'dashboard'),
        ...section('Activities', 'activities'),
        ...section('Garage', 'garage'),
        ...page('Body-Stats', 'body-stats'),
        ...page('Events', 'events'),
        ...section('TSS, fitness and form', 'training'),
        ...section('Tables, filters and views', 'tables'),
        ...section('Settings and account', 'settings'),
        ...page('Terms', 'terms'),
        ...page('FAQ', 'faq'),
        ...section('Host Athlify', 'host', 'Server'),
      ],
      // Both lists of the page's headings mark the same entry, also while the drop-down is in the header.
      components: { TableOfContents: './src/components/TableOfContents.astro' },
      // Previous and next links would only repeat the sidebar label "Overview".
      pagination: false,
      customCss: [
        '@fontsource-variable/inter',
        '@fontsource/barlow-semi-condensed/600.css',
        '@fontsource/barlow-semi-condensed/700.css',
        './src/styles/theme.css',
        './src/styles/code.css',
      ],
      // A caption would cover the lower part of a tall picture.
      plugins: [starlightLinksValidator(), starlightImageZoom({ showCaptions: false })],
    }),
  ],
})
