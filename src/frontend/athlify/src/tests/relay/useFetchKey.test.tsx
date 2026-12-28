import { act, render, renderHook } from '@testing-library/react'
import { Suspense, use } from 'react'
import { describe, expect, it } from 'vitest'
import { useFetchKey } from '../../relay/useFetchKey'

describe('useFetchKey', () => {
  it('keeps the key while a mount has not committed, so the query is not sent again', async () => {
    const keys: number[] = []
    let resolve = () => {}
    const pending = new Promise<void>((done) => {
      resolve = done
    })
    function Page() {
      const [fetchKey] = useFetchKey()
      keys.push(fetchKey)
      use(pending)
      return null
    }

    await act(async () => {
      render(
        <Suspense fallback={null}>
          <Page />
        </Suspense>,
      )
    })
    await act(async () => resolve())

    expect(keys.length).toBeGreaterThan(1)
    expect(new Set(keys).size).toBe(1)
  })

  it('gives every later mount and every retry a new key', () => {
    const first = renderHook(() => useFetchKey())
    const [firstKey, retry] = first.result.current
    act(() => retry())
    const retried = first.result.current[0]
    first.unmount()
    const remounted = renderHook(() => useFetchKey()).result.current[0]

    expect(retried).toBeGreaterThan(firstKey)
    expect(remounted).toBeGreaterThan(retried)
  })
})
