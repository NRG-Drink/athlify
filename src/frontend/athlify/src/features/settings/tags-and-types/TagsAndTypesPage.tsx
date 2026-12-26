import { Button, Grid, Link, Skeleton, Stack } from '@chakra-ui/react'
import type { TFunction } from 'i18next'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { LuArrowLeft, LuRotateCcw } from 'react-icons/lu'
import { graphql, useLazyLoadQuery, useRelayEnvironment, fetchQuery } from 'react-relay'
import { Link as RouterLink } from 'react-router-dom'
import { ColorPicker } from '../../../components/ColorPicker'
import { Page } from '../../../components/Page'
import { QueryBoundary } from '../../../components/QueryBoundary'
import { TagChips } from '../../../components/TagChips'
import type { TagColor } from '../../../lib/tagColors'
import { paths } from '../../../navigation/paths'
import { useFetchKey } from '../../../relay/useFetchKey'
import { useRefetchOnFocus } from '../../../relay/useRefetchOnFocus'
import { SettingsPanel } from '../SettingsPanel'
import { EntryList } from './EntryList'
import { useTagsAndTypesMutations } from './useTagsAndTypesMutations'
import type { TagsAndTypesPageQuery } from './__generated__/TagsAndTypesPageQuery.graphql'

const pageQuery = graphql`
  query TagsAndTypesPageQuery {
    activityTypes(first: 200) {
      nodes {
        id
        name
        color
        activityCount
      }
    }
    eventTypes(first: 200) {
      nodes {
        id
        name
        color
        eventCount
      }
    }
    tags(first: 200) {
      nodes {
        id
        name
        color
        usage {
          activityCount
          bicycleCount
          gadgetCount
          eventCount
        }
      }
    }
  }
`

type TagUsage = {
  activityCount: number
  bicycleCount: number
  gadgetCount: number
  eventCount: number
}

const usageKinds = [
  ['activities', 'activityCount'],
  ['bicycles', 'bicycleCount'],
  ['gadgets', 'gadgetCount'],
  ['events', 'eventCount'],
] as const

/** "12 activities, 1 bicycle" in the user's language; empty when the tag is unused. */
function tagUsageText(t: TFunction, language: string, usage: TagUsage) {
  const parts = usageKinds
    .filter(([, field]) => usage[field] > 0)
    .map(([kind, field]) => t(`tagsAndTypes.usage.${kind}`, { count: usage[field] }))
  return parts.length === 0 ? '' : new Intl.ListFormat(language).format(parts)
}

