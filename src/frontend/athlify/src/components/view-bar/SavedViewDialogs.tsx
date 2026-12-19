import { Input, Stack, Text } from '@chakra-ui/react'
import { ConfirmDialog } from '../ConfirmDialog'
import { FormDialog } from '../FormDialog'
import type { SavedViewTexts } from '../saved-views/savedViewTexts'
import { maxSavedViewNameLength } from '../saved-views/useSavedViews'
import type { SavedViewDialogsState } from './useSavedViewDialogs'

interface SavedViewDialogsProps {
  state: SavedViewDialogsState
  texts: SavedViewTexts
  busy: boolean
  /** Where the focus goes after the view was deleted. */
  focusAfterDelete: () => HTMLElement | null
}

/** The dialogs that name, delete and discard saved views. */
export function SavedViewDialogs({ state, texts, busy, focusAfterDelete }: SavedViewDialogsProps) {
  const creating = state.dialog === 'create'

  return (
    <>
      <FormDialog
        open={creating || state.dialog === 'save'}
        onOpenChange={(isOpen) => !isOpen && state.close()}
        title={creating ? texts.createTitle : texts.saveTitle}
        submitLabel={creating ? texts.createSubmit : texts.saveSubmit}
        busy={busy}
        submitDisabled={!state.trimmedName || state.duplicateName}
        onSubmit={() => void state.submit()}
      >
        <Stack gap="3">
          {state.dialog === 'save' && <Text>{texts.saveDescription}</Text>}
          <Input
            aria-label={texts.name}
            placeholder={texts.name}
            maxLength={maxSavedViewNameLength}
            value={state.name}
            onChange={(event) => state.setName(event.target.value)}
          />
          {state.trimmedName && state.duplicateName && (
            <Text role="alert" color="fg.error">
              {texts.duplicateName}
            </Text>
          )}
        </Stack>
      </FormDialog>
      <ConfirmDialog
        open={state.dialog === 'delete'}
        onOpenChange={(isOpen) => !isOpen && state.close()}
        title={texts.deleteTitle}
        description={`${state.selectedName}: ${texts.deleteDescription}`}
        confirmLabel={texts.delete}
        busy={busy}
        onConfirm={() => void state.confirmDelete()}
        finalFocusEl={focusAfterDelete}
      />
      <ConfirmDialog
        open={state.discarding}
        onOpenChange={(isOpen) => !isOpen && state.keepChanges()}
        title={texts.discardTitle}
        description={texts.discardDescription}
        confirmLabel={texts.discardSubmit}
        busy={false}
        onConfirm={state.confirmDiscard}
      />
    </>
  )
}
