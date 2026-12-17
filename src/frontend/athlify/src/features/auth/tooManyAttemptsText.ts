import type { TFunction } from 'i18next'

export function tooManyAttemptsText(t: TFunction, retryAfterSeconds: number | null): string {
  return retryAfterSeconds === null
    ? t('auth.tooManyAttemptsLater')
    : t('auth.tooManyAttempts', { count: Math.ceil(retryAfterSeconds / 60) })
}
