import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import starlightLinksValidator from 'starlight-links-validator'

const section = (label, directory) => ({ label, items: [{ autogenerate: { directory } }] })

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
        section('Getting started', 'getting-started'),
        section('Connect your data', 'connect-your-data'),
        section('Activities', 'activities'),
        section('Garage and equipment', 'garage'),
        section('Settings and account', 'settings'),
        { label: 'FAQ', slug: 'faq' },
      ],
      // Previous and next links would only repeat the sidebar label "Overview".
      pagination: false,
      customCss: [
        '@fontsource-variable/inter',
        '@fontsource/barlow-semi-condensed/600.css',
        './src/styles/theme.css',
      ],
      plugins: [starlightLinksValidator()],
    }),
  ],
})
