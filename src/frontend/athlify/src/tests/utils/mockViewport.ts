import { vi } from 'vitest'

type ChangeListener = (event: MediaQueryListEvent) => void

function mockViewport(
  matches: (query: string) => boolean,
  listeners = new Map<ChangeListener, string>(),
) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        get matches() {
          return matches(query)
        },
        media: query,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: (_: string, listener: ChangeListener) => listeners.set(listener, query),
        removeEventListener: (_: string, listener: ChangeListener) => listeners.delete(listener),
      }) as unknown as MediaQueryList,
  )
}

export function mockPhoneViewport() {
  mockViewport((query) => query.includes('max-width'))
}

export function mockWideViewport() {
  mockViewport((query) => query.includes('min-width'))
}

export function mockResizableViewport(initialRem: number) {
  let width = initialRem
  const listeners = new Map<ChangeListener, string>()
  const matches = (query: string) => {
    const min = /min-width:\s*([\d.]+)(rem|px)/.exec(query)
    if (!min) return false
    return Number(min[1]) / (min[2] === 'px' ? 16 : 1) <= width
  }
  mockViewport(matches, listeners)
  return (rem: number) => {
    width = rem
    for (const [listener, query] of listeners) {
      listener({ media: query, matches: matches(query) } as MediaQueryListEvent)
    }
  }
}
