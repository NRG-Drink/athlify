import { Box, HStack, Text } from '@chakra-ui/react'
import type { CustomCellEditorProps } from 'ag-grid-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { keepEditorKeysExceptNavigation } from './gridKeyboard'

/** Settings of a scale editor, passed as the column's `cellEditorParams`. */
export interface ScaleEditorParams {
  /** Accessible name of the slider. */
  label: string
  /** Lowest step. */
  min: number
  /** Highest step. */
  max: number
  /** The step in words, used as the slider's value text. */
  describe: (value: number) => string
  /** The emoji of a step, when it helps. */
  emojiOf?: (value: number) => string | undefined
  /** Text shown while no step is chosen. */
  emptyText: string
}

const DIGIT_BUFFER_MS = 800

const toStep = (value: unknown, min: number, max: number) => {
  const step = value === '' || value == null ? NaN : Number(value)
  return Number.isInteger(step) && step >= min && step <= max ? step : null
}

/**
 * Edits a whole-number scale with a slider. Arrow keys move, Home and End jump, digits set the
 * value (`1` then `0` makes 10), Delete clears; Enter, Tab and Escape stay with the grid. It hands
 * the grid the step as text, or an empty text for none.
 */
export function ScaleCellEditor<TData>({
  value,
  onValueChange,
  label,
  min,
  max,
  describe,
  emojiOf,
  emptyText,
}: CustomCellEditorProps<TData, number | string | null> & ScaleEditorParams) {
  const [step, setStep] = useState(() => toStep(value, min, max))
  const slider = useRef<HTMLDivElement>(null)
  const digits = useRef({ text: '', at: 0 })
  useEffect(() => slider.current?.focus(), [])

  const choose = (next: number | null) => {
    setStep(next)
    onValueChange(next === null ? '' : String(next))
  }

  const typeDigit = (digit: string) => {
    const now = Date.now()
    const buffered = now - digits.current.at < DIGIT_BUFFER_MS ? digits.current.text : ''
    const joined = toStep(buffered + digit, min, max)
    digits.current = { text: joined === null ? digit : buffered + digit, at: now }
    const next = joined ?? toStep(digit, min, max)
    if (next !== null) choose(next)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    keepEditorKeysExceptNavigation(event)
    const handled = (() => {
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          choose(step === null ? min : Math.min(max, step + 1))
          return true
        case 'ArrowLeft':
        case 'ArrowDown':
          choose(step === null ? min : Math.max(min, step - 1))
          return true
        case 'Home':
          choose(min)
          return true
        case 'End':
          choose(max)
          return true
        case 'Delete':
        case 'Backspace':
          choose(null)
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
  const valueText = step === null ? emptyText : describe(step)

  return (
    <Box p="2" bg="bg.panel" borderWidth="1px" rounded="l2" shadow="md" minWidth="14rem">
      <Box
        ref={slider}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={step ?? undefined}
        aria-valuetext={valueText}
        onKeyDown={onKeyDown}
        _focusVisible={{ outline: '2px solid', outlineColor: 'colorPalette.focusRing' }}
        rounded="l1"
      >
        <HStack gap="1" mb="2">
          {steps.map((candidate) => (
            <Box
              key={candidate}
              aria-hidden
              flex="1"
              h="2"
              rounded="full"
              cursor="pointer"
              bg={step !== null && candidate <= step ? 'blue.solid' : 'bg.emphasized'}
              onMouseDown={(event) => {
                event.preventDefault()
                choose(candidate)
              }}
            />
          ))}
        </HStack>
        <Text textAlign="center" fontWeight="medium">
          {step !== null && emojiOf?.(step) ? `${emojiOf(step)} ` : ''}
          {step === null ? emptyText : `${step} · ${valueText}`}
        </Text>
      </Box>
    </Box>
  )
}
