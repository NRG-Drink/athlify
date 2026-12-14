import { Stack } from '@chakra-ui/react'
import type { MaintenanceEntry } from './maintenance'
import { MaintenanceRow, type MaintenanceActions } from './MaintenanceRow'

export function MaintenanceList({
  entries,
  ...actions
}: MaintenanceActions & { entries: readonly MaintenanceEntry[] }) {
  return (
    <Stack
      as="ul"
      role="list"
      gap="0"
      listStyleType="none"
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="l3"
    >
      {entries.map((entry) => (
        <MaintenanceRow key={entry.cycle.id} entry={entry} {...actions} />
      ))}
    </Stack>
  )
}
