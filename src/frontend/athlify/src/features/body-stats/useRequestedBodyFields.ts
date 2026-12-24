import { useState } from 'react'
import type { BodyMetricKey } from '../../lib/aggregate'

export function useRequestedBodyFields(
  shown: readonly BodyMetricKey[] | undefined,
  scope: string,
  failed: boolean,
): readonly BodyMetricKey[] | undefined {
  const [asked, setAsked] = useState({ scope, fields: shown })
  const covered =
    !failed &&
    asked.scope === scope &&
    shown?.every((field) => asked.fields?.includes(field)) === true

  if (covered) return asked.fields
  if (asked.scope !== scope || asked.fields?.join() !== shown?.join()) {
    setAsked({ scope, fields: shown })
  }
  return shown
}
