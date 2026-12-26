import { Button, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { toggleId } from '../../lib/ids'
import { tagColorPalette } from '../../lib/tagColors'
import type { ChecklistOption } from '../Checklist'
import { TagDot } from '../TagDot'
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
      {options.map(({ id, label: name, color }) => {
        const selected = selectedIds.includes(id)
        const isTag = color !== undefined
        return (
          <Button
            key={id}
            size="xs"
            variant="ghost"
            colorPalette={isTag ? tagColorPalette(id, color) : undefined}
            rounded="full"
            borderWidth="1px"
            borderColor={selected ? 'colorPalette.solid' : 'border'}
            bg={selected ? 'colorPalette.subtle' : 'transparent'}
            color={selected ? 'fg' : 'fg.muted'}
            aria-pressed={selected}
            onClick={() => onChange(toggleId(selectedIds, id))}
          >
            {isTag && <TagDot id={id} color={color} />}
            {name}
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
