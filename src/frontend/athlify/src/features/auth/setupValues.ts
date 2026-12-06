import type { TFunction } from 'i18next'
import { mapFieldErrors, translateFieldErrors, type GraphQLErrorLike } from '../../lib/fieldErrors'
import type { SetupErrorBody } from '../../auth/setupApi'
import { PASSWORD_RULE_KEYS } from '../settings/passwordValues'

export interface SetupValues {
  token: string
  firstName: string
  lastName: string
  username: string
  password: string
  confirmation: string
}

export type SetupErrors = Partial<Record<keyof SetupValues, string>>

export const emptySetupValues: SetupValues = {
  token: '',
  firstName: '',
  lastName: '',
  username: '',
  password: '',
  confirmation: '',
}

export const SETUP_ALREADY_COMPLETE = 'SETUP_ALREADY_COMPLETE'
export const SETUP_TOKEN_INVALID = 'SETUP_TOKEN_INVALID'
export const USERNAME_TAKEN = 'USERNAME_TAKEN'

const SERVER_FIELDS = ['firstName', 'lastName', 'username', 'password'] as const

export function validateSetup(values: SetupValues, t: TFunction): SetupErrors {
  const errors: SetupErrors = {}
  for (const field of ['token', 'firstName', 'lastName', 'username', 'password'] as const) {
    if (values[field].trim() === '') errors[field] = t('form.errors.required')
  }
  if (!errors.username && /\s/.test(values.username.trim())) {
    errors.username = t('adminUsers.errors.usernameSpaces')
  }
  if (values.confirmation === '') errors.confirmation = t('form.errors.required')
  else if (values.confirmation !== values.password) errors.confirmation = t('auth.setup.mismatch')
  return errors
}

/** Turns the 400 body into field texts; the server's policy limits come along as interpolation values. */
export function validationErrorTexts(errors: readonly SetupErrorBody[], t: TFunction): SetupErrors {
  const asGraphQl: GraphQLErrorLike[] = errors.map((error) => ({
    message: error.code,
    extensions: {
      code: 'VALIDATION_ERROR',
      field: error.field,
      rule: error.code,
      ...error.values,
    },
  }))
  return translateFieldErrors(
    t,
    mapFieldErrors(
      asGraphQl,
      SERVER_FIELDS,
      {},
      { ...PASSWORD_RULE_KEYS, TOO_LONG: 'auth.setup.tooLong' },
    ),
  )
}

export function toSetupRequest(values: SetupValues, language: 'de' | 'en') {
  return {
    token: values.token.trim(),
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    username: values.username.trim(),
    password: values.password,
    language,
  }
}
