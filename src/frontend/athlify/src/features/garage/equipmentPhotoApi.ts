import { authEvents } from '../../auth/events'
import { refreshAccessToken } from '../../auth/refresh'
import { tokenStore } from '../../auth/tokenStore'

const TOKEN_EXPIRY_SKEW_MS = 30_000

const photoPaths = { bike: 'bikes', gadget: 'gadgets' } as const

export type PhotoOwnerKind = keyof typeof photoPaths

async function accessToken(): Promise<string> {
  const token = tokenStore.get()
  const expiry = tokenStore.getExpiry()
  const current =
    token && (expiry === null || expiry - Date.now() > TOKEN_EXPIRY_SKEW_MS)
      ? token
      : await refreshAccessToken()

  if (!current) {
    authEvents.dispatchEvent(new Event('session-expired'))
    throw new Error('The session has expired.')
  }

  return current
}

async function send(
  kind: PhotoOwnerKind,
  uid: string,
  method: 'GET' | 'PUT' | 'DELETE',
  body?: File,
  signal?: AbortSignal,
): Promise<Response> {
  const request = async (token: string) =>
    fetch(`/api/${photoPaths[kind]}/${encodeURIComponent(uid)}/photo`, {
      method,
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': body.type } : {}),
      },
      body,
      signal,
    })

  let token = await accessToken()
  let response = await request(token)
  if (response.status === 401) {
    token = (await refreshAccessToken()) ?? ''
    if (!token) {
      tokenStore.clear()
      authEvents.dispatchEvent(new Event('session-expired'))
      throw new Error('The session has expired.')
    }

    response = await request(token)
    if (response.status === 401) {
      tokenStore.clear()
      authEvents.dispatchEvent(new Event('session-expired'))
      throw new Error('The session has expired.')
    }
  }

  return response
}

export async function getEquipmentPhoto(
  kind: PhotoOwnerKind,
  uid: string,
  signal: AbortSignal,
): Promise<Blob | null> {
  const response = await send(kind, uid, 'GET', undefined, signal)
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Photo request failed with status ${response.status}.`)
  return response.blob()
}

export async function putEquipmentPhoto(
  kind: PhotoOwnerKind,
  uid: string,
  file: File,
): Promise<void> {
  const response = await send(kind, uid, 'PUT', file)
  if (!response.ok) throw new Error(`Photo upload failed with status ${response.status}.`)
}

export async function deleteEquipmentPhoto(kind: PhotoOwnerKind, uid: string): Promise<void> {
  const response = await send(kind, uid, 'DELETE')
  if (!response.ok) throw new Error(`Photo removal failed with status ${response.status}.`)
}
