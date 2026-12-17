import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authEvents } from '../../../auth/events'
import { refreshAccessToken } from '../../../auth/refresh'
import { tokenStore } from '../../../auth/tokenStore'
import {
  deleteEquipmentPhoto,
  getEquipmentPhoto,
  putEquipmentPhoto,
} from '../../../features/garage/equipmentPhotoApi'

vi.mock('../../../auth/refresh', () => ({
  refreshAccessToken: vi.fn(),
}))

vi.mock('../../../auth/tokenStore', () => ({
  tokenStore: {
    get: vi.fn(),
    getExpiry: vi.fn(),
    clear: vi.fn(),
  },
}))

describe('equipmentPhotoApi', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    vi.resetAllMocks()
    vi.stubGlobal('fetch', fetchMock)
    vi.mocked(tokenStore.get).mockReturnValue('current-token')
    vi.mocked(tokenStore.getExpiry).mockReturnValue(Date.now() + 60_000)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sends authenticated photo requests with the supplied abort signal', async () => {
    fetchMock.mockResolvedValue(new Response(new Blob(['photo']), { status: 200 }))
    const controller = new AbortController()

    const photo = await getEquipmentPhoto('bike', 'bike uid', controller.signal)

    expect(photo).toBeInstanceOf(Blob)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/bikes/bike%20uid/photo',
      expect.objectContaining({
        method: 'GET',
        credentials: 'include',
        headers: { Authorization: 'Bearer current-token' },
        signal: controller.signal,
      }),
    )
  })

  it('refreshes an expired authorization once and retries the upload', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    vi.mocked(refreshAccessToken).mockResolvedValue('refreshed-token')

    await putEquipmentPhoto(
      'bike',
      'bike-uid',
      new File(['photo'], 'bike.png', { type: 'image/png' }),
    )

    expect(refreshAccessToken).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[1]?.[1]?.headers).toEqual({
      Authorization: 'Bearer refreshed-token',
      'Content-Type': 'image/png',
    })
  })

  it('dispatches session expiry and sends no request when refresh returns no token', async () => {
    const onExpired = vi.fn()
    authEvents.addEventListener('session-expired', onExpired)
    vi.mocked(tokenStore.get).mockReturnValue(null)
    vi.mocked(refreshAccessToken).mockResolvedValue(null)

    await expect(
      getEquipmentPhoto('bike', 'bike-uid', new AbortController().signal),
    ).rejects.toThrow('The session has expired.')

    expect(fetchMock).not.toHaveBeenCalled()
    expect(onExpired).toHaveBeenCalledOnce()
    authEvents.removeEventListener('session-expired', onExpired)
  })

  it('reads a missing photo as none and deletes with the DELETE method', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }))
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))

    expect(await getEquipmentPhoto('bike', 'uid', new AbortController().signal)).toBeNull()
    await deleteEquipmentPhoto('bike', 'uid')

    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'DELETE' })
  })

  it('rejects a failed request', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }))

    await expect(getEquipmentPhoto('bike', 'uid', new AbortController().signal)).rejects.toThrow(
      '500',
    )
    await expect(deleteEquipmentPhoto('bike', 'uid')).rejects.toThrow('500')
  })

  it('addresses gadget photos under the gadget route', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await putEquipmentPhoto(
      'gadget',
      'gadget uid',
      new File(['photo'], 'g.png', { type: 'image/png' }),
    )
    await deleteEquipmentPhoto('gadget', 'gadget uid')

    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      '/api/gadgets/gadget%20uid/photo',
      '/api/gadgets/gadget%20uid/photo',
    ])
  })
})
