import { Grid, type GridProps } from '@chakra-ui/react'

type FormColumnsProps = Omit<GridProps, 'columns' | 'templateColumns'> & {
  /** Equal columns: one number, or one per breakpoint. */
  columns: number | Partial<Record<'base' | 'sm' | 'md' | 'lg', number>>
  templateColumns?: GridProps['templateColumns']
}

const equal = (count: number) => `repeat(${count}, minmax(0, 1fr))`

/** Fields of a form section side by side, aligned at their labels. */
export function FormColumns({ columns, templateColumns, ...props }: FormColumnsProps) {
  const template =
    typeof columns === 'number'
      ? equal(columns)
      : Object.fromEntries(Object.entries(columns).map(([key, count]) => [key, equal(count)]))
  return (
    <Grid gap="3" alignItems="start" templateColumns={templateColumns ?? template} {...props} />
  )
}
