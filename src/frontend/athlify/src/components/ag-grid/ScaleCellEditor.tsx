import { Box } from '@chakra-ui/react'
import type { CustomCellEditorProps } from 'ag-grid-react'
import { useEffect, useRef, useState } from 'react'
import { ScaleSlider, type ScaleSettings } from '../ScaleSlider'
import { keepEditorKeysExceptNavigation } from './gridKeyboard'

const toStep = (value: unknown, min: number, max: number) => {
  const step = value === '' || value == null ? NaN : Number(value)
  return Number.isInteger(step) && step >= min && step <= max ? step : null
}

/**
 * The scale slider as a cell editor; Enter, Tab and Escape stay with the grid. It hands the grid the
 * step as text, or an empty text for none.
 */
export function ScaleCellEditor<TData>({
  value,
  onValueChange,
  label,
  min,
  max,
  describe,
  emojiOf,
  colorPaletteOf,
  emptyText,
}: CustomCellEditorProps<TData, number | string | null> & ScaleSettings) {
  const [step, setStep] = useState(() => toStep(value, min, max))
  const slider = useRef<HTMLDivElement>(null)
  useEffect(() => slider.current?.focus(), [])

  const choose = (next: number | null) => {
    setStep(next)
    onValueChange(next === null ? '' : String(next))
  }

  return (
    <Box p="2" bg="bg.panel" borderWidth="1px" rounded="l2" shadow="md" minWidth="14rem">
      <ScaleSlider
        ref={slider}
        value={step}
        onChange={choose}
        onKeyDown={keepEditorKeysExceptNavigation}
        label={label}
        min={min}
        max={max}
        describe={describe}
        emojiOf={emojiOf}
        colorPaletteOf={colorPaletteOf}
        emptyText={emptyText}
      />
    </Box>
  )
}
