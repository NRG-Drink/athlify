import type { TFunction } from 'i18next'

export interface GraphQLErrorLike {
  message: string
  extensions?: Record<string, unknown> | null
}

/** Extensions that carry a configured limit, and the interpolation name the message uses for it. */
const LIMIT_EXTENSIONS = { minLength: 'min', maxLength: 'max' } as const

export interface MappedFieldErrors<F extends string> {
  /** i18n key per field. */
  fieldErrors: Partial<Record<F, string>>
  /** Interpolation values per field, e.g. `{ min: 8 }` for a password that is too short. */
  fieldValues: Partial<Record<F, Record<string, number>>>
  /** True when at least one error could not be tied to a field (show a generic toast). */
  general: boolean
}

export function relayErrorsOf(error: Error): readonly GraphQLErrorLike[] {
  const source = (error as { source?: { errors?: readonly GraphQLErrorLike[] } }).source
  return source?.errors ?? []
}

export function ownValue<V>(table: Readonly<Record<string, V>>, key: unknown): V | undefined {
  return typeof key === 'string' && Object.hasOwn(table, key) ? table[key] : undefined
}

export function mapFieldErrors<F extends string>(
  errors: readonly GraphQLErrorLike[],
  fields: readonly F[],
  byCode: Readonly<Record<string, { field: F; key: string }>>,
  byRule: Readonly<Record<string, string>> = {},
): MappedFieldErrors<F> {
  const fieldErrors: Partial<Record<F, string>> = {}
  const fieldValues: Partial<Record<F, Record<string, number>>> = {}
  let general = false
  for (const error of errors) {
    const { code, field, rule } = error.extensions ?? {}
    const known = ownValue(byCode, code)
    if (known) {
      fieldErrors[known.field] = known.key
    } else if (code === 'VALIDATION_ERROR' && fields.some((f) => f === field)) {
      const target = field as F
      fieldErrors[target] = ownValue(byRule, rule) ?? 'form.errors.required'
      for (const [extension, name] of Object.entries(LIMIT_EXTENSIONS)) {
        const limit = error.extensions?.[extension]
        if (typeof limit === 'number')
          fieldValues[target] = { ...fieldValues[target], [name]: limit }
      }
    } else {
      general = true
    }
  }
  return { fieldErrors, fieldValues, general }
}

export function translateFieldErrors<F extends string>(
  t: TFunction,
  { fieldErrors, fieldValues }: MappedFieldErrors<F>,
): Partial<Record<F, string>> {
  const translated: Partial<Record<F, string>> = {}
  for (const field of Object.keys(fieldErrors) as F[]) {
    const values: Record<string, number> = fieldValues[field] ?? {}
    const key: string = fieldErrors[field] ?? ''
    translated[field] = t(key, values)
  }
  return translated
}
