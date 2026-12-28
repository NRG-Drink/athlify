import { Skeleton, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { GridPageSkeleton } from '../components/GridPageSkeleton'
import { LoadingIndicator, Page } from '../components/Page'
import { ViewBarSkeleton } from '../components/ViewBarSkeleton'
import { CalendarSkeleton } from '../features/activities/calendar/CalendarSkeleton'
import { UsersSkeleton } from '../features/admin-users/UsersSkeleton'
import { GarageSkeleton } from '../features/garage/GarageSkeleton'
import { SettingsSkeleton } from '../features/settings/SettingsSkeleton'
import { TagsAndTypesSkeleton } from '../features/settings/tags-and-types/TagsAndTypesSkeleton'
import { paths } from '../navigation/paths'

function ChartAndTableSkeleton() {
  const { t } = useTranslation()
  return (
    <Stack gap="4" role="status" aria-busy="true" aria-label={t('page.loading')}>
      <ViewBarSkeleton />
      <Skeleton h="80" borderRadius="l3" />
      <Skeleton h="clamp(20rem, 60dvh, 36rem)" borderRadius="l3" />
    </Stack>
  )
}

/** Shown while a page's code loads: what the page itself shows while its data loads. */
export function RouteSkeleton() {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  switch (pathname) {
    case paths.dashboard:
    case paths.bodyStats:
      return <ChartAndTableSkeleton />
    case paths.activities:
      return <GridPageSkeleton />
    case paths.events:
      return <GridPageSkeleton countRowHeight="5" />
    case paths.activitiesCalendar:
      return (
        <Stack gap="4">
          <Skeleton h="8" w="17" ms="auto" borderRadius="l2" />
          <CalendarSkeleton />
        </Stack>
      )
    case paths.garage:
    case paths.garageShowroom:
      return <GarageSkeleton />
    case paths.settings:
      return (
        <Page title={t('nav.settings')}>
          <SettingsSkeleton />
        </Page>
      )
    case paths.tagsAndTypes:
      return (
        <Page title={t('tagsAndTypes.title')}>
          <TagsAndTypesSkeleton />
        </Page>
      )
    case paths.adminUsers:
      return (
        <Page title={t('adminUsers.title')} actions={<Skeleton h="10" w="31" borderRadius="l2" />}>
          <UsersSkeleton />
        </Page>
      )
    default:
      return <LoadingIndicator />
  }
}
