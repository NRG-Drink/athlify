import { Button, Flex, IconButton, Stack, Text, VisuallyHidden } from '@chakra-ui/react'
import { startTransition, useOptimistic } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown, LuSave, LuRotateCcw } from 'react-icons/lu'
import { PageActionsTarget } from '../../../layouts/PageActionsTarget'
import { useDockedLayout } from '../../../layouts/useDockedLayout'
import { tagColorPalette, type TagColor } from '../../../lib/tagColors'
import { FilterPopover } from '../../FilterPopover'
import { TagDot } from '../../TagDot'
import type { SavedViewControls } from '../../saved-views/useSavedViews'
import { useFittingViews } from './useFittingViews'
import { ViewKey } from './ViewKey'
import { ViewList } from './ViewList'
import { ViewSwitchDialog } from './ViewSwitchDialog'
import { ViewUndo } from './ViewUndo'
import { useViewShortcuts } from './useViewShortcuts'

interface ViewLineProps {
  views: SavedViewControls<{ id: string; name: string; color?: TagColor | null }>
}

export function ViewLine({ views }: ViewLineProps) {
  const { t } = useTranslation()
  const docked = useDockedLayout()
  /** The clicked view, shown as chosen until the page shows it. */
  const [shownId, showAsChosen] = useOptimistic(views.selectedId)
  const highlight = (id: string) => startTransition(() => showAsChosen(id))
  const shownViews = {
    ...views,
    selectedId: shownId,
    onApply: (id: string) => {
      if (!views.isModified) highlight(id)
      views.onApply(id)
    },
    onDiscardAndSwitch: () => {
      if (views.switchQuestion) highlight(views.switchQuestion.id)
      views.onDiscardAndSwitch()
    },
  }
  const shortcuts = useViewShortcuts(shownViews)
  const ready = views.status === 'ready'
  const changed = views.isModified && shownId === views.selectedId
  const chosen = views.items.findIndex(({ id }) => id === shownId)
  const { container, track, group, shown } = useFittingViews(chosen)
  const hidden = shown ? views.items.length - shown.size : 0

  const saveLabel = t('savedViews.save')
  const restoreLabel = t('savedViews.restore')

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
                const current = view.id === shownId
                const modified = current && changed
                const fits = !shown || shown.has(index)
                const key = shortcuts.keyOf(index)
                return (
                  <Button
                    key={view.id}
                    size="sm"
                    variant="ghost"
                    colorPalette={tagColorPalette(view.id, view.color)}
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
                    onClick={() => shownViews.onApply(view.id)}
                  >
                    <TagDot id={view.id} color={view.color} />
                    <Text as="span" truncate>
                      {view.name}
                    </Text>
                    {modified && (
                      <Text as="span" aria-hidden>
                        ✱
                      </Text>
                    )}
                    <ViewKey place={index} enabled={shortcuts.enabled} />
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
              content={(close) => (
                <ViewList views={shownViews} shortcuts={shortcuts} close={close} />
              )}
            />
            {(!docked || changed) && (
              <Flex align="center" gap="0.5" flexShrink="0" ps="1" borderStartWidth="1px">
                <IconButton
                  size="sm"
                  variant={changed ? 'solid' : 'ghost'}
                  aria-label={saveLabel}
                  title={saveLabel}
                  onClick={() => void views.onSave()}
                  disabled={!changed || !views.canSave || views.isSaving}
                >
                  <LuSave aria-hidden />
                </IconButton>
                <IconButton
                  size="sm"
                  variant={changed ? 'subtle' : 'ghost'}
                  aria-label={restoreLabel}
                  title={restoreLabel}
                  onClick={views.onDiscard}
                  disabled={!changed || views.isSaving}
                >
                  <LuRotateCcw aria-hidden />
                </IconButton>
              </Flex>
            )}
          </Flex>
        </Flex>
        <PageActionsTarget slot="view" />
      </Flex>
      <ViewUndo views={views} />
      <ViewSwitchDialog views={shownViews} />
      <VisuallyHidden role="status">{changed ? t('savedViews.modified') : ''}</VisuallyHidden>
    </Stack>
  )
}
