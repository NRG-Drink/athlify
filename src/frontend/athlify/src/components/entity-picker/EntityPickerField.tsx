import { Button, Field, Flex, Popover, Tag, Text } from '@chakra-ui/react'
import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown, LuPlus } from 'react-icons/lu'
import { EntityPicker, type EntityPickerSettings } from './EntityPicker'

type FieldProps = EntityPickerSettings & {
  disabled?: boolean
  /** Shows several picks as removable chips beside an add button instead of as one line of text. */
  chips?: boolean
  required?: boolean
  /** The validation message; the field is marked invalid while it is set. */
  error?: string
} & (
    | { multiple?: false; value: string; onChange: (value: string) => void }
    | { multiple: true; value: readonly string[]; onChange: (value: string[]) => void }
  )

/** A form field that picks one entry or several in the entity picker, which opens in a popover. */
export function EntityPickerField(props: FieldProps) {
  const { label, options, disabled, chips, hasMore, footer, onCreate, isCreating, createdVisual } =
    props
  const { required, error } = props
  const { t } = useTranslation()
  const id = useId()
  const content = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const selectedIds = props.multiple ? props.value : props.value ? [props.value] : []
  const selected = options.filter((option) => selectedIds.includes(option.id))
  const names = selected.map((option) => option.label).join(', ')

  return (
    <Field.Root disabled={disabled} required={required} invalid={!!error}>
      <Field.Label id={`${id}-label`}>{label}</Field.Label>
      <Popover.Root
        open={open}
        onOpenChange={({ open: next }) => setOpen(next)}
        lazyMount
        unmountOnExit
        initialFocusEl={() => content.current?.querySelector('input') ?? null}
        positioning={{ placement: 'bottom-start', strategy: 'fixed', sameWidth: !chips }}
      >
        {chips && props.multiple ? (
          <Flex wrap="wrap" gap="2" align="center" width="full">
            {selected.map((option) => (
              <Tag.Root key={option.id} size="lg" variant="outline" rounded="full">
                {option.visual && (
                  <Tag.StartElement css={{ '& > [data-thumbnail]': { boxSize: '5' } }}>
                    {option.visual}
                  </Tag.StartElement>
                )}
                <Tag.Label>{option.label}</Tag.Label>
                <Tag.EndElement>
                  <Tag.CloseTrigger
                    type="button"
                    disabled={disabled}
                    aria-label={t('entityPicker.remove', { name: option.label })}
                    onClick={() =>
                      props.onChange(selectedIds.filter((chosen) => chosen !== option.id))
                    }
                  />
                </Tag.EndElement>
              </Tag.Root>
            ))}
            <Popover.Trigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                rounded="full"
                disabled={disabled}
                aria-labelledby={`${id}-label ${id}-value`}
              >
                <LuPlus aria-hidden />
                <Text id={`${id}-value`} as="span">
                  {t('entityPicker.add')}
                </Text>
              </Button>
            </Popover.Trigger>
          </Flex>
        ) : (
          <Popover.Trigger asChild>
            <Button
              variant="outline"
              width="full"
              justifyContent="space-between"
              fontWeight="normal"
              disabled={disabled}
              aria-labelledby={`${id}-label ${id}-value`}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              borderColor={error ? 'border.error' : undefined}
            >
              <Text id={`${id}-value`} as="span" truncate>
                {(!props.multiple && selected[0]?.chip) || names || '—'}
              </Text>
              <LuChevronDown aria-hidden />
            </Button>
          </Popover.Trigger>
        )}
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
      <Field.ErrorText id={`${id}-error`}>{error}</Field.ErrorText>
    </Field.Root>
  )
}
