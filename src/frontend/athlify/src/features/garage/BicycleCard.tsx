import { Badge, Flex, Grid, Heading, Stack, Text } from '@chakra-ui/react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LuArchive, LuBike, LuPencil, LuRefreshCw } from 'react-icons/lu'
import { TagChips } from '../../components/TagChips'
import { useFormat } from '../../i18n/useFormat'
import type { BicycleItem } from './bicycleItems'

interface BicycleCardProps {
  bicycle: BicycleItem
}

export function BicycleCard({ bicycle }: BicycleCardProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const headingId = useId()
  const deactivated = bicycle.deactivatedOn !== null
  const SourceIcon = bicycle.source === 'STRAVA' ? LuRefreshCw : LuPencil

  return (
    <Grid
      as="article"
      aria-labelledby={headingId}
      templateColumns="auto minmax(0, 1fr) auto"
      templateAreas={'"icon title distance" ". details details"'}
      columnGap="3"
      rowGap="2"
      p="4"
      bg="bg.panel"
      borderWidth="1px"
      borderRadius="l3"
    >
      <Flex
        gridArea="icon"
        boxSize="10"
        align="center"
        justify="center"
        borderRadius="l3"
        bg={deactivated ? 'bg.muted' : 'brand.subtle'}
        color={deactivated ? 'fg.muted' : 'brand.fg'}
      >
        <LuBike aria-hidden />
      </Flex>
      <Stack gridArea="title" gap="1">
        <Heading as="h2" id={headingId} size="lg" overflowWrap="anywhere">
          {bicycle.name}
        </Heading>
        {bicycle.brandAndModel && (
          <Text textStyle="sm" color="fg.muted" overflowWrap="anywhere">
            {bicycle.brandAndModel}
          </Text>
        )}
      </Stack>
      <Stack gridArea="distance" gap="1" align="flex-end">
        <Text textStyle="kicker" color="fg.muted">
          {t('garage.distance.label')}
        </Text>
        <Flex align="baseline" gap="1" whiteSpace="nowrap">
          <Text as="span" textStyle="kpi" fontSize={{ base: '1.5rem', md: '2rem' }}>
            {format.number(bicycle.totalDistance, 1)}
          </Text>
          <Text as="span" color="fg.muted">
            {t('garage.distance.unit')}
          </Text>
        </Flex>
      </Stack>
      <Stack gridArea="details" gap="2">
        <Flex wrap="wrap" align="center" gap="2">
          {bicycle.deactivatedOn && (
            <Badge variant="subtle" bg="bg.muted" color="fg.muted">
              <LuArchive aria-hidden />
              {t('garage.deactivatedOn', { date: format.date(bicycle.deactivatedOn) })}
            </Badge>
          )}
          <TagChips tags={bicycle.tags} />
          <Badge variant="plain" px="2" borderWidth="1px" borderColor="border" color="fg.muted">
            <SourceIcon aria-hidden />
            {t(`sources.${bicycle.source}`, { defaultValue: bicycle.source })}
          </Badge>
        </Flex>
        <Text textStyle="sm" color="fg.muted">
          {bicycle.purchaseDate
            ? t('garage.purchaseDate', { date: format.date(bicycle.purchaseDate) })
            : t('garage.purchaseDateMissing')}
        </Text>
      </Stack>
    </Grid>
  )
}
