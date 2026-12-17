import { ownValue, type GraphQLErrorLike } from '../../lib/fieldErrors'

const KEYS: Readonly<Record<string, string>> = {
  WAHOO_NOT_CONFIGURED: 'wahoo.notConfigured',
  WAHOO_STATE_INVALID: 'wahoo.errors.stateInvalid',
  WAHOO_SCOPE_MISSING: 'wahoo.errors.scopeMissing',
  WAHOO_ACCOUNT_ALREADY_LINKED: 'wahoo.errors.accountTaken',
  WAHOO_CREDENTIALS_REJECTED: 'wahoo.errors.credentialsRejected',
  WAHOO_RATE_LIMITED: 'wahoo.errors.rateLimited',
  WAHOO_UNAVAILABLE: 'wahoo.errors.unavailable',
  WAHOO_NOT_CONNECTED: 'wahoo.errors.notConnected',
  WAHOO_AUTHORIZATION_REVOKED: 'wahoo.errors.revoked',
  WAHOO_SYNC_CONFLICT: 'wahoo.errors.syncConflict',
}

export function wahooErrorKeyForCode(code: unknown): string {
  return ownValue(KEYS, code) ?? 'wahoo.errors.generic'
}

/** The i18n key for a failed Wahoo mutation; server messages are never shown. */
export function wahooErrorKey(errors: readonly GraphQLErrorLike[]): string {
  return wahooErrorKeyForCode(errors[0]?.extensions?.code)
}
