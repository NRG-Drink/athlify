import { Checkbox, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import type { ChecklistOption } from '../Checklist'

interface ColumnChoicesProps {
  columns: readonly ChecklistOption[]
  visibleColumns: readonly string[]
  /** The columns cannot be changed yet, for example while the grid loads. */
  disabled?: boolean
  onVisibleChange: (columnId: string, visible: boolean) => void
}

/** Shows or hides the columns of a table. */
export function ColumnChoices({
  columns,
  visibleColumns,
  disabled = false,
  onVisibleChange,
}: ColumnChoicesProps) {
  const { t } = useTranslation()
  const label = t('viewBar.columns')

  return (
    <Stack gap="1">
      <Text textStyle="kicker" color="fg.muted" aria-hidden>
        {label}
      </Text>
      <Stack role="group" aria-label={label} gap="0" maxH="min(16rem, 40dvh)" overflowY="auto">
        {columns.map((column) => (
          <Checkbox.Root
            key={column.id}
            size="sm"
            minH="9"
            flexShrink="0"
            px="1"
            alignItems="center"
            disabled={disabled}
            checked={visibleColumns.includes(column.id)}
            onCheckedChange={({ checked }) => onVisibleChange(column.id, checked === true)}
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control />
            <Checkbox.Label>{column.label}</Checkbox.Label>
          </Checkbox.Root>
        ))}
      </Stack>
    </Stack>
  )
}
