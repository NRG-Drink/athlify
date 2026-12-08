import { NativeSelect, Stack } from '@chakra-ui/react'
import type { CustomCellEditorProps } from 'ag-grid-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ManageTagsAndTypesLink } from '../ManageTagsAndTypesLink'
import { keepEditorKeysExceptNavigation } from './gridKeyboard'
import { NewEntryPopover } from './NewEntryPopover'

type Props = CustomCellEditorProps<unknown, string> & {
  options: readonly { id: string; label: string }[]
  label: string
  newLabel: string
  onCreateType: (name: string, onCreated: (id: string) => void) => void
  isCreatingType: boolean
}

/** Picks the type of an activity or an Event, or none, and creates a missing one. */
export function TypeCellEditor({
  value,
  onValueChange,
  options,
  label,
  newLabel,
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
        buttonLabel={newLabel}
        fieldLabel={t('activityTypes.name')}
        isCreating={isCreatingType}
        onCreate={onCreateType}
        onCreated={onValueChange}
      />
      <ManageTagsAndTypesLink />
    </Stack>
  )
}
