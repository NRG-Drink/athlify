import { chakra } from '@chakra-ui/react'
import type { CustomInnerHeaderProps } from 'ag-grid-react'
import { TableTooltip } from './TableTooltip'

type TooltipHeaderParams = { hint: string }

/** The label of a column header; focusable, so its hint opens on keyboard focus as well as on hover. */
export function TooltipHeader({ displayName, hint }: CustomInnerHeaderProps & TooltipHeaderParams) {
  return (
    <TableTooltip content={hint}>
      <chakra.span
        tabIndex={0}
        borderRadius="l1"
        textDecoration="underline dotted"
        textUnderlineOffset="3px"
        focusVisibleRing="outside"
      >
        {displayName}
      </chakra.span>
    </TableTooltip>
  )
}
