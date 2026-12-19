import { Box } from '@chakra-ui/react'
import {
  AllCommunityModule,
  InfiniteRowModelModule,
  ModuleRegistry,
  type ColDef,
} from 'ag-grid-community'
import { AgGridProvider, AgGridReact, type AgGridReactProps } from 'ag-grid-react'
import { useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useColorMode } from '../ui/color-mode'
import { gridKeyboardColDef } from './gridKeyboard'
import { gridThemeFor } from './gridTheme'
import { useRestoreControlFocus } from './useRestoreControlFocus'

const gridModules = [AllCommunityModule, InfiniteRowModelModule]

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
