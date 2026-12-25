import { Box } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuColumns3 } from 'react-icons/lu'
import { useTableFullScreen } from '../../layouts/useTableFullScreen'
import { DEFAULT_FROM } from '../../lib/period'
import type { SavedViewControls } from '../saved-views/useSavedViews'
import { ColumnChoices } from '../view-bar/ColumnChoices'
import { DisplayButton } from '../view-bar/DisplayButton'
import { FullScreenButton } from '../view-bar/FullScreenButton'
import { FullWidthToggle } from '../view-bar/FullWidthToggle'
import { RangeFilterField } from '../view-bar/RangeFilterField'
import { ViewBar } from '../view-bar/ViewBar'
import { GridPeriodContent } from './GridPeriodContent'
import { GridQuickFilter } from './GridQuickFilter'
import type { ColumnPin, GridColumnState } from './useGridColumnPreferences'
import type { GridPageFilterControls } from './useGridPageState'

interface GridViewBarProps {
  /** Namespace of `columns.*`; it also names the page for its remembered width. */
  namespace: 'activities' | 'events' | 'bodyStats'
  filters: GridPageFilterControls
  views: SavedViewControls<{ id: string; name: string }>
  /** The columns the user can show or hide; leave out the action column. */
  columnIds: readonly string[]
  /** The `columns.*` translation key of a column whose key differs from its id. */
  columnLabelKeys?: Readonly<Record<string, string>>
  columnState: readonly GridColumnState[]
  onColumnVisibleChange: (columnId: string, visible: boolean) => void
  onColumnPinChange: (columnId: string, pin: ColumnPin) => void
  /** The page's own filters, which the phone's sheet offers beside the time range. */
  phoneFilters?: ReactNode
}

export function GridViewBar({
  namespace,
  filters,
  views,
  columnIds,
  columnLabelKeys = {},
  columnState,
  onColumnVisibleChange,
  onColumnPinChange,
  phoneFilters,
}: GridViewBarProps) {
  const { t } = useTranslation()
  const { fullScreen } = useTableFullScreen()
  const invalidDateText = t('pageControls.invalidDate')
  const ownRange = filters.fromFilter !== DEFAULT_FROM || filters.toFilter !== ''
  const columnFilters = filters.columnFilterIds.length

  const display = (
    <ColumnChoices
      columns={columnIds.map((id) => ({
        id,
        label: t(`${namespace}.columns.${columnLabelKeys[id] ?? id}`),
      }))}
      columnState={columnState}
      disabled={columnState.length === 0}
      onVisibleChange={onColumnVisibleChange}
      onPinChange={onColumnPinChange}
    />
  )

  return (
    <ViewBar
      views={views}
      filters={{
        row: (
          <>
            <RangeFilterField
              label={t('pageControls.from')}
              value={filters.fromFilter}
              invalidDateText={invalidDateText}
              commitEmpty
              onCommit={filters.onFromFilterChange}
            />
            <RangeFilterField
              label={t('pageControls.to')}
              value={filters.toFilter}
              invalidDateText={invalidDateText}
              commitEmpty
              onCommit={filters.onToFilterChange}
            />
            <Box flex="1 1 9rem" maxW="15rem">
              <GridQuickFilter filters={filters} />
            </Box>
          </>
        ),
        phoneRow: <GridQuickFilter filters={filters} />,
        sheet: (
          <>
            <GridPeriodContent filters={filters} />
            {phoneFilters}
          </>
        ),
        sheetCount: columnFilters + (ownRange ? 1 : 0),
        canReset: ownRange || columnFilters > 0 || filters.quickFilter !== '',
        onReset: filters.onResetFilters,
      }}
      display={{
        row: (
          <>
            {!fullScreen && <FullWidthToggle page={namespace} />}
            <FullScreenButton />
            <DisplayButton
              label={t('viewBar.columns')}
              icon={<LuColumns3 aria-hidden />}
              content={display}
            />
          </>
        ),
        sheet: (
          <>
            {display}
            <FullScreenButton withLabel />
          </>
        ),
      }}
    />
  )
}
