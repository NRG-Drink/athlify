import { Field } from '@chakra-ui/react'
import { RelativeDateField } from './RelativeDateField'

interface DateBoundFieldProps {
  label: string
  value: string
  invalidDateText: string
  /** Whether clearing the field commits an empty value. */
  commitEmpty?: boolean
  onCommit: (value: string) => void
}

/** A labelled bound of a date range inside a chip's popover or sheet. */
export function DateBoundField({ label, ...field }: DateBoundFieldProps) {
  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <RelativeDateField label={label} portalled={false} {...field} />
    </Field.Root>
  )
}
