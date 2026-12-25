import { Checkbox, HStack, Stack, Text, useBreakpointValue } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import {
  columnPin,
  pinLeavesRoomToScroll,
  visibleColumnIds,
  type ColumnPin,
  type GridColumnState,
} from '../ag-grid/useGridColumnPreferences'
import type { ChecklistOption } from '../Checklist'
import { toaster } from '../ui/toaster'
import { ColumnPinMenu } from './ColumnPinMenu'

interface ColumnChoicesProps {
  columns: readonly ChecklistOption[]
  columnState: readonly GridColumnState[]
  /** The columns cannot be changed yet, for example while the grid loads. */
  disabled?: boolean
  onVisibleChange: (columnId: string, visible: boolean) => void
  onPinChange: (columnId: string, pin: ColumnPin) => void
}

export function ColumnChoices({
  columns,
  columnState,
  disabled = false,
  onVisibleChange,
  onPinChange,
}: ColumnChoicesProps) {
  const { t } = useTranslation()
  const label = t('viewBar.columns')
  const pinnable = useBreakpointValue({ base: false, md: true }, { ssr: false }) ?? true
  const visibleColumns = visibleColumnIds(columnState)

  const changePin = (columnId: string, pin: ColumnPin) => {
    const gridWidth = document.querySelector('.ag-root-wrapper')?.clientWidth ?? 0
    if (pin && !pinLeavesRoomToScroll(columnState, columnId, gridWidth)) {
      toaster.create({ type: 'warning', title: t('viewBar.pin.noRoom') })
      return
    }
    onPinChange(columnId, pin)
  }

  return (
    <Stack gap="1">
      <Text textStyle="kicker" color="fg.muted" aria-hidden>
        {label}
      </Text>
      <Stack role="group" aria-label={label} gap="0" maxH="min(16rem, 40dvh)" overflowY="auto">
        {columns.map((column) => {
          const state = columnState.find(({ colId }) => colId === column.id)
          return (
            <HStack key={column.id} gap="2" flexShrink="0" minH="9" px="1">
              <Checkbox.Root
                size="sm"
                flex="1"
                alignItems="center"
                disabled={disabled}
                checked={visibleColumns.includes(column.id)}
                onCheckedChange={({ checked }) => onVisibleChange(column.id, checked === true)}
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control />
                <Checkbox.Label>{column.label}</Checkbox.Label>
              </Checkbox.Root>
              {pinnable && (
                <ColumnPinMenu
                  column={column.label}
                  pin={state ? columnPin(state) : null}
                  disabled={disabled}
                  onChange={(pin) => changePin(column.id, pin)}
                />
              )}
            </HStack>
          )
        })}
      </Stack>
    </Stack>
  )
}
