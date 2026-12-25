import { Box, Button, Checkbox, Flex, IconButton, Stack, Text } from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCopy, LuGripVertical, LuPencil, LuPlus, LuTrash2 } from 'react-icons/lu'
import { ColorPicker } from '../../ColorPicker'
import type { TagColor } from '../../../lib/tagColors'
import type { SavedViewControls } from '../../saved-views/useSavedViews'
import { ViewKey } from './ViewKey'
import { ViewNameField } from './ViewNameField'
import { useViewOrder } from './useViewOrder'
import type { useViewShortcuts } from './useViewShortcuts'

/** Width of the drag handle and the colour dot, which the rows without them leave free. */
const beforeName = '4.25rem'

interface ViewListProps {
  views: SavedViewControls<{ id: string; name: string; color?: TagColor | null }>
  /** Whether Alt+Shift with a digit chooses a view. */
  shortcuts: ReturnType<typeof useViewShortcuts>
  /** Closes the popover around the list. */
  close: () => void
}

export function ViewList({ views, shortcuts, close }: ViewListProps) {
  const { t } = useTranslation()
  const [renaming, setRenaming] = useState(false)
  const [adding, setAdding] = useState(false)
  const renameButton = useRef<HTMLButtonElement>(null)
  const newButton = useRef<HTMLButtonElement>(null)
  const endAdding = () => {
    setAdding(false)
    newButton.current?.focus()
  }
  const endRenaming = () => {
    setRenaming(false)
    renameButton.current?.focus()
  }
  const selected = views.items.find(({ id }) => id === views.selectedId)
  const { list, ids, draggedId, onKeyDown, onPointerDown } = useViewOrder(
    views.items,
    views.onReorder,
  )
  const rows = ids.flatMap((id) => views.items.filter((view) => view.id === id))
  const andClose = (action: () => void) => () => {
    close()
    action()
  }

  const choose = (id: string) => andClose(() => views.onApply(id))

  const row = (id: string, name: string, place?: number) => (
    <Button
      size="sm"
      variant={id === views.selectedId ? 'subtle' : 'ghost'}
      aria-pressed={id === views.selectedId}
      aria-keyshortcuts={place === undefined ? undefined : shortcuts.keyOf(place)}
      justifyContent="flex-start"
      flex="1"
      minW="0"
      h="auto"
      minH="10"
      onClick={choose(id)}
    >
      <Text as="span" flex="1" textAlign="start" truncate title={name}>
        {name}
      </Text>
      {place !== undefined && <ViewKey place={place} enabled={shortcuts.enabled} />}
    </Button>
  )

  return (
    <Stack gap="3">
      <Stack
        ref={list}
        role="group"
        aria-label={t('savedViews.all')}
        gap="1"
        maxH="16rem"
        overflowY="auto"
      >
        <Flex flexShrink="0" gap="1">
          <Box w={beforeName} flexShrink="0" />
          {row('', t('savedViews.choose'))}
        </Flex>
        {rows.map(({ id, name, color }, place) => (
          <Flex
            key={id}
            data-view-row={id}
            flexShrink="0"
            align="center"
            gap="1"
            rounded="l2"
            bg={draggedId === id ? 'bg.muted' : undefined}
          >
            <IconButton
              size="sm"
              variant="ghost"
              flexShrink="0"
              color="fg.muted"
              cursor={draggedId === id ? 'grabbing' : 'grab'}
              touchAction="none"
              aria-label={t('savedViews.moveView', { name })}
              data-view-handle={id}
              onKeyDown={(event) => onKeyDown(id, event)}
              onPointerDown={(event) => onPointerDown(id, event)}
            >
              <LuGripVertical aria-hidden />
            </IconButton>
            <ColorPicker
              item={{ id, name, color }}
              disabled={views.isSaving}
              onChange={(chosen) => void views.onRecolor(id, chosen)}
            />
            {renaming && id === views.selectedId ? (
              <ViewNameField
                views={views.items}
                exceptId={id}
                initialName={name}
                busy={views.isSaving}
                onSubmit={views.onRename}
                onClose={endRenaming}
              />
            ) : (
              row(id, name, place)
            )}
          </Flex>
        ))}
        {adding && (
          <Flex flexShrink="0" gap="1">
            <Box w={beforeName} flexShrink="0" />
            <ViewNameField
              views={views.items}
              busy={views.isSaving}
              onSubmit={views.onCreate}
              onClose={endAdding}
            />
          </Flex>
        )}
      </Stack>
      <Flex wrap="wrap" gap="2" borderTopWidth="1px" pt="3">
        <Button
          ref={newButton}
          size="sm"
          variant="outline"
          onClick={() => setAdding(true)}
          disabled={views.status !== 'ready' || !views.canSave || views.isSaving}
        >
          <LuPlus aria-hidden />
          {t('savedViews.new')}
        </Button>
        <Button
          ref={renameButton}
          size="sm"
          variant="outline"
          onClick={() => setRenaming(true)}
          disabled={!selected || views.isSaving}
        >
          <LuPencil aria-hidden />
          {t('savedViews.rename')}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={andClose(() => void views.onCopy())}
          disabled={!selected || views.isSaving}
        >
          <LuCopy aria-hidden />
          {t('savedViews.copy')}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={andClose(() => void views.onDelete())}
          disabled={!selected || views.isSaving}
        >
          <LuTrash2 aria-hidden />
          {t('savedViews.delete')}
        </Button>
      </Flex>
      <Checkbox.Root
        size="sm"
        colorPalette="brand"
        checked={shortcuts.enabled}
        onCheckedChange={({ checked }) => shortcuts.setEnabled(checked === true)}
        minH="10"
        alignItems="center"
      >
        <Checkbox.HiddenInput />
        <Checkbox.Control borderColor="fg.muted">
          <Checkbox.Indicator />
        </Checkbox.Control>
        <Checkbox.Label>{t('savedViews.numberKeys')}</Checkbox.Label>
      </Checkbox.Root>
    </Stack>
  )
}
