import type { CustomCellEditorProps } from 'ag-grid-react'
import { useState } from 'react'
import { formatDate, formatDateTime, parseDate } from '../../lib/dates'
import { dateFromKey, localDateKey } from '../../lib/period'
import { DateField } from '../DateField'
import { DateTimeField } from '../DateTimeField'
import { CellEditorFrame } from './CellEditorFrame'

/** Settings of a date picker editor, passed as the column's `cellEditorParams`. */
export interface DatePickerEditorParams {
  /** Accessible name of the field. */
  label: string
}

type DatePickerEditorProps<TData> = CustomCellEditorProps<TData, string> & DatePickerEditorParams

/**
 * Edits a date and a time with a calendar and a time picker. It hands the grid the
 * `DD.MM.YYYY, HH:MM` text, which the column's cell edit validates; text that is not a date is
 * rejected there.
 */
export function DateTimeCellEditor<TData>({
  value,
  onValueChange,
  label,
}: DatePickerEditorProps<TData>) {
  const [text, setText] = useState(() => {
    const date = value ? new Date(value) : null
    return date && !Number.isNaN(date.getTime()) ? formatDateTime(date) : (value ?? '')
  })

  return (
    <CellEditorFrame width="17rem">
      <DateTimeField
        compact
        hideLabel
        label={label}
        value={text}
        onChange={(next) => {
          setText(next)
          onValueChange(next)
        }}
      />
    </CellEditorFrame>
  )
}

/**
 * Edits a calendar date (`YYYY-MM-DD`) with a calendar. It hands the grid the date as
 * `YYYY-MM-DD` once the text is a real date, and the typed text otherwise, which the column's cell
 * edit rejects.
 */
export function DateCellEditor<TData>({
  value,
  onValueChange,
  label,
}: DatePickerEditorProps<TData>) {
  const [text, setText] = useState(() =>
    value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? formatDate(dateFromKey(value)) : (value ?? ''),
  )

  return (
    <CellEditorFrame width="11.5rem">
      <DateField
        label={label}
        value={text}
        portalled={false}
        onChange={(next) => {
          setText(next)
          const date = parseDate(next)
          onValueChange(date ? localDateKey(date) : next)
        }}
      />
    </CellEditorFrame>
  )
}
