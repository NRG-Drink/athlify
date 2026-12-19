import { Button } from '@chakra-ui/react'
import { ChipGroup } from './ChipGroup'

interface ChoiceChipsProps<TValue extends string> {
  label: string
  options: readonly TValue[]
  /** The chosen option; undefined while none of them applies, as with a custom date range. */
  value: TValue | undefined
  optionLabel: (option: TValue) => string
  onChange: (value: TValue) => void
  isDisabled?: (option: TValue) => boolean
}

/** A chip group in which one entry is chosen. */
export function ChoiceChips<TValue extends string>({
  label,
  options,
  value,
  optionLabel,
  onChange,
  isDisabled,
}: ChoiceChipsProps<TValue>) {
  return (
    <ChipGroup label={label}>
      {options.map((option) => (
        <Button
          key={option}
          size="xs"
          variant={option === value ? 'solid' : 'outline'}
          aria-pressed={option === value}
          disabled={isDisabled?.(option)}
          onClick={() => onChange(option)}
        >
          {optionLabel(option)}
        </Button>
      ))}
    </ChipGroup>
  )
}
