import { IconButton, Popover } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuInfo } from 'react-icons/lu'

interface FieldInfoProps {
  /** Label of the field the hint belongs to, part of the button's accessible name. */
  field: string
  text: string
}

/** An "i" beside a field label that opens the field's hint on click, tap or Enter. */
export function FieldInfo({ field, text }: FieldInfoProps) {
  const { t } = useTranslation()

  return (
    <Popover.Root positioning={{ placement: 'top', strategy: 'fixed' }} lazyMount unmountOnExit>
      <Popover.Trigger asChild>
        <IconButton
          type="button"
          size="2xs"
          variant="ghost"
          my="-1"
          aria-label={t('form.infoAbout', { field })}
        >
          <LuInfo aria-hidden />
        </IconButton>
      </Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content width="min(16rem, calc(100vw - 2rem))" bg="bg.panel">
          <Popover.Body p="3" textStyle="sm">
            {text}
          </Popover.Body>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  )
}
