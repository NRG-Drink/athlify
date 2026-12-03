import {
  Button,
  Flex,
  Input,
  NativeSelect,
  Stack,
  Text,
  type NativeSelectRootProps,
} from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { LuCopy, LuPlus, LuRotateCcw, LuSave, LuTrash2 } from 'react-icons/lu'
import { BorderedGroup } from '../BorderedGroup'
import { ConfirmDialog } from '../ConfirmDialog'
import { FormDialog } from '../FormDialog'
import type { SavedViewTexts } from './savedViewTexts'
import { maxSavedViewNameLength, type SavedViewControls } from './useSavedViews'
import { useUnsavedViewGuard } from './useUnsavedViewGuard'

type SavedView = { id: string; name: string }

interface SavedViewPickerProps<TItem extends SavedView> {
  views: SavedViewControls<TItem>
  texts: SavedViewTexts
  /** Blocks saving while the page holds an input that cannot be saved, such as an invalid date. */
  saveBlocked?: boolean
  size?: NativeSelectRootProps['size']
}

type Dialog = 'create' | 'save' | 'delete' | null

/**
 * The saved-view select with its New, Copy, Reset, Save and Delete buttons. They are always shown and
 * enabled only where they apply. New, Save and Delete ask in a dialog, and unsaved changes of the
 * selected view are only dropped after a confirmation. Everything sits on one line in a bordered
 * group with a description label.
 */
export function SavedViewPicker<TItem extends SavedView>({
  views,
  texts,
  saveBlocked = false,
  size,
}: SavedViewPickerProps<TItem>) {
  const selectRef = useRef<HTMLSelectElement>(null)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [name, setName] = useState('')
  const [pendingId, setPendingId] = useState<string | null>(null)
  const blocker = useUnsavedViewGuard(views.isModified)

  const selectedName = views.items.find(({ id }) => id === views.selectedId)?.name ?? ''
  const trimmedName = name.trim()
  const duplicateName = views.items.some(
    (view) =>
      (dialog === 'create' || view.id !== views.selectedId) &&
      view.name.toLocaleLowerCase() === trimmedName.toLocaleLowerCase(),
  )
  const ready = views.status === 'ready'
  const canStore = views.canSave && !saveBlocked

  const open = (next: Exclude<Dialog, null>) => {
    setName(next === 'save' ? selectedName : '')
    setDialog(next)
  }

  const choose = (id: string) => {
    if (views.isModified && id !== views.selectedId) setPendingId(id)
    else views.onApply(id)
  }

  const submit = async () => {
    const done = dialog === 'create' ? await views.onCreate(name) : await views.onSave(name)
    if (done) setDialog(null)
  }

  const confirmDelete = async () => {
    await views.onDelete()
    setDialog(null)
  }

  return (
    <BorderedGroup label={texts.group}>
      <Flex
        align="center"
        gap="2"
        wrap="nowrap"
        overflowX="auto"
        css={{ '& > *': { flexShrink: 0 } }}
      >
        <NativeSelect.Root size={size} disabled={!ready} flex="1 0 10rem" minW="10rem" w="auto">
          <NativeSelect.Field
            ref={selectRef}
            aria-label={texts.select}
            value={views.selectedId}
            onChange={(event) => choose(event.target.value)}
          >
            <option value="">{views.status === 'loading' ? texts.loading : texts.none}</option>
            {views.items.map(({ id, name: viewName }) => (
              <option key={id} value={id}>
                {id === views.selectedId && views.isModified
                  ? `${viewName} (${texts.modified})`
                  : viewName}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
        <Button
          size="sm"
          variant="outline"
          onClick={() => open('create')}
          disabled={!ready || !canStore || views.isSaving}
        >
          <LuPlus aria-hidden />
          {texts.create}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void views.onCopy()}
          disabled={!views.selectedId || views.isSaving}
        >
          <LuCopy aria-hidden />
          {texts.copy}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => open('save')}
          disabled={!views.selectedId || !canStore || views.isSaving}
        >
          <LuSave aria-hidden />
          {texts.save}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => views.onApply(views.selectedId)}
          disabled={!views.selectedId || !views.isModified || views.isSaving}
        >
          <LuRotateCcw aria-hidden />
          {texts.reset}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => open('delete')}
          disabled={!views.selectedId || views.isSaving}
        >
          <LuTrash2 aria-hidden />
          {texts.delete}
        </Button>
      </Flex>

      <FormDialog
        open={dialog === 'create' || dialog === 'save'}
        onOpenChange={(isOpen) => !isOpen && setDialog(null)}
        title={dialog === 'create' ? texts.createTitle : texts.saveTitle}
        submitLabel={dialog === 'create' ? texts.createSubmit : texts.saveSubmit}
        busy={views.isSaving}
        submitDisabled={!trimmedName || duplicateName}
        onSubmit={() => void submit()}
      >
        <Stack gap="3">
          {dialog === 'save' && <Text>{texts.saveDescription}</Text>}
          <Input
            aria-label={texts.name}
            placeholder={texts.name}
            maxLength={maxSavedViewNameLength}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          {trimmedName && duplicateName && (
            <Text role="alert" color="fg.error">
              {texts.duplicateName}
            </Text>
          )}
        </Stack>
      </FormDialog>
      <ConfirmDialog
        open={dialog === 'delete'}
        onOpenChange={(isOpen) => !isOpen && setDialog(null)}
        title={texts.deleteTitle}
        description={`${selectedName}: ${texts.deleteDescription}`}
        confirmLabel={texts.delete}
        busy={views.isSaving}
        onConfirm={() => void confirmDelete()}
        finalFocusEl={() => selectRef.current}
      />
      <ConfirmDialog
        open={pendingId !== null || blocker.state === 'blocked'}
        onOpenChange={(isOpen) => {
          if (isOpen) return
          setPendingId(null)
          if (blocker.state === 'blocked') blocker.reset()
        }}
        title={texts.discardTitle}
        description={texts.discardDescription}
        confirmLabel={texts.discardSubmit}
        busy={false}
        onConfirm={() => {
          if (pendingId !== null) views.onApply(pendingId)
          setPendingId(null)
          if (blocker.state === 'blocked') blocker.proceed()
        }}
      />
    </BorderedGroup>
  )
}
