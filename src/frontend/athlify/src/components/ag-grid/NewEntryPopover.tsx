import { Button, Field, HStack, Input, Popover, Stack } from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlus } from 'react-icons/lu'
import { MAX_NAME_LENGTH } from '../../lib/tags'
import { ENTER_OWNER_ATTRIBUTE, keepEditorKeysExceptNavigation } from './gridKeyboard'

interface NewEntryPopoverProps {
  buttonLabel: string
  fieldLabel: string
  isCreating: boolean
  onCreate: (name: string, onCreated: (id: string) => void) => void
  onCreated: (id: string) => void
}

/** The button of a cell editor that creates a new tag or type by its name. */
export function NewEntryPopover({
  buttonLabel,
  fieldLabel,
  isCreating,
  onCreate,
  onCreated,
}: NewEntryPopoverProps) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const trimmed = name.trim()

  const create = () => {
    if (!trimmed || isCreating) return
    onCreate(trimmed, (id) => {
      onCreated(id)
      setName('')
      setOpen(false)
    })
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(details) => {
        setOpen(details.open)
        if (!details.open) setName('')
      }}
      initialFocusEl={() => inputRef.current}
      positioning={{ placement: 'bottom-start' }}
    >
      <Popover.Trigger asChild>
        <Button
          size="xs"
          rounded="full"
          variant="outline"
          borderStyle="dashed"
          color="fg.muted"
          onKeyDown={keepEditorKeysExceptNavigation}
        >
          <LuPlus aria-hidden />
          {buttonLabel}
        </Button>
      </Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content width="xs" maxWidth="calc(100vw - 2rem)" bg="bg.panel">
          <Popover.Body p="4">
            <Stack gap="3">
              <Field.Root>
                <Field.Label>{fieldLabel}</Field.Label>
                <Input
                  ref={inputRef}
                  {...{ [ENTER_OWNER_ATTRIBUTE]: true }}
                  size="sm"
                  maxLength={MAX_NAME_LENGTH}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  onKeyDown={(event) => {
                    event.stopPropagation()
                    if (event.key !== 'Enter') return
                    event.preventDefault()
                    create()
                  }}
                />
              </Field.Root>
              <HStack justify="flex-end" gap="2">
                <Popover.CloseTrigger asChild>
                  <Button size="sm" variant="ghost">
                    {t('form.cancel')}
                  </Button>
                </Popover.CloseTrigger>
                <Button size="sm" disabled={!trimmed} loading={isCreating} onClick={create}>
                  {t('tags.create')}
                </Button>
              </HStack>
            </Stack>
          </Popover.Body>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  )
}
