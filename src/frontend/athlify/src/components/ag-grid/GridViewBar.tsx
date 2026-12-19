import { Stack } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { gridSavedViewTexts } from '../saved-views/savedViewTexts'
import type { SavedViewControls } from '../saved-views/useSavedViews'
import { ColumnChoices } from '../view-bar/ColumnChoices'
import { FullWidthChoice } from '../view-bar/FullWidthChoice'
import { ViewBar } from '../view-bar/ViewBar'
import { GridFilterContent } from './GridFilterContent'
import { GridPeriodContent } from './GridPeriodContent'
import type { GridColumnState } from './useGridColumnPreferences'
import type { GridPageFilterControls } from './useGridPageState'
import { usePeriodValue } from './usePeriodValue'

interface GridViewBarProps<TView extends { id: string; name: string }> {
  /**
   * Translation namespace holding `views.*` and `columns.*`; it also names the page for its
   * remembered width.
   */
  namespace: 'activities' | 'events' | 'bodyStats'
  filters: GridPageFilterControls
  views: SavedViewControls<TView>
  /** The columns the user can show or hide; leave out the action column. */
  columnIds: readonly string[]
  /** The `columns.*` translation key of a column whose key differs from its id. */
  columnLabelKeys?: Readonly<Record<string, string>>
  columnState: readonly GridColumnState[]
  onColumnVisibleChange: (columnId: string, visible: boolean) => void
  /** The page's own filters, the columns they cover and how many of them are set. */
  pageFilters?: { columnIds: readonly string[]; activeCount: number; content: ReactNode }
}

/** The view bar of a grid page. */
export function GridViewBar<TView extends { id: string; name: string }>({
  namespace,
  filters,
  views,
  columnIds,
  columnLabelKeys = {},
  columnState,
  onColumnVisibleChange,
  pageFilters,
}: GridViewBarProps<TView>) {
  const { t } = useTranslation()
  const columnLabel = (id: string) => t(`${namespace}.columns.${columnLabelKeys[id] ?? id}`)

  const periodValue = usePeriodValue(filters.fromFilter, filters.toFilter)

  const headerFilters = filters.columnFilterIds
    .filter((id) => !pageFilters?.columnIds.includes(id))
    .map((id) => ({ id, label: columnLabel(id) }))
  const activeCount =
    (filters.quickFilter.trim() ? 1 : 0) + headerFilters.length + (pageFilters?.activeCount ?? 0)

  const visibleColumns = columnState.filter(({ hide }) => !hide).map(({ colId }) => colId)
  const shownCount = columnIds.filter((id) => visibleColumns.includes(id)).length
  const columnsKnown = columnState.length > 0

  return (
    <ViewBar
      views={views}
      texts={gridSavedViewTexts(t, namespace)}
      period={{
        value: periodValue,
        isSet: Boolean(filters.fromFilter || filters.toFilter),
        content: () => <GridPeriodContent filters={filters} />,
      }}
      filter={{
        value: activeCount ? t('viewBar.activeCount', { count: activeCount }) : t('viewBar.none'),
        isSet: activeCount > 0,
        content: () => (
          <GridFilterContent filters={filters} headerFilters={headerFilters}>
            {pageFilters?.content}
          </GridFilterContent>
        ),
      }}
      display={{
        value: columnsKnown ? t('viewBar.columnCount', { count: shownCount }) : '…',
        isSet: false,
        content: () => (
          <Stack gap="3">
            <ColumnChoices
              columns={columnIds.map((id) => ({ id, label: columnLabel(id) }))}
              visibleColumns={visibleColumns}
              disabled={!columnsKnown}
              onVisibleChange={onColumnVisibleChange}
            />
            <FullWidthChoice page={namespace} />
          </Stack>
        ),
      }}
    />
  )
}
