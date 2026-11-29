import { Box } from '@chakra-ui/react'
import type { CustomCellEditorProps } from 'ag-grid-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { DateTimeField } from '../../components/DateTimeField'
import { formatDateTime } from '../../lib/dates'
import type { ActivityRow } from './ActivitiesGridTypes'
import { DurationField } from './DurationField'
import { formatDuration } from './activityFormatting'

/** The popup box of a picker editor; it focuses its first text field when it opens. */
function PickerCellEditorBox({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => box.current?.querySelector('input')?.focus(), [])
  return (
    <Box ref={box} p="3" bg="bg.panel" borderWidth="1px" rounded="l2" shadow="md" minWidth="18rem">
      {children}
    </Box>
  )
}

/**
 * Edits an activity's date and start time with a calendar and a time picker. It hands the grid the
 * `DD.MM.YYYY, HH:MM` text, which the cell edit validates; text that is not a date is rejected there.
 */
export function ActivityDateTimeCellEditor({
  value,
  onValueChange,
}: CustomCellEditorProps<ActivityRow, string>) {
  const { t } = useTranslation()
  const [text, setText] = useState(() => {
    const date = value ? new Date(value) : null
    return date && !Number.isNaN(date.getTime()) ? formatDateTime(date) : (value ?? '')
  })

  return (
    <PickerCellEditorBox>
      <DateTimeField
        label={t('activities.columns.date')}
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
 * Edits an activity's duration as `h:mm`, typed or picked. It hands the grid the text, which the
 * cell edit validates; text that is not a duration or is too long is rejected there.
 */
export function ActivityDurationCellEditor({
  value,
  onValueChange,
}: CustomCellEditorProps<ActivityRow, number | string>) {
  const { t } = useTranslation()
  const [text, setText] = useState(() =>
    typeof value === 'number' ? formatDuration(value) : (value ?? ''),
  )

  return (
    <PickerCellEditorBox>
      <DurationField
        label={t('activities.columns.duration')}
        value={text}
        onChange={(next) => {
          setText(next)
          onValueChange(next)
        }}
      />
    </PickerCellEditorBox>
  )
}
