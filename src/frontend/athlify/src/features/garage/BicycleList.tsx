import { Alert, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { graphql, useFragment } from 'react-relay'
import { localDateKey } from '../../lib/period'
import { BicycleCard } from './BicycleCard'
import { bicycleItems } from './bicycleItems'
import type { BicycleList_vehicles$key } from './__generated__/BicycleList_vehicles.graphql'

const vehiclesFragment = graphql`
  fragment BicycleList_vehicles on Vehicle @relay(plural: true) {
    id
    brand
    model
    nickname
    purchaseDate
    deactivationDate
    source
    totalDistance
    tags {
      id
      name
    }
  }
`

interface BicycleListProps {
  vehicles: BicycleList_vehicles$key
  /** The server has more bicycles than the list holds. */
  hasMore: boolean
}

export function BicycleList({ vehicles, hasMore }: BicycleListProps) {
  const { t, i18n } = useTranslation()
  const data = useFragment(vehiclesFragment, vehicles)
  const bicycles = bicycleItems(data, localDateKey(new Date()), i18n.language)

  return (
    <Stack gap="4" maxW="3xl">
      {hasMore && (
        <Alert.Root status="info" colorPalette="brand">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>
              {t('garage.moreAvailable', { shown: bicycles.length })}
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}
      <Text color="fg.muted" textStyle="sm">
        {t('garage.resultCount', { count: bicycles.length })}
      </Text>
      <Stack as="ul" role="list" aria-label={t('garage.listLabel')} gap="4" listStyleType="none">
        {bicycles.map((bicycle) => (
          <li key={bicycle.id}>
            <BicycleCard bicycle={bicycle} />
          </li>
        ))}
      </Stack>
    </Stack>
  )
}
