import { Box, HStack, Input, Stack, Text } from '@chakra-ui/react'
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuPlus, LuSquare, LuSquareCheck } from 'react-icons/lu'
import { MAX_NAME_LENGTH } from '../../lib/tags'
import { ENTER_OWNER_ATTRIBUTE, NAVIGATION_OWNER_ATTRIBUTE } from '../ag-grid/gridKeyboard'
import { pickerRows, type PickerOption, type PickerRow } from './pickerRows'

export interface EntityPickerSettings {
  options: readonly PickerOption[]
  /** Accessible name of the search field and the list. */
  label: string
  /** Whether the server holds more entries than `options`. */
  hasMore?: boolean
  /** A link below the list; it is reached with ArrowDown from the last row. */
  footer?: ReactNode
  /** Creates a missing entry by its name; without it the picker offers no such row. */
  onCreate?: (name: string, onCreated: (id: string) => void) => void
  isCreating?: boolean
  createdVisual?: (id: string) => ReactNode
}

/** The Enter or Tab press that confirms the picker, so the host can move the focus on. */
export interface ConfirmKey {
  shiftKey: boolean
  nativeEvent: globalThis.KeyboardEvent
}

type Props = EntityPickerSettings & {
  /** The key that started the edit; a character becomes the first search text. */
  eventKey?: string | null
  multiple?: boolean
  selectedIds: readonly string[]
  noneLabel?: string
  onPick: (id: string) => void
  onCreated: (id: string) => void
  /** Called after a single pick by click, so the host can close the picker. */
  onClose: () => void
  /** Called after Enter or Tab: the host moves on to the next field or cell. */
  onConfirm: (key: ConfirmKey) => void
}

const typedCharacter = (key: string | null) => (key?.length === 1 && key.trim() ? key : '')

export function EntityPicker({
  eventKey = null,
  options,
  label,
  multiple = false,
  selectedIds,
  noneLabel,
  hasMore = false,
  footer,
  onCreate,
  isCreating = false,
  createdVisual,
  onPick,
  onCreated,
  onClose,
  onConfirm,
}: Props) {
  const { t } = useTranslation()
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState(() => typedCharacter(eventKey))
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const [created, setCreated] = useState<readonly PickerOption[]>([])
  const [initiallySelected] = useState(() => new Set(multiple ? selectedIds : []))

  const known = new Set(options.map(({ id }) => id))
  const available = [...created.filter(({ id }) => !known.has(id)), ...options]
  const ordered = [
    ...available.filter(({ id }) => initiallySelected.has(id)),
    ...available.filter(({ id }) => !initiallySelected.has(id)),
  ]
  const { rows, truncated } = pickerRows({
    options: ordered,
    query,
    noneLabel,
    createLabel: onCreate && ((name) => t('entityPicker.create', { name })),
  })
  const selected = new Set(selectedIds)
  const currentKey = multiple || query ? undefined : (selectedIds[0] ?? '')
  const active =
    rows.find(({ key }) => key === activeKey) ??
    rows.find(({ key }) => key === currentKey) ??
    rows[0]
  const activeIndex = active ? rows.indexOf(active) : -1
  const rowId = (index: number) => `${listId}-${index}`
  const hasInteracted = activeKey !== null || query !== ''
  const onCreatedRef = useRef(onCreated)

  useLayoutEffect(() => {
    onCreatedRef.current = onCreated
  })

  useEffect(() => {
    listRef.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' })
  }, [active?.key])

  const create = (name: string) => {
    if (!onCreate || isCreating) return
    onCreate(name, (id) => {
      setCreated((entries) => [{ id, label: name, visual: createdVisual?.(id) }, ...entries])
      setQuery('')
      setActiveKey(id)
      onCreatedRef.current(id)
    })
  }

  const choose = (row: PickerRow) => {
    if (row.kind === 'create') {
      create(row.name)
      return
    }
    setActiveKey(row.key)
    onPick(row.key)
    if (!multiple) onClose()
  }

  const confirm = (event: KeyboardEvent<HTMLInputElement>) => {
    if (active?.kind === 'create') {
      create(active.name)
      return
    }
    if (!multiple && hasInteracted && active) onPick(active.key)
    onConfirm(event)
  }

  const move = (step: 1 | -1) => {
    const footerControl = footerRef.current?.querySelector<HTMLElement>('a, button')
    const staysOnMatch = multiple && query !== '' && activeKey === null
    if (step === 1 && activeIndex === rows.length - 1 && footerControl && !staysOnMatch) {
      footerControl.focus()
      return
    }
    const next = rows[Math.min(Math.max(activeIndex + step, 0), rows.length - 1)]
    if (next) setActiveKey(next.key)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') return
    event.stopPropagation()
    const togglesOption =
      multiple && event.key === ' ' && active && (query === '' || activeKey !== null)
    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      confirm(event)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      move(event.key === 'ArrowDown' ? 1 : -1)
    } else if (togglesOption) {
      event.preventDefault()
      choose(active)
    }
  }

  return (
    <Stack gap="2">
        <Input
          ref={inputRef}
          size="sm"
          role="combobox"
          aria-label={label}
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={active ? rowId(activeIndex) : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={t('checklist.search')}
          maxLength={onCreate ? MAX_NAME_LENGTH : undefined}
          {...{ [NAVIGATION_OWNER_ATTRIBUTE]: '' }}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveKey(null)
          }}
          onKeyDown={onKeyDown}
        />
        <Box
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          aria-multiselectable={multiple || undefined}
          maxH="60"
          overflowY="auto"
        >
          {rows.map((row, index) => {
            const isSelected =
              row.kind !== 'create' &&
              (multiple ? selected.has(row.key) : (selectedIds[0] ?? '') === row.key)
            const Mark = isSelected ? LuSquareCheck : LuSquare
            return (
              <HStack
                key={row.key}
                id={rowId(index)}
                role="option"
                aria-selected={isSelected}
                data-active={row === active || undefined}
                gap="2"
                px="2"
                py="1.5"
                rounded="l1"
                cursor="pointer"
                bg={row === active ? 'bg.emphasized' : undefined}
                _hover={row === active ? undefined : { bg: 'bg.muted' }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(row)}
              >
                {multiple && row.kind === 'option' && <Mark aria-hidden />}
                {row.kind === 'option' && row.option.visual}
                {row.kind === 'create' && <LuPlus aria-hidden />}
                <Text as="span" flex="1" truncate color={row.kind === 'none' ? 'fg.muted' : 'fg'}>
                  {row.label}
                </Text>
                {!multiple && isSelected && <LuCheck aria-hidden />}
              </HStack>
            )
          })}
        </Box>
        {rows.length === 0 && (
          <Text fontSize="xs" color="fg.muted">
            {t('checklist.noMatches')}
          </Text>
        )}
        {(truncated || hasMore) && (
          <Text fontSize="xs" color="fg.muted">
            {t('checklist.moreOptions')}
          </Text>
        )}
        {footer && (
          <Box
            ref={footerRef}
            {...{ [ENTER_OWNER_ATTRIBUTE]: '' }}
            onKeyDownCapture={(event) => {
              if (event.key !== 'ArrowUp') return
              event.preventDefault()
              event.stopPropagation()
              inputRef.current?.focus()
            }}
          >
            {footer}
          </Box>
        )}
    </Stack>
  )
}
