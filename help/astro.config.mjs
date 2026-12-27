import { existsSync } from 'node:fs'
import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import starlightImageZoom from 'starlight-image-zoom'
import starlightLinksValidator from 'starlight-links-validator'

const pageExists = (path) => existsSync(new URL(`./src/content/docs/${path}`, import.meta.url))

/** A sidebar entry appears with its first page, so the site never lists an empty one. */
const section = (label, directory) =>
  pageExists(directory) ? [{ label, collapsed: true, items: [{ autogenerate: { directory } }] }] : []
const page = (label, slug, badge) =>
  pageExists(`${slug}.md`) || pageExists(`${slug}.mdx`) ? [{ label, slug, badge }] : []
const folder = (label, directory, badge) =>
  pageExists(directory) ? [{ label, badge, items: [{ autogenerate: { directory } }] }] : []

/** Addresses of pages that moved, without the base path, mapped to their new address. */
const moved = {
  '/getting-started/tour': 'getting-started/features/',
  '/getting-started/on-your-phone': 'faq/#is-there-an-app-for-my-phone',
  '/connect-your-data': 'how-it-works/wahoo-sync/',
  '/connect-your-data/connect-wahoo': 'settings/connect-wahoo/',
  '/connect-your-data/import-rides': 'activities/import-rides/',
  '/activities/fields': 'activities/add-and-edit/#all-values-of-a-ride',
  '/garage/photos': 'controls/photos/',
  '/garage/how-distance-is-counted': 'how-it-works/distance/',
  '/dashboard/charts-and-table': 'controls/charts/',
  '/tables': 'controls/tables/',
  '/tables/edit': 'controls/tables/',
  '/tables/columns': 'controls/tables/#show-or-hide-columns',
  '/tables/find': 'controls/find/',
  '/tables/saved-views': 'controls/saved-views/',
  '/training/tss': 'training/#tss-how-hard-was-a-ride',
  '/training/fitness-fatigue-form': 'training/#fitness-fatigue-and-form',
  '/training/race-example': 'training/#example-training-for-a-race',
  '/settings/manage-users': 'user-management/',
}
const base = '/athlify'

export default defineConfig({
  // The GitHub Pages address. Change both values for a custom domain.
  site: 'https://nrg-drink.github.io',
  base,
  redirects: Object.fromEntries(Object.entries(moved).map(([from, to]) => [from, `${base}/${to}`])),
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
        ...folder('Getting started', 'getting-started'),
        {
          label: 'The app',
          items: [
            ...section('Dashboard', 'dashboard'),
            ...section('Activities', 'activities'),
            ...section('Garage', 'garage'),
            ...section('Body-Stats', 'body-stats'),
            ...section('Events', 'events'),
            ...section('Settings', 'settings'),
            ...page('User management', 'user-management', 'Administrator'),
          ],
        },
        ...folder('Shared controls', 'controls'),
        {
          label: 'How it works',
          items: [{ autogenerate: { directory: 'how-it-works' } }, ...page('TSS, Fitness and form', 'training')],
        },
        {
          label: 'Help',
          items: [...page('Troubleshooting', 'troubleshooting'), ...page('FAQ', 'faq'), ...page('Terms', 'terms')],
        },
        ...folder('Run a server', 'host'),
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
