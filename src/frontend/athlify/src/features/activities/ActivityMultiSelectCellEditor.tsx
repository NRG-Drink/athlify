import { NativeSelect, Stack } from '@chakra-ui/react'
import type { CustomCellEditorProps } from 'ag-grid-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { keepEditorKeysExceptNavigation } from '../../components/ag-grid/gridKeyboard'
import { ManageTagsAndTypesLink } from '../../components/ManageTagsAndTypesLink'
import type { FilterOption } from './activityFilters'
import type { ActivityRow } from './ActivitiesGridTypes'
import { NewEntryPopover } from '../../components/ag-grid/NewEntryPopover'

type Props = CustomCellEditorProps<ActivityRow, string[]> & {
  options: readonly FilterOption[]
  label: string
  onCreateTag?: (name: string, onCreated: (id: string) => void) => void
  isCreatingTag?: boolean
}

export function ActivityMultiSelectCellEditor({
  value,
  onValueChange,
  options,
  label,
  onCreateTag,
  isCreatingTag = false,
}: Props) {
  const { t } = useTranslation()
  const selectRef = useRef<HTMLSelectElement>(null)
  const selectedIds = value ?? []

  useEffect(() => selectRef.current?.focus(), [])

  return (
    <Stack gap="2">
      <NativeSelect.Root>
        <NativeSelect.Field
          ref={selectRef}
          aria-label={label}
          multiple
          value={selectedIds}
          onChange={(event) => {
            onValueChange(Array.from(event.currentTarget.selectedOptions, ({ value: id }) => id))
          }}
          onKeyDown={keepEditorKeysExceptNavigation}
        >
          {options.map(({ id, label: optionLabel }) => (
            <option key={id} value={id}>
              {optionLabel}
            </option>
          ))}
        </NativeSelect.Field>
      </NativeSelect.Root>
      {onCreateTag && (
        <>
          <NewEntryPopover
            buttonLabel={t('tags.new')}
            fieldLabel={t('tags.name')}
            isCreating={isCreatingTag}
            onCreate={onCreateTag}
            onCreated={(id) => onValueChange([...new Set([...selectedIds, id])])}
          />
          <ManageTagsAndTypesLink />
        </>
      )}
    </Stack>
  )
}
