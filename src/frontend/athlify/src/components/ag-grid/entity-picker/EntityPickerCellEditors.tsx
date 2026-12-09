import type { GridApi } from 'ag-grid-community'
import type { CustomCellEditorProps } from 'ag-grid-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EntityPicker, type ConfirmKey, type EntityPickerSettings } from '../../entity-picker/EntityPicker'
import { CellEditorFrame } from '../CellEditorFrame'

function confirmAndMove(api: GridApi, { shiftKey, nativeEvent }: ConfirmKey) {
  const moved = shiftKey ? api.tabToPreviousCell(nativeEvent) : api.tabToNextCell(nativeEvent)
  if (!moved) api.stopEditing()
}

type SingleProps = CustomCellEditorProps<unknown, string> & EntityPickerSettings

/** Picks one entry, or none, for a cell whose value is the id or an empty string. */
export function SingleEntityPickerCellEditor({
  value,
  onValueChange,
  stopEditing,
  api,
  eventKey,
  ...props
}: SingleProps) {
  const { t } = useTranslation()
  return (
    <CellEditorFrame width="64" selectText={false}>
      <EntityPicker
        {...props}
        eventKey={eventKey}
        selectedIds={value ? [value] : []}
        noneLabel={t('entityPicker.none')}
        onPick={onValueChange}
        onCreated={onValueChange}
        onClose={stopEditing}
        onConfirm={(key) => confirmAndMove(api, key)}
      />
    </CellEditorFrame>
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
  api,
  eventKey,
  ...props
}: MultiProps) {
  const [original] = useState(() => initialValue ?? value ?? [])
  const selectedIds = value ?? []
  const change = (ids: string[]) => onValueChange(sameIds(ids, original) ? original : ids)
  return (
    <CellEditorFrame width="64" selectText={false}>
      <EntityPicker
        {...props}
        eventKey={eventKey}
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
        onConfirm={(key) => confirmAndMove(api, key)}
      />
    </CellEditorFrame>
  )
}
