import { Button, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { toggleId } from '../../lib/ids'
import type { ChecklistOption } from '../Checklist'
import { ChipGroup } from './ChipGroup'

interface ToggleChipsProps {
  label: string
  options: readonly ChecklistOption[]
  /** The options are cut off; a note says that only the first ones are shown. */
  hasMore?: boolean
  selectedIds: readonly string[]
  onChange: (ids: string[]) => void
}

/** A chip group in which any number of entries can be selected; nothing selected means all. */
export function ToggleChips({
  label,
  options,
  hasMore = false,
  selectedIds,
  onChange,
}: ToggleChipsProps) {
  const { t } = useTranslation()
  if (options.length === 0) return null

  return (
    <ChipGroup label={label}>
      {options.map((option) => {
        const selected = selectedIds.includes(option.id)
        return (
          <Button
            key={option.id}
            size="xs"
            variant={selected ? 'solid' : 'outline'}
            aria-pressed={selected}
            onClick={() => onChange(toggleId(selectedIds, option.id))}
          >
            {option.label}
          </Button>
        )
      })}
      {hasMore && (
        <Text fontSize="xs" color="fg.muted">
          {t('checklist.moreOptions')}
        </Text>
      )}
    </ChipGroup>
  )
}
