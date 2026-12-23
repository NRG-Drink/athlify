import { Button, Flex, IconButton, Stack, Text, VisuallyHidden } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown, LuPlus, LuSave } from 'react-icons/lu'
import { useDockedLayout } from '../../../layouts/useDockedLayout'
import { tagColorPalette } from '../../../lib/tagColors'
import { FilterPopover } from '../../FilterPopover'
import { TagDot } from '../../TagDot'
import type { SavedViewControls } from '../../saved-views/useSavedViews'
import { useFittingViews } from './useFittingViews'
import { ViewList } from './ViewList'
import { ViewNameField } from './ViewNameField'
import { ViewUndo } from './ViewUndo'
import { useViewShortcuts } from './useViewShortcuts'

interface ViewLineProps {
  views: SavedViewControls<{ id: string; name: string }>
}

/** The saved views of a page on their own line: one click shows a view. */
export function ViewLine({ views }: ViewLineProps) {
  const { t } = useTranslation()
  const docked = useDockedLayout()
  const [naming, setNaming] = useState(false)
  const shortcuts = useViewShortcuts(views)
  const ready = views.status === 'ready'
  const changed = views.isModified
  const chosen = views.items.findIndex(({ id }) => id === views.selectedId)
  const { container, track, group, shown } = useFittingViews(
    chosen,
    JSON.stringify([
      views.items.map(({ name }) => name),
      views.status,
      changed,
      naming,
      shortcuts.enabled,
      docked,
    ]),
  )
  const hidden = shown ? views.items.length - shown.size : 0

  const changedActions = changed && (
    <Flex align="center" gap="2" flexShrink="0">
      <Button
        size="sm"
        onClick={() => void views.onSave()}
        disabled={!views.canSave || views.isSaving}
      >
        <LuSave aria-hidden />
        {t('savedViews.save')}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => views.onApply(views.selectedId)}
        disabled={views.isSaving}
      >
        {t('savedViews.discard')}
      </Button>
    </Flex>
  )

  return (
    <Stack gap="2" minW="0">
      <Flex align="center" gap="2" minW="0">
        <Flex ref={container} flex="1 1 0" minW="0">
          <Flex ref={track} align="center" gap="0.5" maxW="full" p="0.5" bg="bg.muted" rounded="l3">
            <Flex
              ref={group}
              role="group"
              aria-label={t('savedViews.line')}
              align="center"
              gap="0.5"
              minW="0"
              overflow="hidden"
              position="relative"
            >
              {views.items.map((view, index) => {
                const current = view.id === views.selectedId
                const modified = current && changed
                const fits = !shown || shown.has(index)
                const key = shortcuts.enabled && index < 9 ? String(index + 1) : undefined
                return (
                  <Button
                    key={view.id}
                    size="sm"
                    variant="ghost"
                    colorPalette={tagColorPalette(view.id)}
                    aria-pressed={current}
                    aria-keyshortcuts={key}
                    aria-label={
                      modified ? t('savedViews.changedName', { name: view.name }) : view.name
                    }
                    title={view.name}
                    flexShrink={shown?.size === 1 ? 1 : 0}
                    minW="0"
                    maxW="14rem"
                    borderWidth="1px"
                    borderColor={current ? 'colorPalette.solid' : 'transparent'}
                    bg={current ? 'colorPalette.subtle' : 'transparent'}
                    color={current ? 'fg' : 'fg.muted'}
                    fontWeight={current ? 'bold' : 'medium'}
                    {...(!fits && { visibility: 'hidden', position: 'absolute' })}
                    onClick={() => {
                      if (!current) views.onApply(view.id)
                    }}
                  >
                    <TagDot id={view.id} />
                    <Text as="span" truncate>
                      {view.name}
                    </Text>
                    {modified && (
                      <Text as="span" aria-hidden>
                        ✱
                      </Text>
                    )}
                    {key && !docked && (
                      <Text as="span" aria-hidden fontSize="xs" color="fg.muted">
                        {key}
                      </Text>
                    )}
                  </Button>
                )
              })}
            </Flex>
            {views.status === 'loading' && (
              <Text fontSize="sm" color="fg.muted" px="2">
                {t('savedViews.loading')}
              </Text>
            )}
            <FilterPopover
              title={t('savedViews.all')}
              trigger={
                <Button
                  size="sm"
                  variant="ghost"
                  flexShrink="0"
                  minW="14"
                  px="2"
                  disabled={!ready}
                  aria-label={
                    hidden > 0
                      ? t('savedViews.allWithMore', { count: hidden })
                      : t('savedViews.all')
                  }
                >
                  {hidden > 0 && `+${hidden}`}
                  <LuChevronDown aria-hidden />
                </Button>
              }
              content={(close) => <ViewList views={views} shortcuts={shortcuts} close={close} />}
            />
            {naming ? (
              <ViewNameField
                views={views.items}
                busy={views.isSaving}
                onSubmit={views.onCreate}
                onClose={() => setNaming(false)}
              />
            ) : (
              <IconButton
                size="sm"
                variant="ghost"
                flexShrink="0"
                aria-label={t('savedViews.new')}
                title={t('savedViews.new')}
                onClick={() => setNaming(true)}
                disabled={!ready || !views.canSave || views.isSaving}
              >
                <LuPlus aria-hidden />
              </IconButton>
            )}
          </Flex>
        </Flex>
        {!docked && changedActions}
      </Flex>
      {docked && changedActions}
      <ViewUndo views={views} />
      <VisuallyHidden role="status">{changed ? t('savedViews.modified') : ''}</VisuallyHidden>
    </Stack>
  )
}
