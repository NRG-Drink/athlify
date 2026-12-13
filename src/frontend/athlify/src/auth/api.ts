const configuredApiUrl = import.meta.env.VITE_API_URL ?? ''
const apiUrl = configuredApiUrl.replace(/\/$/, '')
const configuredGraphqlUrl = import.meta.env.VITE_GRAPHQL_ENDPOINT

export function authUrl(path: 'login' | 'logout' | 'refresh' | 'setup' | 'setup/status'): string {
  return `${apiUrl}/auth/${path}`
}

export function graphqlUrl(): string {
  return configuredGraphqlUrl ?? `${apiUrl}/graphql`
}

export function readRetryAfterSeconds(response: Response): number | null {
  const seconds = Number(response.headers.get('Retry-After') ?? '')
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null
}

export interface AccessTokenResponse {
  token: string
  expiresAt: string
}

export async function readAccessTokenResponse(response: Response): Promise<AccessTokenResponse> {
  const result: unknown = await response.json()
  if (
    typeof result !== 'object' ||
    result === null ||
    !('token' in result) ||
    typeof result.token !== 'string' ||
    !('expiresAt' in result) ||
    typeof result.expiresAt !== 'string'
  ) {
    throw new Error('The authentication server returned an invalid token response.')
  }

  return { token: result.token, expiresAt: result.expiresAt }
}
