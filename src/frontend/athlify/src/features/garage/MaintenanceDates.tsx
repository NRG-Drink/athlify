import { Box, Flex, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { useFormat } from '../../i18n/useFormat'
import { LIMIT_POSITION, maintenanceDates } from './maintenance'
import type { MaintenanceCycle } from './garageTypes'

interface MaintenanceDatesProps {
  cycle: MaintenanceCycle
  purchaseDate: string | null | undefined
}

export function MaintenanceDates({ cycle, purchaseDate }: MaintenanceDatesProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const { start, due } = maintenanceDates(cycle, purchaseDate)
  const distance =
    cycle.intervalDistance == null
      ? null
      : `${format.number(cycle.intervalDistance, 0)} ${t('garage.distance.unit')}`
  const overdue = cycle.status === 'DUE'
  const startNote = cycle.lastServiceDate
    ? t('garage.maintenance.serviced')
    : t('garage.maintenance.bought')
  const dueNote = due
    ? [t('garage.maintenance.due'), distance].filter(Boolean).join(' · ')
    : distance && t('garage.maintenance.limit')

  return (
    <Box position="relative" minH="10" textStyle="xs" fontVariantNumeric="tabular-nums">
      {start && (
        <Flex direction="column" position="absolute" left="0">
          <Text as="span" color="fg.muted">
            {startNote}
          </Text>
          <Text as="span">{format.date(start)}</Text>
        </Flex>
      )}
      {dueNote && (
        <Flex
          direction="column"
          align="center"
          position="absolute"
          left={`${LIMIT_POSITION}%`}
          transform="translateX(-50%)"
          whiteSpace="nowrap"
          color={overdue ? 'maintenance.due.fg' : undefined}
        >
          <Text as="span" color={overdue ? undefined : 'fg.muted'}>
            {dueNote}
          </Text>
          <Text as="span">{due ? format.date(due) : distance}</Text>
        </Flex>
      )}
    </Box>
  )
}
