import { Box, Button, Flex, Grid, Heading, Stack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFormat } from '../../i18n/useFormat'
import { ActionsMenu } from './ActionsMenu'
import { statusStyle, usedShare, type MaintenanceEntry } from './maintenance'
import { ServiceForm } from './ServiceForm'
import { StatusBadge } from './StatusBadge'

export interface MaintenanceActions {
  busy: boolean
  onLogService: (entry: MaintenanceEntry, date: string, onSaved: () => void) => void
  onEdit: (entry: MaintenanceEntry) => void
  onDelete: (entry: MaintenanceEntry) => void
}

export function MaintenanceRow({
  entry,
  busy,
  onLogService,
  onEdit,
  onDelete,
}: MaintenanceActions & { entry: MaintenanceEntry }) {
  const { t } = useTranslation()
  const format = useFormat()
  const [logging, setLogging] = useState(false)
  const { cycle, equipment } = entry
  const name = `${cycle.name} · ${equipment}`
  const share = usedShare(cycle)
  const progress = [
    cycle.intervalDistance == null
      ? null
      : t('garage.maintenance.distanceProgress', {
          used:
            cycle.distanceSinceService == null ? '—' : format.number(cycle.distanceSinceService, 1),
          interval: format.number(cycle.intervalDistance, 1),
        }),
    cycle.intervalDays == null
      ? null
      : t('garage.maintenance.daysProgress', {
          used: cycle.daysSinceService ?? '—',
          interval: cycle.intervalDays,
        }),
  ].filter((text) => text !== null)

  return (
    <Stack as="li" gap="4" p="4" borderBottomWidth="1px" borderColor="border">
      <Grid
        gap="4"
        alignItems="center"
        templateColumns={{ base: 'minmax(0, 1fr)', lg: 'minmax(0, 2fr) minmax(0, 2fr) auto' }}
      >
        <Stack gap="1" minW="0">
          <Heading as="h3" size="md" overflowWrap="anywhere">
            {cycle.name}
          </Heading>
          <Text textStyle="sm" color="fg.muted" overflowWrap="anywhere">
            {equipment} ·{' '}
            {cycle.lastServiceDate
              ? t('garage.maintenance.lastServiceDate', {
                  date: format.date(cycle.lastServiceDate),
                })
              : t(
                  cycle.status === 'UNKNOWN'
                    ? 'garage.maintenance.unknownReason'
                    : 'garage.maintenance.lastServiceDateMissing',
                )}
          </Text>
          {cycle.description && (
            <Text textStyle="sm" whiteSpace="pre-line" overflowWrap="anywhere">
              {cycle.description}
            </Text>
          )}
        </Stack>
        <Stack gap="2">
          <Flex justify="space-between" align="center" gap="2" wrap="wrap">
            <StatusBadge status={cycle.status}>
              {t(`garage.status.${cycle.status}`, { defaultValue: t('garage.status.UNKNOWN') })}
            </StatusBadge>
            <Text textStyle="sm" color="fg.muted" fontVariantNumeric="tabular-nums">
              {progress.join(' · ')}
            </Text>
          </Flex>
          <Box h="2" bg="bg.muted" borderRadius="l1" overflow="hidden" aria-hidden>
            {share !== null && (
              <Box
                h="full"
                w={`${Math.min(share, 1) * 100}%`}
                bg={`${statusStyle(cycle.status).token}.fg`}
              />
            )}
          </Box>
        </Stack>
        <Flex gap="2" justify="flex-end" wrap="wrap">
          {cycle.status !== 'INACTIVE' && (
            <Button
              variant="outline"
              aria-label={t('garage.maintenance.logServiceNamed', { name })}
              aria-expanded={logging}
              onClick={() => setLogging(true)}
            >
              {t('garage.maintenance.logService')}
            </Button>
          )}
          <ActionsMenu name={name} onEdit={() => onEdit(entry)} onDelete={() => onDelete(entry)} />
        </Flex>
      </Grid>
      {logging && (
        <ServiceForm
          busy={busy}
          onCancel={() => setLogging(false)}
          onSave={(date) => onLogService(entry, date, () => setLogging(false))}
        />
      )}
    </Stack>
  )
}
