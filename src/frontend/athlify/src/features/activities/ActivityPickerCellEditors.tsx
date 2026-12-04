import { PickerCellEditorBox } from '../../components/ag-grid/PickerCellEditors'
import type { CustomCellEditorProps } from 'ag-grid-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ActivityRow } from './ActivitiesGridTypes'
import { DurationField } from './DurationField'
import { formatDuration } from './activityFormatting'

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
    <PickerCellEditorBox width="9.5rem">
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
