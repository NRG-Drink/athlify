import { chakra } from '@chakra-ui/react'
import type { ICellRendererParams } from 'ag-grid-community'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { TableTooltip } from './TableTooltip'

type TruncatedTextProps = {
  text: string
  children?: ReactNode
}

/** Clips its text with an ellipsis and shows the full text in a tooltip once the text really is clipped. */
export function TruncatedText({ text, children = text }: TruncatedTextProps) {
  const [truncated, setTruncated] = useState(false)
  const element = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const target = element.current
    if (!target) return
    const measure = () => setTruncated(target.scrollWidth > target.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(target)
    return () => observer.disconnect()
  }, [text])

  return (
    <TableTooltip content={text} disabled={!truncated}>
      <chakra.span
        ref={element}
        display="block"
        overflow="hidden"
        textOverflow="ellipsis"
        whiteSpace="nowrap"
        tabIndex={truncated ? 0 : undefined}
        borderRadius="l1"
        focusVisibleRing="outside"
      >
        {children}
      </chakra.span>
    </TableTooltip>
  )
}

/** Cell renderer for text columns; it shows the formatted value. */
export function TruncatedCell({ valueFormatted, value }: ICellRendererParams) {
  const text = String(valueFormatted ?? value ?? '')
  return <TruncatedText text={text} />
}