function TagsAndTypesContent({ fetchKey }: { fetchKey: number }) {
  const { t, i18n } = useTranslation()
  const environment = useRelayEnvironment()
  const data = useLazyLoadQuery<TagsAndTypesPageQuery>(
    pageQuery,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  )
  const reload = useCallback(() => {
    fetchQuery(environment, pageQuery, {}, { fetchPolicy: 'network-only' }).subscribe({
      error: (error: Error) => console.error('Could not reload tags and types.', error),
    })
  }, [environment])
  useRefetchOnFocus(pageQuery)
  const mutations = useTagsAndTypesMutations(reload)

  const types = (data.activityTypes?.nodes ?? []).map((type) => ({
    id: type.id,
    name: type.name,
    color: type.color as TagColor,
    usage:
      type.activityCount > 0
        ? t('tagsAndTypes.usage.activities', { count: type.activityCount })
        : '',
  }))
  const eventTypes = (data.eventTypes?.nodes ?? []).map((type) => ({
    id: type.id,
    name: type.name,
    color: type.color as TagColor,
    usage: type.eventCount > 0 ? t('tagsAndTypes.usage.events', { count: type.eventCount }) : '',
  }))
  const tags = (data.tags?.nodes ?? []).map((tag) => ({
    id: tag.id,
    name: tag.name,
    color: tag.color as TagColor | null | undefined,
    usage: tagUsageText(t, i18n.language, tag.usage),
  }))

  return (
    <Stack gap="6">
      <Grid templateColumns={{ base: '1fr', lg: 'repeat(2, 1fr)', xl: 'repeat(3, 1fr)' }} gap="8">
        <SettingsPanel title={t('tagsAndTypes.types')}>
          <EntryList
            entries={types}
            busy={mutations.busy}
            newLabel={t('activityTypes.new')}
            renderName={(type) => <TagChips tags={[type]} />}
            renderActions={(type) => (
              <ColorPicker
                item={type}
                disabled={mutations.busy}
                allowAutomatic={false}
                onChange={(color) => mutations.updateType(type.id, type.name, color)}
              />
            )}
            deleteTitle={(name) => t('tagsAndTypes.deleteTypeTitle', { name })}
            deleteDescription={({ usage }) => t('tagsAndTypes.deleteTypeDescription', { usage })}
            onCreate={mutations.createType}
            onRename={({ id }, name, onSuccess) => mutations.updateType(id, name, null, onSuccess)}
            onDelete={mutations.deleteType}
          />
        </SettingsPanel>
        <SettingsPanel title={t('tagsAndTypes.eventTypes')}>
          <EntryList
            entries={eventTypes}
            busy={mutations.busy}
            newLabel={t('eventTypes.new')}
            renderName={(type) => <TagChips tags={[type]} />}
            renderActions={(type) => (
              <ColorPicker
                item={type}
                disabled={mutations.busy}
                allowAutomatic={false}
                onChange={(color) => mutations.updateEventType(type.id, type.name, color)}
              />
            )}
            deleteTitle={(name) => t('tagsAndTypes.deleteTypeTitle', { name })}
            deleteDescription={({ usage }) =>
              t('tagsAndTypes.deleteEventTypeDescription', { usage })
            }
            onCreate={mutations.createEventType}
            onRename={({ id }, name, onSuccess) =>
              mutations.updateEventType(id, name, null, onSuccess)
            }
            onDelete={mutations.deleteEventType}
          />
        </SettingsPanel>
        <SettingsPanel title={t('tagsAndTypes.tags')}>
          <EntryList
            entries={tags}
            busy={mutations.busy}
            newLabel={t('tags.new')}
            renderName={(tag) => <TagChips tags={[tag]} />}
            renderActions={(tag) => (
              <ColorPicker
                item={tag}
                disabled={mutations.busy}
                onChange={(color) => mutations.updateTag(tag.id, tag.name, color)}
              />
            )}
            deleteTitle={(name) => t('tagsAndTypes.deleteTagTitle', { name })}
            deleteDescription={({ usage }) => t('tagsAndTypes.deleteTagDescription', { usage })}
            onCreate={mutations.createTag}
            onRename={({ id, color }, name, onSuccess) =>
              mutations.updateTag(id, name, color ?? null, onSuccess)
            }
            onDelete={mutations.deleteTag}
          />
        </SettingsPanel>
      </Grid>
      <Button
        variant="outline"
        alignSelf="start"
        loading={mutations.busy}
        onClick={mutations.restore}
      >
        <LuRotateCcw aria-hidden />
        {t('tagsAndTypes.restore')}
      </Button>
    </Stack>
  )
}

export function TagsAndTypesPage() {
  const { t } = useTranslation()
  const [fetchKey, retry] = useFetchKey()
  return (
    <Page
      title={t('tagsAndTypes.title')}
      actions={
        <Link asChild>
          <RouterLink to={paths.settings}>
            <LuArrowLeft aria-hidden />
            {t('nav.settings')}
          </RouterLink>
        </Link>
      }
    >
      <QueryBoundary
        onRetry={retry}
        fallback={
          <Skeleton h="80" borderRadius="l3" role="status" aria-label={t('page.loading')} />
        }
        errorMessage={t('tagsAndTypes.loadFailed')}
      >
        <TagsAndTypesContent fetchKey={fetchKey} />
      </QueryBoundary>
    </Page>
  )
}
