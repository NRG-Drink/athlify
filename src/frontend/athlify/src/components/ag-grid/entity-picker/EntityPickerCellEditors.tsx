import type { CustomCellEditorProps } from 'ag-grid-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EntityPicker, type EntityPickerSettings } from './EntityPicker'

type SingleProps = CustomCellEditorProps<unknown, string> & EntityPickerSettings

/** Picks one entry, or none, for a cell whose value is the id or an empty string. */
export function SingleEntityPickerCellEditor({
  value,
  onValueChange,
  stopEditing,
  ...props
}: SingleProps) {
  const { t } = useTranslation()
  return (
    <EntityPicker
      {...props}
      selectedIds={value ? [value] : []}
      noneLabel={t('entityPicker.none')}
      onPick={onValueChange}
      onCreated={onValueChange}
      onClose={stopEditing}
    />
  )
}

type MultiProps = CustomCellEditorProps<unknown, string[]> & EntityPickerSettings

const sameIds = (left: readonly string[], right: readonly string[]) =>
  left.length === right.length && left.every((id) => right.includes(id))

/** Picks any number of entries for a cell whose value is the list of ids. */
export function MultiEntityPickerCellEditor({
  value,
  initialValue,
  onValueChange,
  stopEditing,
  ...props
}: MultiProps) {
  const [original] = useState(() => initialValue ?? value ?? [])
  const selectedIds = value ?? []
  const change = (ids: string[]) => onValueChange(sameIds(ids, original) ? original : ids)
  return (
    <EntityPicker
      {...props}
      multiple
      selectedIds={selectedIds}
      onPick={(id) =>
        change(
          selectedIds.includes(id)
            ? selectedIds.filter((selected) => selected !== id)
            : [...selectedIds, id],
        )
      }
      onCreated={(id) => change([...new Set([...selectedIds, id])])}
      onClose={stopEditing}
    />
  )
}
