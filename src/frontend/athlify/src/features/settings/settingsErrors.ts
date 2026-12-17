import {
  mapFieldErrors,
  type GraphQLErrorLike,
  type MappedFieldErrors,
} from '../../lib/fieldErrors'
import { PASSWORD_RULE_KEYS } from './passwordValues'

const FIELDS = ['firstName', 'lastName', 'currentPassword', 'newPassword'] as const

type SettingsField = (typeof FIELDS)[number]

export type MappedErrors = MappedFieldErrors<SettingsField>

/** Maps the `updateMe` errors. */
export function mapUpdateMeErrors(errors: readonly GraphQLErrorLike[]): MappedErrors {
  return mapFieldErrors(
    errors,
    FIELDS,
    {
      CURRENT_PASSWORD_INCORRECT: {
        field: 'currentPassword',
        key: 'settings.errors.currentPasswordIncorrect',
      },
    },
    PASSWORD_RULE_KEYS,
  )
}
