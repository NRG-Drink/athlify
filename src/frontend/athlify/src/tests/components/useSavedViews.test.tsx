import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  copiedSavedViewName,
  useSavedViews,
  type SavedViewCodec,
} from '../../components/saved-views/useSavedViews'
import { relayHookWrapper, type Handler } from '../utils/relay'
import {
  COLOR_SAVED_VIEW,
  createSavedViewsServer,
  DELETE_SAVED_VIEW,
  UPDATE_SAVED_VIEW,
  SAVE_SAVED_VIEW,
  SAVED_VIEWS_QUERY,
  type ServerSavedView,
} from '../utils/savedViews'

type View = { search: string }

const codec: SavedViewCodec<View> = {
  version: 2,
  parse: (data, version) =>
    version === 2 && typeof (data as { search?: unknown })?.search === 'string'
      ? { search: (data as View).search }
      : null,
  serialize: ({ search }) => ({ search }),
}

const stored = (
  id: string,
  name: string,
  extra: Partial<ServerSavedView> = {},
): ServerSavedView => ({
  id,
  scope: 'DASHBOARD',
  name,
  version: 2,
  data: { search: `?name=${name}` },
  ...extra,
})

function renderViews(handler: Handler) {
  const { wrapper, calls } = relayHookWrapper(handler)
  const rendered = renderHook(() => useSavedViews('DASHBOARD', codec), { wrapper })
  return { ...rendered, calls }
}

