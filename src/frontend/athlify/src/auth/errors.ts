export class AuthorizationError extends Error {
  constructor() {
    super('You do not have permission to access this resource.')
    this.name = 'AuthorizationError'
  }
}

export class SignInThrottledError extends Error {
  /** Seconds until the server accepts another attempt; `null` when it did not say. */
  readonly retryAfterSeconds: number | null

  constructor(retryAfterSeconds: number | null) {
    super('Too many sign-in attempts.')
    this.name = 'SignInThrottledError'
    this.retryAfterSeconds = retryAfterSeconds
  }
}
