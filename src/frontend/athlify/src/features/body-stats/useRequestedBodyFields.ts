import { useState } from 'react'
import type { BodyMetricKey } from '../../lib/aggregate'

/**
 * The measurements to ask the server for: those asked for last, as long as they include the shown
 * ones, so that showing fewer does not load again. A change of `scope` asks for the shown ones only.
 */
export function useRequestedBodyFields(
  shown: readonly BodyMetricKey[] | undefined,
  scope: string,
): readonly BodyMetricKey[] | undefined {
  const [asked, setAsked] = useState({ scope, fields: shown })
  const covered =
    asked.scope === scope && shown?.every((field) => asked.fields?.includes(field)) === true

  if (covered) return asked.fields
  if (asked.scope !== scope || asked.fields !== shown) setAsked({ scope, fields: shown })
  return shown
}
