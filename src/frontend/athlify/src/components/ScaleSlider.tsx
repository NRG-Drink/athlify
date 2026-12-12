import { Box, HStack, Text } from '@chakra-ui/react'
import { useRef, type KeyboardEvent, type Ref } from 'react'

/** What a scale slider shows; the table editor takes the same as `cellEditorParams`. */
export interface ScaleSettings {
  /** Accessible name of the slider. */
  label: string
  /** Lowest step. */
  min: number
  /** Highest step. */
  max: number
  /** The step in words, used as the slider's value text. */
  describe: (value: number) => string
  /** The emoji of a step. */
  emojiOf?: (value: number) => string | undefined
  /** Colour of a filled step; only a hint. */
  colorPaletteOf?: (value: number) => string
  /** Text shown while no step is chosen. */
  emptyText: string
}

export interface ScaleSliderProps extends ScaleSettings {
  value: number | null
  onChange: (value: number | null) => void
  /** Called for every key before the slider handles it. */
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void
  invalid?: boolean
  ref?: Ref<HTMLDivElement>
}

const DIGIT_BUFFER_MS = 800

/**
 * A whole-number scale as a row of steps. Arrow keys move, Home and End jump, digits set the value
 * (`1` then `0` makes 10), Delete clears, and a step can be clicked.
 */
export function ScaleSlider({
  value,
  onChange,
  onKeyDown,
  invalid,
  ref,
  label,
  min,
  max,
  describe,
  emojiOf,
  colorPaletteOf,
  emptyText,
}: ScaleSliderProps) {
  const digits = useRef({ text: '', at: 0 })

  const inRange = (next: number) => Number.isInteger(next) && next >= min && next <= max

  const typeDigit = (digit: string) => {
    const now = Date.now()
    const buffered = now - digits.current.at < DIGIT_BUFFER_MS ? digits.current.text : ''
    const text = inRange(Number(buffered + digit)) ? buffered + digit : digit
    digits.current = { text, at: now }
    if (inRange(Number(text))) onChange(Number(text))
  }

  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    const handled = (() => {
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          onChange(value === null ? min : Math.min(max, value + 1))
          return true
        case 'ArrowLeft':
        case 'ArrowDown':
          onChange(value === null ? min : Math.max(min, value - 1))
          return true
        case 'Home':
          onChange(min)
          return true
        case 'End':
          onChange(max)
          return true
        case 'Delete':
        case 'Backspace':
          onChange(null)
          return true
        default:
          if (/^\d$/.test(event.key)) {
            typeDigit(event.key)
            return true
          }
          return false
      }
    })()
    if (handled) event.preventDefault()
  }

  const steps = Array.from({ length: max - min + 1 }, (_, index) => min + index)
  const valueText = value === null ? emptyText : describe(value)
  const emoji = value === null ? undefined : emojiOf?.(value)

  return (
    <Box
      ref={ref}
      width="full"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value ?? undefined}
      aria-valuetext={valueText}
      aria-invalid={invalid || undefined}
      onKeyDown={keyDown}
      _focusVisible={{ outline: '2px solid', outlineColor: 'colorPalette.focusRing' }}
      rounded="l1"
    >
      <HStack gap="1">
        {steps.map((step) => (
          <Box
            key={step}
            data-step={step}
            aria-hidden
            flex="1"
            py={{ base: '4', sm: '2' }}
            cursor="pointer"
            onMouseDown={(event) => {
              event.preventDefault()
              onChange(step)
            }}
          >
            <Box
              h="2"
              rounded="full"
              colorPalette={value === null ? undefined : colorPaletteOf?.(step)}
              bg={value !== null && step <= value ? 'colorPalette.solid' : 'bg.emphasized'}
            />
          </Box>
        ))}
      </HStack>
      <Text textAlign="center" fontWeight="medium">
        {emoji ? `${emoji} ` : ''}
        {value === null ? emptyText : `${value} · ${valueText}`}
      </Text>
    </Box>
  )
}
