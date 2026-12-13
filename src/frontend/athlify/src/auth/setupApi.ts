import { authUrl, readRetryAfterSeconds } from './api'
/** One error of the setup endpoint's body, `{ code, field, values }`. */
export interface SetupErrorBody {
  code: string
  field?: string | null
  values?: Record<string, unknown> | null
}

export type SetupOutcome =
  | { kind: 'created' }
  | { kind: 'throttled'; retryAfterSeconds: number | null }
  | { kind: 'rejected'; status: number; errors: SetupErrorBody[] }

/** Sends the setup form; a network failure or an unreadable answer rejects. */
export async function submitSetup(body: object): Promise<SetupOutcome> {
  const response = await fetch(authUrl('setup'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (response.status === 201) return { kind: 'created' }
  if (response.status === 429) {
    return { kind: 'throttled', retryAfterSeconds: readRetryAfterSeconds(response) }
  }
  if (response.status >= 500) throw new Error('The server could not complete the setup.')

  const result: unknown = await response.json()
  const errors =
    typeof result === 'object' &&
    result !== null &&
    'errors' in result &&
    Array.isArray(result.errors)
      ? (result.errors as SetupErrorBody[])
      : []
  return { kind: 'rejected', status: response.status, errors }
}
