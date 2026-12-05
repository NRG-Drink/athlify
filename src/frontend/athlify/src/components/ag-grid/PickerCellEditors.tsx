import { Box } from '@chakra-ui/react'
import type { CustomCellEditorProps } from 'ag-grid-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { formatDate, formatDateTime, parseDate } from '../../lib/dates'
import { dateFromKey, localDateKey } from '../../lib/period'
import { DateField } from '../DateField'
import { DateTimeField } from '../DateTimeField'

interface PickerCellEditorBoxProps {
  children: ReactNode
  /** Width of the popup, sized to the longest value of the picker. */
  width: string
}

/** The popup box of a picker editor; it focuses its first text field when it opens. */
export function PickerCellEditorBox({ children, width }: PickerCellEditorBoxProps) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => box.current?.querySelector('input')?.focus(), [])
  return (
    <Box ref={box} p="2" bg="bg.panel" borderWidth="1px" rounded="l2" shadow="md" width={width}>
      {children}
    </Box>
  )
}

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
    <PickerCellEditorBox width="17rem">
      <DateTimeField
        compact
        label={label}
        value={text}
        onChange={(next) => {
          setText(next)
          onValueChange(next)
        }}
      />
    </PickerCellEditorBox>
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
    <PickerCellEditorBox width="11.5rem">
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
    </PickerCellEditorBox>
  )
}
