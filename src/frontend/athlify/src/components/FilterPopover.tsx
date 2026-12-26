import { Button, Dialog, Flex, Popover, Portal } from '@chakra-ui/react'
import { useState, type ReactElement, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useDockedLayout } from '../layouts/useDockedLayout'
import { escapeOwnerSelector } from '../lib/escapeOwner'

interface FilterPopoverProps {
  /** Heading of the bottom sheet. */
  title: string
  /** The element that opens the panel; Chakra wires its open state and focus return. */
  trigger: ReactElement
  content: (close: () => void) => ReactNode
  /** An action on the left of "Fertig", such as a reset. */
  footer?: ReactNode
}

/**
 * A filter panel: a popover from `sm`, a bottom sheet on phones. Both keep the panel open while
 * values are ticked and close with "Fertig".
 */
export function FilterPopover({ title, trigger, content, footer }: FilterPopoverProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const sheet = useDockedLayout()
  const close = () => setOpen(false)
  const leaveEscapeToItsOwner = (event: KeyboardEvent) => {
    const target = event.target
    if (target instanceof Element && target.closest(escapeOwnerSelector)) event.preventDefault()
  }

  if (sheet) {
    return (
      <Dialog.Root
        open={open}
        onOpenChange={(details) => setOpen(details.open)}
        onEscapeKeyDown={leaveEscapeToItsOwner}
        placement="bottom"
        motionPreset="slide-in-bottom"
        scrollBehavior="inside"
        lazyMount
        unmountOnExit
      >
        <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            {/* Portals leave the app's brand palette, so the sheet sets it again. */}
            <Dialog.Content colorPalette="brand" maxH="80vh">
              <Dialog.Header>
                <Dialog.Title>{title}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>{content(close)}</Dialog.Body>
              <Dialog.Footer justifyContent={footer ? 'space-between' : undefined}>
                {footer}
                <Button onClick={close}>{t('activities.filters.done')}</Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    )
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      onEscapeKeyDown={leaveEscapeToItsOwner}
      positioning={{ placement: 'bottom-start', gutter: 8 }}
      // The body (for example a long option list) mounts only while the popover is open.
      lazyMount
      unmountOnExit
    >
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <Popover.Content
            aria-label={title}
            colorPalette="brand"
            width="min(20rem, calc(100vw - 2rem))"
            bg="bg.panel"
            borderWidth="1px"
            borderRadius="l3"
            _dark={{ shadow: 'none' }}
          >
            <Popover.Body p="3">
              {content(close)}
              <Flex
                align="center"
                justify="space-between"
                gap="2"
                mt="3"
                {...(footer != null && { borderTopWidth: '1px', pt: '3' })}
              >
                {footer}
                <Button size="sm" flex={footer ? undefined : '1'} onClick={close}>
                  {t('activities.filters.done')}
                </Button>
              </Flex>
            </Popover.Body>
          </Popover.Content>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  )
}
