import { vi } from 'vitest'

function mockViewport(matchingFeature: 'min-width' | 'max-width') {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: query.includes(matchingFeature),
        media: query,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  )
}

export function mockPhoneViewport() {
  mockViewport('max-width')
}

export function mockWideViewport() {
  mockViewport('min-width')
}
