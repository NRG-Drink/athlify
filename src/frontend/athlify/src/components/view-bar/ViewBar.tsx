import { Box, Flex, Grid, Text, VisuallyHidden } from '@chakra-ui/react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { PageActionsTarget } from '../../layouts/PageActionsTarget'
import { useDockedLayout } from '../../layouts/useDockedLayout'
import { FilterPopover } from '../FilterPopover'
import type { SavedViewTexts } from '../saved-views/savedViewTexts'
import { SavedViewsFeedback } from '../saved-views/SavedViewsFeedback'
import type { SavedViewControls } from '../saved-views/useSavedViews'
import { ChangedViewActions } from './ChangedViewActions'
import { SavedViewDialogs } from './SavedViewDialogs'
import { useSavedViewDialogs } from './useSavedViewDialogs'
import type { ViewBarChip } from './viewBarChip'
import { ViewBarChipButton } from './ViewBarChipButton'
import { ViewBarDock } from './ViewBarDock'
import { ViewChipContent } from './ViewChipContent'

interface ViewBarProps<TItem extends { id: string; name: string }> {
  views: SavedViewControls<TItem>
  texts: SavedViewTexts
  period: ViewBarChip
  filter: ViewBarChip
  display: ViewBarChip
}

/**
 * The controls of a data page as four chips: the saved view, the period, the filters and the display
 * settings. One row from `sm`, a dock at the bottom of a phone.
 */
export function ViewBar<TItem extends { id: string; name: string }>({
  views,
  texts,
  period,
  filter,
  display,
}: ViewBarProps<TItem>) {
  const { t } = useTranslation()
  const docked = useDockedLayout()
  const viewChipRef = useRef<HTMLButtonElement>(null)
  const dialogs = useSavedViewDialogs(views)
  const ready = views.status === 'ready'
  const changed = views.isModified

  const chips = (
    <>
      <FilterPopover
        title={texts.group}
        trigger={
          <ViewBarChipButton
            ref={viewChipRef}
            label={texts.group}
            value={
              views.status === 'loading' ? texts.loading : dialogs.selectedName || t('viewBar.none')
            }
            isSet={dialogs.selectedName !== ''}
            changed={changed}
            docked={docked}
            disabled={!ready}
            {...(!docked && { flex: '1 1 6rem', maxW: 'max-content' })}
          />
        }
        content={(close) => (
          <ViewChipContent
            views={views}
            texts={texts}
            onChoose={dialogs.choose}
            onOpenDialog={dialogs.open}
            close={close}
          />
        )}
      />
      {[
        { key: 'period', label: t('viewBar.period'), chip: period },
        { key: 'filter', label: t('viewBar.filter'), chip: filter },
        { key: 'display', label: t('viewBar.display'), chip: display },
      ].map(({ key, label, chip }) => (
        <FilterPopover
          key={key}
          title={label}
          trigger={
            <ViewBarChipButton
              label={label}
              value={chip.value}
              isSet={chip.isSet}
              docked={docked}
            />
          }
          content={chip.content}
        />
      ))}
    </>
  )

  const changedActions = changed && (
    <ChangedViewActions
      views={views}
      texts={texts}
      onSave={() => dialogs.open('save')}
      compact={!docked}
    />
  )

  return (
    <Box display={docked ? 'contents' : 'grid'} gridTemplateColumns="minmax(0, 1fr)" gap="2">
      {docked ? (
        <ViewBarDock>
          {changed && (
            <Flex align="center" justify="space-between" gap="2" mb="2">
              <Text aria-hidden fontSize="sm" fontWeight="semibold">
                {texts.modified}
              </Text>
              <Flex gap="2">{changedActions}</Flex>
            </Flex>
          )}
          <Flex align="center" gap="2">
            <Grid
              flex="1"
              minW="0"
              gap="1.5"
              templateColumns="minmax(0, 1.25fr) minmax(0, 1fr) minmax(0, 0.9fr) minmax(0, 1.2fr)"
            >
              {chips}
            </Grid>
            <PageActionsTarget slot="primary" />
          </Flex>
        </ViewBarDock>
      ) : (
        <Flex align="center" wrap={{ base: 'wrap', lg: 'nowrap' }} gap="2">
          {chips}
          {changedActions}
          <Flex align="center" justify="flex-end" gap="2" ms="auto" flexShrink="0">
            <PageActionsTarget slot="header" />
            <PageActionsTarget slot="primary" />
          </Flex>
        </Flex>
      )}
      <VisuallyHidden role="status">{changed ? texts.modified : ''}</VisuallyHidden>
      <SavedViewsFeedback views={views} texts={texts} />
      <SavedViewDialogs
        state={dialogs}
        texts={texts}
        busy={views.isSaving}
        focusAfterDelete={() => viewChipRef.current}
      />
    </Box>
  )
}
