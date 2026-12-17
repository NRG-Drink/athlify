import { Button, chakra, Dialog, Portal } from '@chakra-ui/react'
import type { FormEventHandler, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

export interface FormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  submitLabel: string
  /** A save is in flight: the dialog cannot be submitted again or dismissed. */
  busy: boolean
  onSubmit: () => void
  /** The form cannot be submitted yet, for example while a required field is empty. */
  submitDisabled?: boolean
  /** Width from `sm` up; long forms take `lg`, previews with a table `xl`. */
  size?: 'md' | 'lg' | 'xl'
  /** False once there is nothing left to cancel, for example while a result is shown. */
  cancelable?: boolean
  /** False when a click beside the dialog must not close it. */
  dismissOnOutsideClick?: boolean
  /** Shown at the start of the footer, apart from cancel and submit, for example a delete action. */
  footerStart?: ReactNode
  /** Fills the whole screen on phones instead of being a bottom sheet. */
  fullScreenOnPhone?: boolean
  children: ReactNode
}

/**
 * Dialog shell for create/edit forms: title, submit/cancel footer, busy handling. A bottom sheet on
 * phones. "Abbrechen", Escape and, unless turned off, a click beside the dialog report a close;
 * there is no close button.
 */
export function FormDialog({
  open,
  onOpenChange,
  title,
  submitLabel,
  busy,
  onSubmit,
  submitDisabled = false,
  size = 'md',
  cancelable = true,
  dismissOnOutsideClick = true,
  footerStart,
  fullScreenOnPhone = false,
  children,
}: FormDialogProps) {
  const { t } = useTranslation()

  const submit: FormEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault()
    if (!busy) onSubmit()
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        if (!busy) onOpenChange(details.open)
      }}
      placement={{ base: 'bottom', sm: 'center' }}
      motionPreset="slide-in-bottom"
      scrollBehavior="inside"
      size={size}
      closeOnEscape={cancelable}
      closeOnInteractOutside={dismissOnOutsideClick}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          {/* Portals leave the app's brand palette, so the dialog sets it again. */}
          <Dialog.Content
            colorPalette="brand"
            {...(fullScreenOnPhone && {
              minH: { base: '100dvh', sm: 'auto' },
              maxH: { base: '100dvh', sm: 'calc(100% - 7.5rem)' },
              my: { base: '0', sm: '16' },
              rounded: { base: '0', sm: 'l3' },
            })}
          >
            {/* A flex column like the content itself: only then does the body scroll inside the
                dialog's height and the footer with Save and Cancel stays visible. */}
            <chakra.form
              onSubmit={submit}
              noValidate
              display="flex"
              flexDirection="column"
              flex="1"
              minH="0"
            >
              <Dialog.Header>
                <Dialog.Title>{title}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>{children}</Dialog.Body>
              <Dialog.Footer>
                {footerStart && <chakra.div me="auto">{footerStart}</chakra.div>}
                {cancelable && (
                  <Dialog.ActionTrigger asChild>
                    <Button variant="outline" disabled={busy}>
                      {t('form.cancel')}
                    </Button>
                  </Dialog.ActionTrigger>
                )}
                <Button type="submit" loading={busy} disabled={submitDisabled}>
                  {submitLabel}
                </Button>
              </Dialog.Footer>
            </chakra.form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
