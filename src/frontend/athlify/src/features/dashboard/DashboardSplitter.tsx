import { Box } from '@chakra-ui/react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { clampTableWidth, DASHBOARD_TABLE_WIDTH } from './dashboardPreferences'

/** Step in percent for one arrow key press. */
const KEYBOARD_STEP = 5

interface DashboardSplitterProps {
  /** Share of the row, in percent, that the table on the left takes. */
  value: number
  onChange: (value: number) => void
}

function widthAt(handle: HTMLElement, clientX: number): number | undefined {
  const row = handle.parentElement?.getBoundingClientRect()
  if (!row || row.width <= 0) return undefined
  return clampTableWidth(((clientX - row.left) / row.width) * 100)
}

/** The divider between the table and the charts of a stacked row; drag it or use the arrow keys. */
export function DashboardSplitter({ value, onChange }: DashboardSplitterProps) {
  const { t } = useTranslation()

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const width = widthAt(event.currentTarget, event.clientX)
    if (width !== undefined && width !== value) onChange(width)
  }

  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = {
      ArrowLeft: value - KEYBOARD_STEP,
      ArrowRight: value + KEYBOARD_STEP,
      Home: DASHBOARD_TABLE_WIDTH.min,
      End: DASHBOARD_TABLE_WIDTH.max,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    onChange(clampTableWidth(next))
  }

  return (
    <Box
      role="separator"
      aria-orientation="vertical"
      aria-label={t('dashboard.tableWidth')}
      aria-valuenow={value}
      aria-valuemin={DASHBOARD_TABLE_WIDTH.min}
      aria-valuemax={DASHBOARD_TABLE_WIDTH.max}
      tabIndex={0}
      display={{ base: 'none', lg: 'block' }}
      w="3"
      cursor="col-resize"
      touchAction="none"
      position="relative"
      _before={{
        content: '""',
        position: 'absolute',
        insetBlock: '0',
        insetInlineStart: '50%',
        w: '2px',
        transform: 'translateX(-50%)',
        borderRadius: 'full',
        bg: 'border',
      }}
      _hover={{ _before: { bg: 'colorPalette.solid' } }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'colorPalette.solid' }}
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={move}
      onPointerUp={(event) => event.currentTarget.releasePointerCapture(event.pointerId)}
      onKeyDown={keyDown}
    />
  )
}
