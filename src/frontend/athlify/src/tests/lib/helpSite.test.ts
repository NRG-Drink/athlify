import { afterEach, describe, expect, test, vi } from 'vitest'

async function loadHelpSiteUrl() {
  vi.resetModules()
  return (await import('../../lib/helpSite')).helpSiteUrl
}

describe('helpSiteUrl', () => {
  afterEach(() => vi.unstubAllEnvs())

  test('is the published help site by default', async () => {
    vi.stubEnv('VITE_HELP_SITE_URL', '')
    expect(await loadHelpSiteUrl()).toBe('https://nrg-drink.github.io/athlify/')
  })

  test('comes from the build setting', async () => {
    vi.stubEnv('VITE_HELP_SITE_URL', 'https://help.example.com/')
    expect(await loadHelpSiteUrl()).toBe('https://help.example.com/')
  })
})
