import { Button, Flex, Stack } from '@chakra-ui/react'
import { LuCheck, LuCopy, LuPlus, LuRotateCcw, LuSave, LuTrash2 } from 'react-icons/lu'
import type { SavedViewTexts } from '../saved-views/savedViewTexts'
import type { SavedViewControls } from '../saved-views/useSavedViews'
import type { SavedViewDialog } from './useSavedViewDialogs'

interface ViewChipContentProps {
  views: SavedViewControls<{ id: string; name: string }>
  texts: SavedViewTexts
  onChoose: (id: string) => void
  onOpenDialog: (dialog: SavedViewDialog) => void
  /** Closes the popover; every choice and action does. */
  close: () => void
}

/** The list of saved views with New, Copy, Save, Reset and Delete. */
export function ViewChipContent({
  views,
  texts,
  onChoose,
  onOpenDialog,
  close,
}: ViewChipContentProps) {
  const selected = views.selectedId !== ''
  const items = [{ id: '', name: texts.none }, ...views.items]
  const andClose = (action: () => void) => () => {
    close()
    action()
  }

  return (
    <Stack gap="3">
      <Stack role="group" aria-label={texts.select} gap="1" maxH="16rem" overflowY="auto">
        {items.map(({ id, name }) => (
          <Button
            key={id}
            size="sm"
            variant={id === views.selectedId ? 'subtle' : 'ghost'}
            aria-pressed={id === views.selectedId}
            justifyContent="space-between"
            flexShrink="0"
            h="auto"
            minH="10"
            whiteSpace="normal"
            textAlign="start"
            onClick={andClose(() => onChoose(id))}
          >
            {name}
            {id === views.selectedId && <LuCheck aria-hidden />}
          </Button>
        ))}
      </Stack>
      <Flex wrap="wrap" gap="2" borderTopWidth="1px" pt="3">
        <Button
          size="sm"
          variant="outline"
          onClick={andClose(() => onOpenDialog('create'))}
          disabled={!views.canSave || views.isSaving}
        >
          <LuPlus aria-hidden />
          {texts.create}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={andClose(() => void views.onCopy())}
          disabled={!selected || views.isSaving}
        >
          <LuCopy aria-hidden />
          {texts.copy}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={andClose(() => onOpenDialog('save'))}
          disabled={!selected || !views.canSave || views.isSaving}
        >
          <LuSave aria-hidden />
          {texts.save}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={andClose(() => views.onApply(views.selectedId))}
          disabled={!selected || !views.isModified || views.isSaving}
        >
          <LuRotateCcw aria-hidden />
          {texts.reset}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={andClose(() => onOpenDialog('delete'))}
          disabled={!selected || views.isSaving}
        >
          <LuTrash2 aria-hidden />
          {texts.delete}
        </Button>
      </Flex>
    </Stack>
  )
}
