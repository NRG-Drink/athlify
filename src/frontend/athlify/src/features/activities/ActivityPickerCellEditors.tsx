import { CellEditorFrame } from '../../components/ag-grid/CellEditorFrame'
import type { CustomCellEditorProps } from 'ag-grid-react'
import { useState } from 'react'
import type { ActivityRow } from './ActivitiesGridTypes'
import { DurationField } from './DurationField'
import { formatDuration } from './activityFormatting'

/**
 * Edits an activity's duration as `h:mm:ss`, typed or picked. It hands the grid the text, which the
 * cell edit validates; text that is not a duration or is too long is rejected there.
 */
export function ActivityDurationCellEditor({
  value,
  onValueChange,
  label,
}: CustomCellEditorProps<ActivityRow, number | string> & { label: string }) {
  const [text, setText] = useState(() =>
    typeof value === 'number' ? formatDuration(value) : (value ?? ''),
  )

  return (
    <CellEditorFrame width="10.5rem">
      <DurationField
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
