import { authEvents } from '../../auth/events'
import { refreshAccessToken } from '../../auth/refresh'
import { tokenStore } from '../../auth/tokenStore'

const TOKEN_EXPIRY_SKEW_MS = 30_000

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

async function send(url: string, method: 'PUT' | 'DELETE', body?: File): Promise<Response> {
  const request = async (token: string) =>
    fetch(url, {
      method,
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': body.type } : {}),
      },
      body,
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

export async function uploadPhoto(url: string, file: File): Promise<void> {
  const response = await send(url, 'PUT', file)
  if (!response.ok) throw new Error(`Photo upload failed with status ${response.status}.`)
}

export async function removePhoto(url: string): Promise<void> {
  const response = await send(url, 'DELETE')
  if (!response.ok) throw new Error(`Photo removal failed with status ${response.status}.`)
}
