import { Flex, Text } from '@chakra-ui/react'
import { RelativeDateField } from '../RelativeDateField'

interface RangeFilterFieldProps {
  label: string
  value: string
  invalidDateText: string
  /** Whether clearing the field commits an empty value. */
  commitEmpty?: boolean
  onCommit: (value: string) => void
}

/** A bound of the time range on the filter line, fixed or relative, with its name in front. */
export function RangeFilterField({ label, ...field }: RangeFilterFieldProps) {
  return (
    <Flex align="flex-start" gap="2" w="15rem">
      <Text as="span" aria-hidden fontSize="sm" color="fg.muted" lineHeight="2.25rem">
        {label}
      </Text>
      <RelativeDateField label={label} pastOnly {...field} />
    </Flex>
  )
}
