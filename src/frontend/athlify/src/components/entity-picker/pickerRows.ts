import type { ReactNode } from 'react'

export interface PickerOption {
  id: string
  label: string
  /** Icon, photo or colour dot shown before the label. */
  visual?: ReactNode
  /** Shown for the picked entry of a closed single-pick field instead of its label. */
  chip?: ReactNode
}

export type PickerRow =
  | { kind: 'none'; key: string; label: string }
  | { kind: 'option'; key: string; label: string; option: PickerOption }
  | { kind: 'create'; key: string; label: string; name: string }

/** How many matching options an open picker renders; the search narrows down the rest. */
export const MAX_VISIBLE_OPTIONS = 50

/** The row key of "none", which is also the value that clears a single selection. */
export const NONE_KEY = ''

const CREATE_KEY = ' create'

interface PickerRowsInput {
  options: readonly PickerOption[]
  query: string
  noneLabel?: string
  createLabel?: (name: string) => string
}

export function pickerRows({ options, query, noneLabel, createLabel }: PickerRowsInput) {
  const name = query.trim()
  const needle = name.toLocaleLowerCase()
  const matches = options.filter(({ label }) => label.toLocaleLowerCase().includes(needle))
  const rows: PickerRow[] = matches
    .slice(0, MAX_VISIBLE_OPTIONS)
    .map((option) => ({ kind: 'option', key: option.id, label: option.label, option }))
  if (noneLabel && !name) rows.unshift({ kind: 'none', key: NONE_KEY, label: noneLabel })
  const exists = options.some(({ label }) => label.toLocaleLowerCase() === needle)
  if (createLabel && name && !exists)
    rows.push({ kind: 'create', key: CREATE_KEY, label: createLabel(name), name })
  return { rows, truncated: matches.length > MAX_VISIBLE_OPTIONS }
}
