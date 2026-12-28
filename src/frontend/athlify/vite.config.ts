import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { VitePWA, type ManifestOptions } from 'vite-plugin-pwa'
import { existsSync, readFileSync } from 'node:fs'
import en from './src/i18n/locales/en.json' with { type: 'json' }
import { paths } from './src/navigation/paths.ts'
import { night } from './src/theme/palette.ts'

// Aspire injects this via WithReference(api); it is not VITE_-prefixed, so it
// stays server-side here instead of leaking into client bundles.
// The fallback must be the API (5095, see launchSettings.json), never this dev server's
// own port: a proxy that targets itself never answers, so /auth/refresh spins forever.
const injectedApiOrigin = process.env['services__cs-api__http__0']
const apiOrigin = injectedApiOrigin ?? process.env['VITE_DEV_API_ORIGIN'] ?? 'http://localhost:5095'
if (injectedApiOrigin === undefined) {
  console.warn(`[vite] services__cs-api__http__0 is not set; proxying /auth and /graphql to ${apiOrigin}. Start through the AppHost to use the injected API endpoint.`)
}

// Serves HTTPS when the ASP.NET dev certificate was exported here (see docs/CONFIGURATION.md); Wahoo may require an HTTPS redirect address.
const certFile = '.certs/dev.pem'
const keyFile = '.certs/dev.key'
const https =
  existsSync(certFile) && existsSync(keyFile)
    ? { cert: readFileSync(certFile), key: readFileSync(keyFile) }
    : undefined

/** A manifest has one language, so the install metadata is English like index.html. */
const manifest: Partial<ManifestOptions> = {
  id: paths.root,
  name: 'Athlify',
  short_name: 'Athlify',
  description: en.translation.meta.description,
  lang: 'en',
  start_url: paths.root,
  scope: paths.root,
  display: 'standalone',
  theme_color: night.panel,
  background_color: night.canvas,
  icons: [
    { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
  shortcuts: [
    { name: en.translation.nav.bodyStats, url: paths.bodyStats },
    { name: en.translation.nav.garage, url: paths.garage },
  ],
}

/** Paths the backend answers itself; the service worker must not answer them with the app shell. */
const serverPaths = /^\/(api|graphql|auth|health)(\/|$)/

/** Libraries every page needs; their own chunk stays cached across releases that do not update them. */
const vendorPackages = /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|react-relay|relay-runtime|i18next|react-i18next)[\\/]/

/** Above the size of the largest script; a larger file would be missing from the precache and fail the build. */
const PRECACHE_FILE_LIMIT_BYTES = 5 * 1024 * 1024

export default defineConfig({
  plugins: [
    react(),
    babel({ plugins: ['relay'] }),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest,
      workbox: {
        maximumFileSizeToCacheInBytes: PRECACHE_FILE_LIMIT_BYTES,
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [serverPaths],
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'vendor', test: vendorPackages }] },
      },
    },
  },
  server: {
    https,
    proxy: {
      '/auth': {
        target: apiOrigin,
        changeOrigin: true,
      },
      '/api': {
        target: apiOrigin,
        changeOrigin: true,
      },
      '/graphql': {
        target: apiOrigin,
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    testTimeout: 15_000,
    // Half the cores: a worker per core spawned 40+ workers on a big machine and starved the rest, while 4 workers doubled the run time.
    maxWorkers: '50%',
  },
})
