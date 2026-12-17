import { cloneElement, useState, type ReactElement } from 'react'
import { Tooltip } from '../ui/tooltip'
import { useLongPress } from './useLongPress'

/** A panel like the chart tooltip, not Chakra's inverted default: hairline border, body text. */
const tableTooltipStyle = {
  maxW: '20rem',
  px: '3',
  py: '2',
  bg: 'bg.panel',
  color: 'fg',
  borderWidth: '1px',
  borderColor: 'border',
  borderRadius: 'l2',
  fontSize: 'sm',
  fontWeight: 'normal',
  lineHeight: '1.4',
  whiteSpace: 'normal',
  textAlign: 'start',
  textTransform: 'none',
  _dark: { shadow: 'none' },
} as const

type TableTooltipProps = {
  content: string
  children: ReactElement<Record<string, unknown>>
  /** Renders the child alone, for tooltips that only apply under a condition. */
  disabled?: boolean
}

/** The one tooltip of all data tables: opens on hover and keyboard focus, and on a long press on touch. */
export function TableTooltip({ content, children, disabled }: TableTooltipProps) {
  const [open, setOpen] = useState(false)
  const longPress = useLongPress(() => setOpen(true))

  return (
    <Tooltip
      content={content}
      disabled={disabled}
      open={open}
      onOpenChange={({ open: next }) => setOpen(next)}
      openDelay={300}
      closeDelay={0}
      positioning={{ placement: 'top' }}
      contentProps={tableTooltipStyle}
    >
      {cloneElement(children, longPress)}
    </Tooltip>
  )
}
