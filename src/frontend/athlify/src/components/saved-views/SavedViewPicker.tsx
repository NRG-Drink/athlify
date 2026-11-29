import {
  Button,
  Input,
  NativeSelect,
  Popover,
  Portal,
  Stack,
  Text,
  type NativeSelectRootProps,
} from '@chakra-ui/react'
import { useState } from 'react'
import type { SavedViewTexts } from './savedViewTexts'
import { maxSavedViewNameLength, type SavedViewControls } from './useSavedViews'

type SavedView = { id: string; name: string }

interface SavedViewPickerProps<TItem extends SavedView> {
  views: SavedViewControls<TItem>
  texts: SavedViewTexts
  /** Blocks saving while the page holds an input that cannot be saved, such as an invalid date. */
  saveBlocked?: boolean
  size?: NativeSelectRootProps['size']
  /** Layout props of the select, such as its grid column or width. */
  selectProps?: Omit<NativeSelectRootProps, 'size' | 'disabled' | 'children'>
}

/**
 * The saved-view select, the save popover and the delete button of a page. They are rendered side
 * by side without a wrapper, so the page places them in its own toolbar layout.
 */
export function SavedViewPicker<TItem extends SavedView>({
  views,
  texts,
  saveBlocked = false,
  size,
  selectProps,
}: SavedViewPickerProps<TItem>) {
  const [saveOpen, setSaveOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const trimmedName = newName.trim()
  const duplicateName = views.items.some(
    (view) => view.name.toLocaleLowerCase() === trimmedName.toLocaleLowerCase(),
  )

  const save = async () => {
    if (!(await views.onSave(newName))) return
    setNewName('')
    setSaveOpen(false)
  }

  return (
    <>
      <NativeSelect.Root size={size} disabled={views.status !== 'ready'} {...selectProps}>
        <NativeSelect.Field
          aria-label={texts.select}
          value={views.selectedId}
          onChange={(event) => views.onApply(event.target.value)}
        >
          <option value="">{views.status === 'loading' ? texts.loading : texts.choose}</option>
          {views.items.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
      <Popover.Root
        open={saveOpen}
        onOpenChange={(details) => setSaveOpen(details.open)}
        positioning={{ placement: 'bottom-start', gutter: 8 }}
        lazyMount
        unmountOnExit
      >
        <Popover.Trigger asChild>
          <Button size="sm" variant="outline">
            {texts.saveCurrent}
          </Button>
        </Popover.Trigger>
        <Portal>
          <Popover.Positioner>
            <Popover.Content
              aria-label={texts.saveCurrent}
              colorPalette="brand"
              width="min(20rem, calc(100vw - 2rem))"
              bg="bg.panel"
              borderWidth="1px"
              borderRadius="l3"
              _dark={{ shadow: 'none' }}
            >
              <Popover.Header fontWeight="semibold">{texts.saveCurrent}</Popover.Header>
              <Popover.Body>
                <Stack gap="3">
                  <Input
                    aria-label={texts.name}
                    placeholder={texts.name}
                    maxLength={maxSavedViewNameLength}
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                  />
                  {trimmedName && duplicateName && (
                    <Text role="alert" color="fg.error">
                      {texts.duplicateName}
                    </Text>
                  )}
                  <Button
                    size="sm"
                    onClick={() => void save()}
                    loading={views.isSaving}
                    disabled={
                      views.status !== 'ready' ||
                      !trimmedName ||
                      duplicateName ||
                      !views.canSave ||
                      saveBlocked
                    }
                  >
                    {texts.save}
                  </Button>
                </Stack>
              </Popover.Body>
            </Popover.Content>
          </Popover.Positioner>
        </Portal>
      </Popover.Root>
      <Button
        size="sm"
        variant="outline"
        onClick={() => void views.onDelete()}
        disabled={!views.selectedId || views.isSaving}
      >
        {texts.delete}
      </Button>
    </>
  )
}
