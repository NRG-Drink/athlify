import { Box } from '@chakra-ui/react'
import type { ColDef, IOverlayParams } from 'ag-grid-community'
import type { AgGridReactProps } from 'ag-grid-react'
import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useTableFullScreen } from '../../layouts/useTableFullScreen'
import { AgGridTable } from './AgGridTable'
import { GRID_PAGE_SIZE } from './gridPaging'
import { useViewportFillHeight } from './useViewportFillHeight'

const filterOptionKeys = [
  'equals',
  'notEqual',
  'contains',
  'notContains',
  'startsWith',
  'endsWith',
  'blank',
  'notBlank',
  'lessThan',
  'greaterThan',
  'inRange',
  'before',
  'after',
] as const

const defaultColDef: ColDef = { resizable: true, sortable: true, filter: true }

// AG Grid does not refresh a shown overlay, so the hint reaches it through this context.
const EmptyHintContext = createContext<ReactNode>(null)

function EmptyHintOverlay() {
  return (
    <Box p="4" pointerEvents="auto">
      {useContext(EmptyHintContext)}
    </Box>
  )
}

const emptyHintSelector = ({ overlayType }: IOverlayParams) =>
  overlayType === 'noRows' || overlayType === 'noMatchingRows'
    ? { component: EmptyHintOverlay }
    : undefined

type InfiniteAgGridTableProps<TData> = Omit<AgGridReactProps<TData>, 'rowModelType'> & {
  ariaLabel: string
  /** Translation namespace holding `gridFilter.options.*`, for example `events`. */
  localeNamespace: string
  height?: string
  /** Ends the grid at the bottom of the viewport; `height` applies until it is measured. */
  fillViewport?: boolean
  /** Shown instead of the plain "no rows" text. */
  emptyHint?: ReactNode
}

/** A grid with the server-paged row model, the shared paging settings and translated filter labels. */
export function InfiniteAgGridTable<TData>({
  localeNamespace,
  height = 'clamp(24rem, calc(100dvh - 22rem), 48rem)',
  fillViewport = false,
  emptyHint,
  localeText,
  ...props
}: InfiniteAgGridTableProps<TData>) {
  const { t, i18n } = useTranslation()
  const { fullScreen } = useTableFullScreen()
  const { ref: fillRef, height: filledHeight } = useViewportFillHeight(fillViewport || fullScreen)

  const mergedLocaleText = useMemo(
    () => ({
      ...Object.fromEntries(
        filterOptionKeys.map((key) => [key, t(`${localeNamespace}.gridFilter.options.${key}`)]),
      ),
      ...localeText,
    }),
    [localeNamespace, localeText, t],
  )

  return (
    <EmptyHintContext value={emptyHint}>
      <Box ref={fillRef}>
        <AgGridTable<TData>
          key={i18n.resolvedLanguage}
          height={filledHeight ?? height}
          rowModelType="infinite"
          cacheBlockSize={GRID_PAGE_SIZE}
          maxBlocksInCache={5}
          rowBuffer={10}
          suppressRowVirtualisation={false}
          defaultColDef={defaultColDef as ColDef<TData>}
          localeText={mergedLocaleText}
          overlayComponentSelector={emptyHint ? emptyHintSelector : undefined}
          {...props}
        />
      </Box>
    </EmptyHintContext>
  )
}
