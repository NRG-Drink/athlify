import { Button, Dialog, Portal } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { SavedViewControls } from '../../saved-views/useSavedViews'
import { useCancelFocus } from '../../useCancelFocus'

interface ViewSwitchDialogProps {
  views: SavedViewControls<{ id: string; name: string }>
}

export function ViewSwitchDialog({ views }: ViewSwitchDialogProps) {
  const { t } = useTranslation()
  const question = views.switchQuestion
  const open = question !== null
  const cancelRef = useCancelFocus(open)
  const [name, setName] = useState('')

  if (question && question.name !== name) setName(question.name)

  return (
    <Dialog.Root
      role="alertdialog"
      open={open}
      onOpenChange={(details) => {
        if (!details.open && !views.isSaving) views.onStay()
      }}
      placement={{ base: 'bottom', sm: 'center' }}
      motionPreset="slide-in-bottom"
      initialFocusEl={() => cancelRef.current}
      lazyMount
      unmountOnExit
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content colorPalette="brand">
            <Dialog.Header>
              <Dialog.Title>{t('savedViews.switchDialog.title')}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Dialog.Description>
                {t('savedViews.switchDialog.description', { name })}
              </Dialog.Description>
            </Dialog.Body>
            <Dialog.Footer flexWrap="wrap">
              <Button
                ref={cancelRef}
                variant="ghost"
                onClick={views.onStay}
                disabled={views.isSaving}
              >
                {t('form.cancel')}
              </Button>
              <Button
                variant="outline"
                onClick={views.onDiscardAndSwitch}
                disabled={views.isSaving}
              >
                {t('savedViews.discard')}
              </Button>
              <Button
                onClick={() => void views.onSaveAndSwitch()}
                loading={views.isSaving}
                disabled={!views.canSave}
              >
                {t('savedViews.save')}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
