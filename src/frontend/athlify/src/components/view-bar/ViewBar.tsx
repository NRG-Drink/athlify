import { Box, Flex, Grid } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { PageActionsTarget } from '../../layouts/PageActionsTarget'
import { useDockedLayout } from '../../layouts/useDockedLayout'
import { FilterPopover } from '../FilterPopover'
import { SavedViewsFeedback } from '../saved-views/SavedViewsFeedback'
import type { SavedViewControls } from '../saved-views/useSavedViews'
import { ViewLine } from './view-line/ViewLine'
import type { ViewBarChip } from './viewBarChip'
import { ViewBarChipButton } from './ViewBarChipButton'
import { ViewBarDock } from './ViewBarDock'

interface ViewBarProps {
  views: SavedViewControls<{ id: string; name: string }>
  period: ViewBarChip
  filter: ViewBarChip
  display: ViewBarChip
}

/**
 * The controls of a data page: the saved views on their own line, then three chips for the period,
 * the filters and the display settings. The chips are a row from `sm` and a dock at the bottom of a
 * phone.
 */
export function ViewBar({ views, period, filter, display }: ViewBarProps) {
  const { t } = useTranslation()
  const docked = useDockedLayout()

  const chips = [
    { key: 'period', label: t('viewBar.period'), chip: period },
    { key: 'filter', label: t('viewBar.filter'), chip: filter },
    { key: 'display', label: t('viewBar.display'), chip: display },
  ].map(({ key, label, chip }) => (
    <FilterPopover
      key={key}
      title={label}
      trigger={
        <ViewBarChipButton label={label} value={chip.value} isSet={chip.isSet} docked={docked} />
      }
      content={chip.content}
    />
  ))

  return (
    <Box display={docked ? 'contents' : 'grid'} gridTemplateColumns="minmax(0, 1fr)" gap="2">
      <ViewLine views={views} />
      {docked ? (
        <ViewBarDock>
          <Flex align="center" gap="2">
            <Grid
              flex="1"
              minW="0"
              gap="1.5"
              templateColumns="minmax(0, 1fr) minmax(0, 0.9fr) minmax(0, 1.2fr)"
            >
              {chips}
            </Grid>
            <PageActionsTarget slot="primary" />
          </Flex>
        </ViewBarDock>
      ) : (
        <Flex align="center" wrap={{ base: 'wrap', lg: 'nowrap' }} gap="2">
          {chips}
          <Flex align="center" justify="flex-end" gap="2" ms="auto" flexShrink="0">
            <PageActionsTarget slot="header" />
            <PageActionsTarget slot="primary" />
          </Flex>
        </Flex>
      )}
      <SavedViewsFeedback views={views} />
    </Box>
  )
}
