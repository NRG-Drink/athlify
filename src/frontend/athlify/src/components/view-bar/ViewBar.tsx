import { Box, Button, Flex, Stack } from '@chakra-ui/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuRotateCcw } from 'react-icons/lu'
import { PageActionsTarget } from '../../layouts/PageActionsTarget'
import { useDockedLayout } from '../../layouts/useDockedLayout'
import { useTableFullScreen } from '../../layouts/useTableFullScreen'
import { SavedViewsFeedback } from '../saved-views/SavedViewsFeedback'
import type { SavedViewControls } from '../saved-views/useSavedViews'
import { DisplayMenu } from './DisplayMenu'
import { FilterMenu } from './FilterMenu'
import { FullScreenBar } from './FullScreenBar'
import { ViewLine } from './view-line/ViewLine'

export interface ViewBarFilters {
  /** The filter controls in the row, from `sm`. */
  row: ReactNode
  /** The filter controls in the sheet, on phones. */
  sheet: ReactNode
  /** A field that stays in the row on phones, such as the search. */
  phoneRow?: ReactNode
  /** How many filters of the sheet are set. */
  sheetCount: number
  /** Whether any filter differs from the default. */
  canReset: boolean
  onReset: () => void
  /** Filters that stay behind a button from `sm` too; the row then ends in the two menus. */
  menu?: { content: ReactNode; count: number }
}

export interface ViewBarDisplay {
  /** The buttons of the display settings, from `sm`, unless the row uses menus. */
  row?: ReactNode
  /** All display settings in one sheet, on phones. */
  sheet: ReactNode
}

interface ViewBarProps {
  views: SavedViewControls<{ id: string; name: string }>
  filters: ViewBarFilters
  display: ViewBarDisplay
}

export function ViewBar({ views, filters, display }: ViewBarProps) {
  const { t } = useTranslation()
  const phone = useDockedLayout()
  const resetLabel = t('pageControls.resetFilters')
  const compact = filters.phoneRow !== undefined
  const { fullScreen } = useTableFullScreen()
  const [foldedChoice, setFolded] = useState(false)
  const folded = fullScreen && !phone && foldedChoice
  const wasFullScreen = useRef(fullScreen)

  useEffect(() => {
    if (wasFullScreen.current && !fullScreen) {
      document.querySelector<HTMLElement>('[data-full-screen-toggle]')?.focus()
    }
    wasFullScreen.current = fullScreen
  }, [fullScreen])

  const actions = (
    <Flex align="center" justify="flex-end" gap="2" ms="auto" flexShrink="0">
      {!phone && display.row}
      <PageActionsTarget slot="header" />
      <PageActionsTarget slot="primary" />
    </Flex>
  )

  const filterMenu = (count: number, content: ReactNode) => (
    <FilterMenu
      count={count}
      canReset={filters.canReset}
      onReset={filters.onReset}
      compact={phone && compact}
    >
      {content}
    </FilterMenu>
  )
  const displayMenu = <DisplayMenu compact={phone && compact}>{display.sheet}</DisplayMenu>

  return (
    <Stack gap="2" minW="0">
      {fullScreen && (
        <FullScreenBar
          folded={folded}
          onFoldedChange={setFolded}
          filterCount={filters.sheetCount}
        />
      )}
      <Stack gap="2" minW="0" display={folded ? 'none' : 'flex'}>
        {!(fullScreen && phone) && <ViewLine views={views} />}
        {phone ? (
          <Flex align="center" gap="2" minW="0">
            {compact && (
              <Box flex="1" minW="0">
                {filters.phoneRow}
              </Box>
            )}
            {filterMenu(filters.sheetCount, filters.sheet)}
            {displayMenu}
            {actions}
          </Flex>
        ) : (
          <Flex align="flex-start" wrap="wrap" gap="2">
            {filters.row}
            {filters.menu ? (
              <>
                {filterMenu(filters.menu.count, filters.menu.content)}
                {displayMenu}
              </>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                aria-label={resetLabel}
                title={resetLabel}
                disabled={!filters.canReset}
                onClick={filters.onReset}
              >
                <LuRotateCcw aria-hidden />
                {t('viewBar.reset')}
              </Button>
            )}
            {actions}
          </Flex>
        )}
      </Stack>
      <SavedViewsFeedback views={views} />
    </Stack>
  )
}
