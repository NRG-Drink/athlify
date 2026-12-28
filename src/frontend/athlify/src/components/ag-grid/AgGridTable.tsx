import { Box } from '@chakra-ui/react'
import {
  CellApiModule,
  CellStyleModule,
  CheckboxEditorModule,
  ClientSideRowModelApiModule,
  ClientSideRowModelModule,
  ColumnApiModule,
  CustomEditorModule,
  CustomFilterModule,
  DateEditorModule,
  EventApiModule,
  GridStateModule,
  InfiniteRowModelModule,
  LargeTextEditorModule,
  LocaleModule,
  ModuleRegistry,
  NumberEditorModule,
  NumberFilterModule,
  PinnedRowModule,
  RenderApiModule,
  RowApiModule,
  RowStyleModule,
  ScrollApiModule,
  TextEditorModule,
  TextFilterModule,
  TooltipModule,
  type ColDef,
} from 'ag-grid-community'
import { AgGridProvider, AgGridReact, type AgGridReactProps } from 'ag-grid-react'
import { useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useColorMode } from '../ui/color-mode'
import { gridKeyboardColDef } from './gridKeyboard'
import { gridThemeFor } from './gridTheme'
import { useRestoreControlFocus } from './useRestoreControlFocus'

/** Only what the grids use, to keep the bundle small; the test setup fails on a missing one. */
const gridModules = [
  ClientSideRowModelModule,
  InfiniteRowModelModule,
  PinnedRowModule,
  TextFilterModule,
  NumberFilterModule,
  CustomFilterModule,
  TextEditorModule,
  LargeTextEditorModule,
  NumberEditorModule,
  DateEditorModule,
  CheckboxEditorModule,
  CustomEditorModule,
  CellStyleModule,
  RowStyleModule,
  TooltipModule,
  LocaleModule,
  GridStateModule,
  CellApiModule,
  ColumnApiModule,
  RowApiModule,
  ClientSideRowModelApiModule,
  RenderApiModule,
  ScrollApiModule,
  EventApiModule,
]

ModuleRegistry.registerModules(gridModules)

type AgGridTableProps<TData> = AgGridReactProps<TData> & {
  ariaLabel: string
  height: string
  busy?: boolean
}

export function AgGridTable<TData>({
  ariaLabel,
  height,
  busy,
  defaultColDef,
  localeText,
  ...props
}: AgGridTableProps<TData>) {
  const { t } = useTranslation()
  const { colorMode } = useColorMode()
  const region = useRef<HTMLDivElement>(null)
  useRestoreControlFocus(region, props.columnDefs)
  const mergedColDef = useMemo(
    () => ({ ...gridKeyboardColDef, ...defaultColDef }) as ColDef<TData>,
    [defaultColDef],
  )
  const mergedLocaleText = useMemo(
    () => ({ noRowsToShow: t('pageControls.noRows'), ...localeText }),
    [localeText, t],
  )
  return (
    <AgGridProvider modules={gridModules}>
      <Box
        ref={region}
        role="region"
        height={height}
        aria-label={ariaLabel}
        aria-busy={busy || undefined}
        opacity={busy ? 0.6 : undefined}
        transition="opacity 0.15s"
      >
        <AgGridReact<TData>
          maintainColumnOrder
          {...props}
          defaultColDef={mergedColDef}
          localeText={mergedLocaleText}
          theme={gridThemeFor(colorMode ?? 'light')}
        />
      </Box>
    </AgGridProvider>
  )
}
