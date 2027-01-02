import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, expect, vi } from 'vitest'
import i18n from 'i18next'
import '../i18n'
import { toaster } from '../components/ui/toaster'

// Coverage instrumentation and parallel workers make async UI slower than the 1 s default of waitFor.
configure({ asyncUtilTimeout: 10000 })

// jsdom lacks these browser APIs; next-themes and Ark UI (Chakra) call them.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

Document.prototype.elementFromPoint ??= () => null
Element.prototype.scrollTo ??= () => {}
Element.prototype.scrollIntoView ??= () => {}

// AG Grid only logs a module that is not registered; the grid then silently lacks that feature.
const agGridMessages: string[] = []
const missingModuleMessage = /^AG Grid: error #(200|272)\b/

beforeEach(() => {
  for (const level of ['error', 'warn'] as const) {
    const log = console[level].bind(console)
    vi.spyOn(console, level).mockImplementation((...args: unknown[]) => {
      const message = String(args[0])
      if (missingModuleMessage.test(message)) agGridMessages.push(message)
      log(...args)
    })
  }
})

afterEach(() => {
  expect(agGridMessages.splice(0)).toEqual([])
})

beforeAll(() => {
  document.body.innerHTML = ''
  window.localStorage.clear()
  window.sessionStorage.clear()
})

beforeEach(async () => {
  await i18n.changeLanguage('de')
})

afterEach(() => {
  cleanup()
  // A modal that is still open when a test ends leaves these on <body>, which would block the
  // pointer interactions of the next test.
  document.body.removeAttribute('style')
  document.body.removeAttribute('data-inert')
  // The toaster is a module-level store: a toast of one test would otherwise show in the next.
  toaster.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

// Pages remember their filters in the browser; a test must not see the filters of the one before.
afterEach(() => {
  window.localStorage.clear()
})
