import { Button, Field, HStack, Text } from '@chakra-ui/react'
import { useRef, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ScaleSlider, type ScaleSettings } from './ScaleSlider'

export interface ScaleFieldProps extends ScaleSettings {
  value: number | null
  onChange: (value: number | null) => void
  error?: string
}

/** A form field with a scale slider; Enter submits the form like in a text field. */
export function ScaleField({ error, value, onChange, ...settings }: ScaleFieldProps) {
  const { t } = useTranslation()
  const slider = useRef<HTMLDivElement>(null)

  const submitOnEnter = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    event.currentTarget.closest('form')?.requestSubmit()
  }

  return (
    <Field.Root invalid={!!error}>
      <HStack justify="space-between" width="full">
        <Text textStyle="sm" fontWeight="medium">
          {settings.label}
        </Text>
        <Button
          type="button"
          variant="ghost"
          size="2xs"
          aria-label={t('form.clearValue', { field: settings.label })}
          disabled={value === null}
          onClick={() => {
            onChange(null)
            slider.current?.focus()
          }}
        >
          {t('form.clear')}
        </Button>
      </HStack>
      <ScaleSlider
        ref={slider}
        {...settings}
        value={value}
        onChange={onChange}
        onKeyDown={submitOnEnter}
        invalid={!!error}
      />
      <Field.ErrorText>{error}</Field.ErrorText>
    </Field.Root>
  )
}
