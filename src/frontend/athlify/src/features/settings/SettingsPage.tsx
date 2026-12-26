import { Grid, Link, Skeleton, Text, type GridProps } from '@chakra-ui/react'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { Page } from '../../components/Page'
import { QueryBoundary } from '../../components/QueryBoundary'
import type { ApiLanguage } from '../../i18n/languages'
import { useFetchKey } from '../../relay/useFetchKey'
import { WahooPanel } from '../wahoo/WahooPanel'
import { AvatarPanel } from './AvatarPanel'
import { PasswordForm } from './PasswordForm'
import { ProfileForm } from './ProfileForm'
import { SettingsPanel } from './SettingsPanel'
import { paths } from '../../navigation/paths'
import type { SettingsPageQuery } from './__generated__/SettingsPageQuery.graphql'

const query = graphql`
  query SettingsPageQuery {
    me {
      id
      username
      firstName
      lastName
      language
      avatarId
    }
  }
`

/** The two-column layout of the forms; the skeleton shares it so the page does not jump. */
const SettingsGrid = (props: GridProps) => (
  <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap="8" {...props} />
)

/** Form-shaped placeholder, so the page does not jump when the profile arrives. */
function SettingsSkeleton() {
  const { t } = useTranslation()
  return (
    <SettingsGrid role="status" aria-busy="true" aria-label={t('page.loading')}>
      <Skeleton h="80" borderRadius="l3" />
      <Skeleton h="80" borderRadius="l3" />
      <Skeleton h="80" borderRadius="l3" />
    </SettingsGrid>
  )
}

function TagsAndTypesPanel() {
  const { t } = useTranslation()
  return (
    <SettingsPanel title={t('tagsAndTypes.title')}>
      <Text color="fg.muted">{t('tagsAndTypes.intro')}</Text>
      <Link asChild alignSelf="start">
        <RouterLink to={paths.tagsAndTypes}>{t('tagsAndTypes.manage')}</RouterLink>
      </Link>
    </SettingsPanel>
  )
}

function SettingsForms({ fetchKey }: { fetchKey: number }) {
  const { me } = useLazyLoadQuery<SettingsPageQuery>(
    query,
    {},
    { fetchKey, fetchPolicy: 'store-or-network' },
  )
  return (
    <SettingsGrid>
      <ProfileForm
        username={me.username}
        saved={{
          firstName: me.firstName,
          lastName: me.lastName,
          language: me.language as ApiLanguage,
        }}
      />
      <AvatarPanel avatarId={me.avatarId} name={`${me.firstName} ${me.lastName}`} />
      <PasswordForm />
      <WahooPanel />
      <TagsAndTypesPanel />
    </SettingsGrid>
  )
}

export function SettingsPage() {
  const { t } = useTranslation()
  const [fetchKey, retry] = useFetchKey()
  return (
    <Page title={t('nav.settings')}>
      <QueryBoundary
        onRetry={retry}
        fallback={<SettingsSkeleton />}
        errorMessage={t('settings.loadFailed')}
      >
        <SettingsForms fetchKey={fetchKey} />
      </QueryBoundary>
    </Page>
  )
}
