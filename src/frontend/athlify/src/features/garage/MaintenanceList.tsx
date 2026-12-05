import { Box, Button, Collapsible, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FoldIndicator } from '../../components/FoldIndicator'
import { needsAttention, type MaintenanceEntry } from './maintenance'
import { MaintenanceRow, type MaintenanceActions } from './MaintenanceRow'

export function MaintenanceList({
  entries,
  ...actions
}: MaintenanceActions & { entries: readonly MaintenanceEntry[] }) {
  const { t } = useTranslation()
  const urgent = entries.filter(needsAttention)
  const others = entries.filter((entry) => !needsAttention(entry))
  const rows = (items: readonly MaintenanceEntry[]) => (
    <Stack as="ul" role="list" gap="0" listStyleType="none">
      {items.map((entry) => (
        <MaintenanceRow key={entry.cycle.id} entry={entry} {...actions} />
      ))}
    </Stack>
  )

  return (
    <Box bg="bg.panel" borderWidth="1px" borderColor="border" borderRadius="l3">
      {urgent.length > 0 ? rows(urgent) : <Text p="4">{t('garage.maintenance.nothingDue')}</Text>}
      {others.length > 0 && (
        <Collapsible.Root lazyMount unmountOnExit>
          <Collapsible.Trigger asChild>
            <Button variant="ghost" w="full" justifyContent="flex-start">
              <FoldIndicator />
              {t('garage.maintenance.others', { count: others.length })}
            </Button>
          </Collapsible.Trigger>
          <Collapsible.Content>{rows(others)}</Collapsible.Content>
        </Collapsible.Root>
      )}
    </Box>
  )
}
