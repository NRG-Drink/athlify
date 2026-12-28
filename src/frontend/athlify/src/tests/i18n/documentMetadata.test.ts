import i18n from 'i18next'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import indexHtml from '../../../index.html?raw'
import robotsTxt from '../../../public/robots.txt?raw'
import de from '../../i18n/locales/de.json'
import en from '../../i18n/locales/en.json'

describe('search engine blocking', () => {
  it('disallows every crawler in robots.txt', () => {
    expect(robotsTxt).toContain('User-agent: *')
    expect(robotsTxt).toContain('Disallow: /')
  })

  it('asks search engines not to index the app shell', () => {
    expect(indexHtml).toContain('<meta name="robots" content="noindex, nofollow, noarchive" />')
  })

  it('ships the English description in the app shell', () => {
    expect(indexHtml).toContain(`<meta name="description" content="${en.translation.meta.description}" />`)
  })
})

describe('document metadata', () => {
  let description: HTMLMetaElement

  beforeEach(() => {
    description = document.createElement('meta')
    description.name = 'description'
    document.head.appendChild(description)
  })

  afterEach(() => {
    description.remove()
  })

  it('follows the UI language in the html lang attribute and the description', async () => {
    await i18n.changeLanguage('en')
    expect(document.documentElement.lang).toBe('en')
    expect(description.content).toBe(en.translation.meta.description)

    await i18n.changeLanguage('de')
    expect(document.documentElement.lang).toBe('de')
    expect(description.content).toBe(de.translation.meta.description)
  })
})
