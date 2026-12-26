import { RadioGroup, Stack, Text } from '@chakra-ui/react'

interface ChoiceListProps<TValue extends string> {
  label: string
  options: readonly TValue[]
  value: TValue
  optionLabel: (option: TValue) => string
  onChange: (value: TValue) => void
  isDisabled?: (option: TValue) => boolean
}

/** A display setting as a list in which one entry is chosen. */
export function ChoiceList<TValue extends string>({
  label,
  options,
  value,
  optionLabel,
  onChange,
  isDisabled,
}: ChoiceListProps<TValue>) {
  return (
    <Stack gap="1">
      <Text textStyle="kicker" color="fg.muted" aria-hidden>
        {label}
      </Text>
      <RadioGroup.Root
        size="sm"
        aria-label={label}
        value={value}
        onValueChange={(details) => onChange(details.value as TValue)}
      >
        <Stack gap="0">
          {options.map((option) => (
            <RadioGroup.Item
              key={option}
              value={option}
              disabled={isDisabled?.(option)}
              minH="9"
              px="1"
              alignItems="center"
            >
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemIndicator />
              <RadioGroup.ItemText>{optionLabel(option)}</RadioGroup.ItemText>
            </RadioGroup.Item>
          ))}
        </Stack>
      </RadioGroup.Root>
    </Stack>
  )
}
