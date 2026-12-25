import { Stack } from '@chakra-ui/react'
import type { ChecklistOption } from '../Checklist'
import { ColumnChoices } from '../view-bar/ColumnChoices'
import { FullWidthChoice } from '../view-bar/FullWidthChoice'

interface GridDisplayContentProps {
  page: string
  columns: readonly ChecklistOption[]
  visibleColumns: readonly string[]
  disabled: boolean
  onVisibleChange: (columnId: string, visible: boolean) => void
}

export function GridDisplayContent({ page, ...choices }: GridDisplayContentProps) {
  return (
    <Stack gap="3">
      <ColumnChoices {...choices} />
      <FullWidthChoice page={page} />
    </Stack>
  )
}
