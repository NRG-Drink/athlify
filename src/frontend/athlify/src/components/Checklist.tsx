import { Button, Checkbox, Flex, Input, Stack, Text } from '@chakra-ui/react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toggleId } from '../lib/ids'

export interface ChecklistOption {
  id: string
  label: string
  /** Set for a tag, `null` while its colour is automatic. */
  color?: string | null
}

interface ChecklistProps {
  /** Accessible name of the group of checkboxes. */
  label: string
  /** Also shows the group name above the list; a `Field.Root` would give it to every checkbox. */
  showLabel?: boolean
  options: readonly ChecklistOption[]
  /** The ticked ids. */
  value: readonly string[]
  onChange: (value: string[]) => void
  /** Shows a search field above the list, for lists that can grow long. */
  searchable?: boolean
  /** The options are cut off; a note says that only the first ones are shown. */
  hasMore?: boolean
  /** Ids whose checkbox cannot be changed; "clear selection" leaves them ticked. */
  lockedIds?: readonly string[]
  /** Extra control beside an option, outside its checkbox so using it does not tick the option. */
  renderTrailing?: (option: ChecklistOption, checked: boolean) => ReactNode
}

/** A multi-select as a list of checkboxes, with the selected count and "clear selection" below it. */
export function Checklist({
  label,
  showLabel = false,
  options,
  value,
  onChange,
  searchable = false,
  hasMore = false,
  lockedIds = [],
  renderTrailing,
}: ChecklistProps) {
  const { t } = useTranslation()
  const locked = value.filter((id) => lockedIds.includes(id))
  const [query, setQuery] = useState('')
  const needle = query.trim().toLocaleLowerCase()
  const visible = searchable
    ? options.filter((option) => option.label.toLocaleLowerCase().includes(needle))
    : options

  return (
    <Stack gap="3">
      {showLabel && (
        <Text textStyle="sm" fontWeight="medium" aria-hidden>
          {label}
        </Text>
      )}
      {searchable && (
        <Input
          type="search"
          size="sm"
          aria-label={t('checklist.search')}
          placeholder={t('checklist.search')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      <Stack role="group" aria-label={label} gap="1" maxH="16rem" overflowY="auto">
        {visible.length === 0 && (
          <Text fontSize="sm" color="fg.muted" px="2" py="2">
            {t('checklist.noMatches')}
          </Text>
        )}
        {visible.map((option) => (
          <Flex key={option.id} align="center" gap="1">
            <Checkbox.Root
              size="sm"
              colorPalette="brand"
              checked={value.includes(option.id)}
              disabled={lockedIds.includes(option.id)}
              onCheckedChange={() => onChange(toggleId(value, option.id))}
              flex="1"
              minH="10"
              px="2"
              alignItems="center"
              borderRadius="l2"
              _hover={{ bg: 'bg.muted' }}
            >
              <Checkbox.HiddenInput />
              <Checkbox.Control
                borderColor="fg.muted"
                _checked={{ bg: 'colorPalette.solid', borderColor: 'colorPalette.solid' }}
                transition="all 0.15s"
                _motionReduce={{ transition: 'none' }}
              >
                <Checkbox.Indicator color="colorPalette.contrast" />
              </Checkbox.Control>
              <Checkbox.Label>{option.label}</Checkbox.Label>
            </Checkbox.Root>
            {renderTrailing?.(option, value.includes(option.id))}
          </Flex>
        ))}
      </Stack>
      <Flex align="center" justify="space-between" gap="2" wrap="wrap">
        <Text fontSize="sm" color="fg.muted">
          {t('checklist.selectedCount', { count: value.length })}
        </Text>
        <Button
          size="xs"
          variant="ghost"
          disabled={value.length === locked.length}
          onClick={() => onChange(locked)}
        >
          {t('checklist.clear')}
        </Button>
      </Flex>
      {hasMore && (
        <Text fontSize="sm" color="fg.muted">
          {t('checklist.moreOptions')}
        </Text>
      )}
    </Stack>
  )
}
