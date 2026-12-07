import { NativeSelect, Stack } from '@chakra-ui/react'
import type { CustomCellEditorProps } from 'ag-grid-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { keepEditorKeysExceptNavigation } from '../../components/ag-grid/gridKeyboard'
import { ManageTagsAndTypesLink } from '../../components/ManageTagsAndTypesLink'
import type { FilterOption } from './activityFilters'
import type { ActivityRow } from './ActivitiesGridTypes'
import { NewEntryPopover } from './NewEntryPopover'

type Props = CustomCellEditorProps<ActivityRow, string> & {
  options: readonly FilterOption[]
  label: string
  onCreateType: (name: string, onCreated: (id: string) => void) => void
  isCreatingType: boolean
}

export function ActivityTypeCellEditor({
  value,
  onValueChange,
  options,
  label,
  onCreateType,
  isCreatingType,
}: Props) {
  const { t } = useTranslation()
  const selectRef = useRef<HTMLSelectElement>(null)

  useEffect(() => selectRef.current?.focus(), [])

  return (
    <Stack gap="2" p="2" minW="48" bg="bg.panel">
      <NativeSelect.Root size="sm">
        <NativeSelect.Field
          ref={selectRef}
          aria-label={label}
          value={value ?? ''}
          onChange={(event) => onValueChange(event.currentTarget.value)}
          onKeyDown={keepEditorKeysExceptNavigation}
        >
          <option value="">—</option>
          {options.map(({ id, label: optionLabel }) => (
            <option key={id} value={id}>
              {optionLabel}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
      <NewEntryPopover
        buttonLabel={t('activityTypes.new')}
        fieldLabel={t('activityTypes.name')}
        isCreating={isCreatingType}
        onCreate={onCreateType}
        onCreated={onValueChange}
      />
      <ManageTagsAndTypesLink />
    </Stack>
  )
}
