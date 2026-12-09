import { Button, Field, Popover, Text } from '@chakra-ui/react'
import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown } from 'react-icons/lu'
import { EntityPicker, type EntityPickerSettings } from './EntityPicker'

type FieldProps = EntityPickerSettings & {
  disabled?: boolean
} & (
    | { multiple?: false; value: string; onChange: (value: string) => void }
    | { multiple: true; value: readonly string[]; onChange: (value: string[]) => void }
  )

/** A form field that picks one entry or several in the entity picker, which opens in a popover. */
export function EntityPickerField(props: FieldProps) {
  const { label, options, disabled, hasMore, footer, onCreate, isCreating, createdVisual } = props
  const { t } = useTranslation()
  const id = useId()
  const content = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const selectedIds = props.multiple ? props.value : props.value ? [props.value] : []
  const names = options
    .filter((option) => selectedIds.includes(option.id))
    .map((option) => option.label)
    .join(', ')

  return (
    <Field.Root disabled={disabled}>
      <Field.Label id={`${id}-label`}>{label}</Field.Label>
      <Popover.Root
        open={open}
        onOpenChange={({ open: next }) => setOpen(next)}
        lazyMount
        unmountOnExit
        initialFocusEl={() => content.current?.querySelector('input') ?? null}
        positioning={{ placement: 'bottom-start', strategy: 'fixed', sameWidth: true }}
      >
        <Popover.Trigger asChild>
          <Button
            variant="outline"
            width="full"
            justifyContent="space-between"
            fontWeight="normal"
            disabled={disabled}
            aria-labelledby={`${id}-label ${id}-value`}
          >
            <Text id={`${id}-value`} as="span" truncate>
              {names || '—'}
            </Text>
            <LuChevronDown aria-hidden />
          </Button>
        </Popover.Trigger>
        <Popover.Positioner>
          <Popover.Content ref={content} bg="bg.panel">
            <Popover.Body p="2">
              <EntityPicker
                options={options}
                hasMore={hasMore}
                footer={footer}
                onCreate={onCreate}
                isCreating={isCreating}
                createdVisual={createdVisual}
                label={label}
                multiple={props.multiple}
                selectedIds={selectedIds}
                noneLabel={props.multiple ? undefined : t('entityPicker.none')}
                onPick={(pickedId) => {
                  if (props.multiple) {
                    props.onChange(
                      selectedIds.includes(pickedId)
                        ? selectedIds.filter((selected) => selected !== pickedId)
                        : [...selectedIds, pickedId],
                    )
                  } else props.onChange(pickedId)
                }}
                onCreated={(createdId) => {
                  if (props.multiple) props.onChange([...new Set([...selectedIds, createdId])])
                  else props.onChange(createdId)
                }}
                onClose={() => setOpen(false)}
                onConfirm={() => setOpen(false)}
              />
            </Popover.Body>
          </Popover.Content>
        </Popover.Positioner>
      </Popover.Root>
    </Field.Root>
  )
}
