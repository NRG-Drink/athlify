import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authEvents } from '../../../auth/events'
import { refreshAccessToken } from '../../../auth/refresh'
import { tokenStore } from '../../../auth/tokenStore'
import { deleteEquipmentPhoto, putEquipmentPhoto } from '../../../features/garage/equipmentPhotoApi'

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

  it('sends authenticated photo requests', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await deleteEquipmentPhoto('bike', 'bike uid')

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/bikes/bike%20uid/photo',
      expect.objectContaining({
        method: 'DELETE',
        credentials: 'include',
        headers: { Authorization: 'Bearer current-token' },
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

    await expect(deleteEquipmentPhoto('bike', 'bike-uid')).rejects.toThrow(
      'The session has expired.',
    )

    expect(fetchMock).not.toHaveBeenCalled()
    expect(onExpired).toHaveBeenCalledOnce()
    authEvents.removeEventListener('session-expired', onExpired)
  })

  it('rejects a failed request', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }))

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