const failure = { data: null, errors: [{ message: 'server text', extensions: { code: 'X' } }] }

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useSavedViews', () => {
  it('loads the views of its scope and starts in the loading state', async () => {
    const { result, calls } = renderViews(createSavedViewsServer([stored('a', 'Week')]).handle)

    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('ready'))

    expect(result.current.items).toEqual([
      { id: 'a', name: 'Week', search: '?name=Week', color: null },
    ])
    expect(calls(SAVED_VIEWS_QUERY)).toEqual([{ scope: 'DASHBOARD' }])
  })

  it('is ready with no views when the user has none', async () => {
    const { result } = renderViews(createSavedViewsServer().handle)

    await waitFor(() => expect(result.current.status).toBe('ready'))

    expect(result.current.items).toEqual([])
  })

  it('skips views with another payload version or a payload it cannot read', async () => {
    const { result } = renderViews(
      createSavedViewsServer([
        stored('a', 'Current'),
        stored('b', 'Older', { version: 1 }),
        stored('c', 'Broken', { data: { other: true } }),
      ]).handle,
    )

    await waitFor(() => expect(result.current.status).toBe('ready'))

    expect(result.current.items.map(({ id }) => id)).toEqual(['a'])
  })

  it('reports a failed load and loads again on retry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const server = createSavedViewsServer([stored('a', 'Week')])
    let fail = true
    const { result } = renderViews((operation, variables) =>
      fail ? Promise.reject(new Error('offline')) : server.handle(operation, variables),
    )

    await waitFor(() => expect(result.current.status).toBe('error'))
    fail = false
    act(() => result.current.retry())

    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.items).toHaveLength(1)
  })

  it('saves a new view with the codec version and payload', async () => {
    const server = createSavedViewsServer()
    const { result, calls } = renderViews(server.handle)
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      expect(await result.current.save('Month', { search: '?period=month' })).toBe('SavedView:1')
    })

    expect(calls(SAVE_SAVED_VIEW)).toEqual([
      {
        input: {
          scope: 'DASHBOARD',
          name: 'Month',
          color: null,
          version: 2,
          data: { search: '?period=month' },
        },
      },
    ])
    expect(result.current.items).toMatchObject([{ name: 'Month', search: '?period=month' }])
    expect(result.current.changeError).toBeNull()
  })

  it('replaces a view that the server updated under the same name', async () => {
    const server = createSavedViewsServer([stored('SavedView:1', 'Week')])
    const { result } = renderViews(server.handle)
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      await result.current.save('Week', { search: '?changed' })
    })

    expect(result.current.items).toEqual([
      { id: 'SavedView:1', name: 'Week', search: '?changed', color: null },
    ])
  })

  it('sets a colour at once and resets it to automatic', async () => {
    const server = createSavedViewsServer([stored('a', 'Week')])
    const { result, calls } = renderViews(server.handle)
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      expect(await result.current.recolor('a', 'TEAL')).toBe(true)
    })
    expect(result.current.items[0]?.color).toBe('TEAL')
    await act(async () => {
      await result.current.recolor('a', null)
    })

    expect(result.current.items[0]?.color).toBeNull()
    expect(calls(COLOR_SAVED_VIEW)).toEqual([
      { id: 'a', color: 'TEAL' },
      { id: 'a', color: null },
    ])
  })

  it('puts the colour back when it cannot be stored', async () => {
    const server = createSavedViewsServer([stored('a', 'Week', { color: 'RED' })])
    const { result } = renderViews((operation, variables) =>
      operation === COLOR_SAVED_VIEW
        ? Promise.resolve(failure)
        : server.handle(operation, variables),
    )
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      expect(await result.current.recolor('a', 'BLUE')).toBe(false)
    })

    expect(result.current.items[0]?.color).toBe('RED')
    expect(result.current.changeError).toBe('update')
  })

  it('deletes a view', async () => {
    const server = createSavedViewsServer([stored('a', 'Week'), stored('b', 'Month')])
    const { result, calls } = renderViews(server.handle)
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      expect(await result.current.remove('a')).toBe(true)
    })

    expect(calls(DELETE_SAVED_VIEW)).toEqual([{ id: 'a' }])
    expect(result.current.items.map(({ id }) => id)).toEqual(['b'])
  })

  it('reports a failed save, a reached limit and a failed delete', async () => {
    const server = createSavedViewsServer([stored('a', 'Week')])
    let saveResponse: unknown = failure
    const { result } = renderViews((operation, variables) => {
      if (operation === SAVE_SAVED_VIEW) return saveResponse
      if (operation === DELETE_SAVED_VIEW) return failure
      return server.handle(operation, variables)
    })
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      expect(await result.current.save('Month', { search: '' })).toBeNull()
    })
    expect(result.current.changeError).toBe('save')

    saveResponse = {
      data: null,
      errors: [
        {
          message: 'server text',
          extensions: { code: 'VALIDATION_ERROR', field: 'name', rule: 'LIMIT_REACHED' },
        },
      ],
    }
    await act(async () => {
      await result.current.save('Month', { search: '' })
    })
    expect(result.current.changeError).toBe('limit')

    await act(async () => {
      expect(await result.current.remove('a')).toBe(false)
    })
    expect(result.current.changeError).toBe('delete')
    expect(result.current.items).toHaveLength(1)
  })

  it('replaces the payload of a view by id and announces it', async () => {
    const server = createSavedViewsServer([stored('a', 'Week'), stored('b', 'Month')])
    const { result, calls } = renderViews(server.handle)
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      expect(await result.current.update('a', { search: '?changed' })).toBe(true)
    })

    expect(calls(UPDATE_SAVED_VIEW)).toEqual([
      { id: 'a', input: { name: null, version: 2, data: { search: '?changed' } } },
    ])
    expect(result.current.items).toEqual([
      { id: 'a', name: 'Week', search: '?changed', color: null },
      { id: 'b', name: 'Month', search: '?name=Month', color: null },
    ])
    expect(result.current.notice).toBe('updated')
    expect(result.current.changeError).toBeNull()
  })

  it('renames a view together with its payload and announces it', async () => {
    const server = createSavedViewsServer([stored('a', 'Week')])
    const { result, calls } = renderViews(server.handle)
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      expect(await result.current.update('a', { search: '?changed' }, 'Weekly')).toBe(true)
    })

    expect(calls(UPDATE_SAVED_VIEW)).toEqual([
      { id: 'a', input: { name: 'Weekly', version: 2, data: { search: '?changed' } } },
    ])
    expect(result.current.items).toEqual([
      { id: 'a', name: 'Weekly', search: '?changed', color: null },
    ])
    expect(result.current.notice).toBe('updated')
  })

  it('reports a name that is already taken and keeps the old view', async () => {
    const server = createSavedViewsServer([stored('a', 'Week'), stored('b', 'Month')])
    const { result } = renderViews(server.handle)
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      expect(await result.current.update('a', { search: '?changed' }, 'Month')).toBe(false)
    })

    expect(result.current.changeError).toBe('nameTaken')
    expect(result.current.notice).toBeNull()
    expect(result.current.items.map(({ name, search }) => `${name}${search}`)).toEqual([
      'Week?name=Week',
      'Month?name=Month',
    ])
  })

  it('announces a created and a copied view and a deleted one', async () => {
    const server = createSavedViewsServer([stored('a', 'Week')])
    const { result } = renderViews(server.handle)
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      await result.current.save('New', { search: '' })
    })
    expect(result.current.notice).toBe('created')

    await act(async () => {
      await result.current.save('Copy', { search: '' }, 'copied')
    })
    expect(result.current.notice).toBe('copied')

    await act(async () => {
      await result.current.remove('a')
    })
    expect(result.current.notice).toBe('deleted')
  })

  it('reports a failed update and a view that no longer exists', async () => {
    const server = createSavedViewsServer([stored('a', 'Week')])
    let fail = true
    const { result } = renderViews((operation, variables) =>
      fail && operation === UPDATE_SAVED_VIEW ? failure : server.handle(operation, variables),
    )
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      expect(await result.current.update('a', { search: '' })).toBe(false)
    })
    expect(result.current.changeError).toBe('update')

    fail = false
    await act(async () => {
      expect(await result.current.update('missing', { search: '' })).toBe(false)
    })
    expect(result.current.changeError).toBe('update')
    expect(result.current.items).toEqual([
      { id: 'a', name: 'Week', search: '?name=Week', color: null },
    ])
  })
})

describe('copiedSavedViewName', () => {
  const items = (...names: string[]) => names.map((name, id) => ({ id: String(id), name }))

  it('appends the suffix and counts up while the name is taken', () => {
    expect(copiedSavedViewName('Woche', 'Kopie', items('Woche'))).toBe('Woche (Kopie)')
    expect(copiedSavedViewName('Woche', 'Kopie', items('Woche', 'Woche (Kopie)'))).toBe(
      'Woche (Kopie 2)',
    )
    expect(
      copiedSavedViewName('Woche', 'Kopie', items('Woche', 'woche (kopie)', 'Woche (Kopie 2)')),
    ).toBe('Woche (Kopie 3)')
  })

  it('shortens a long name so that the copy still fits', () => {
    const copy = copiedSavedViewName('x'.repeat(80), 'copy', items('x'.repeat(80)))

    expect(copy).toHaveLength(80)
    expect(copy.endsWith(' (copy)')).toBe(true)
  })
})
