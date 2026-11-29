import { Tabs } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuBike, LuWatch } from 'react-icons/lu'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { useSearchParams } from 'react-router-dom'
import { Page, PageEmptyState } from '../../components/Page'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useFetchKey } from '../../relay/useFetchKey'
import { indicatorBar } from '../../theme/indicator'
import { BicycleList } from './BicycleList'
import { BicycleListSkeleton } from './BicycleListSkeleton'
import { garageTabs, parseGarageTab } from './garageTabs'
import type { GaragePageQuery } from './__generated__/GaragePageQuery.graphql'

const pageQuery = graphql`
  query GaragePageQuery {
    vehicles(first: 200) {
      nodes {
        ...BicycleList_vehicles
      }
      pageInfo {
        hasNextPage
      }
    }
  }
`

/** The selected tab carries the skewed indicator bar of the navigation instead of the default underline. */
const tabStyles = {
  h: '11',
  _after: indicatorBar,
  _selected: { color: 'brand.fg', _before: { display: 'none' }, _after: { opacity: 1 } },
} as const

/** Query options; rides change the distances on the server only, so every visit asks the server again. */
const freshData = { fetchPolicy: 'network-only' } as const

function GarageContent({ fetchKey }: { fetchKey: number }) {
  const { t } = useTranslation()
  const { vehicles } = useLazyLoadQuery<GaragePageQuery>(pageQuery, {}, { ...freshData, fetchKey })
  if (!vehicles.nodes) throw new Error('The response has no bicycles.')

  return (
    <>
      <Tabs.Content value="bicycles" pt="0">
        {vehicles.nodes.length === 0 ? (
          <PageEmptyState
            icon={LuBike}
            title={t('garage.empty.title')}
            message={t('garage.empty.message')}
          />
        ) : (
          <BicycleList vehicles={vehicles.nodes} hasMore={vehicles.pageInfo.hasNextPage} />
        )}
      </Tabs.Content>
      <Tabs.Content value="gadgets" pt="0">
        <PageEmptyState
          icon={LuWatch}
          title={t('garage.gadgetsSoon.title')}
          message={t('garage.gadgetsSoon.message')}
        />
      </Tabs.Content>
    </>
  )
}

export function GaragePage() {
  const { t } = useTranslation()
  const [fetchKey, retry] = useFetchKey()
  const [searchParams, setSearchParams] = useSearchParams()

  const selectTab = (tab: string) =>
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        params.set('tab', tab)
        return params
      },
      { replace: true },
    )

  return (
    <Page title={t('nav.garage')}>
      <Tabs.Root
        value={parseGarageTab(searchParams.get('tab'))}
        onValueChange={({ value }) => selectTab(value)}
        colorPalette="brand"
        display="grid"
        gap="6"
        lazyMount
        unmountOnExit
      >
        <Tabs.List>
          {garageTabs.map((tab) => (
            <Tabs.Trigger key={tab} value={tab} {...tabStyles}>
              {t(`garage.tabs.${tab}`)}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <QueryBoundary
          onRetry={retry}
          fallback={<BicycleListSkeleton />}
          errorMessage={t('garage.loadFailed')}
        >
          <GarageContent fetchKey={fetchKey} />
        </QueryBoundary>
      </Tabs.Root>
    </Page>
  )
}
