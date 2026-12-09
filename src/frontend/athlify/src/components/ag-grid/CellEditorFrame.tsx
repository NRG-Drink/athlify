import { Box } from '@chakra-ui/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { EDITOR_FRAME_ATTRIBUTE } from './gridKeyboard'

interface CellEditorFrameProps {
  children: ReactNode
  /** Width of the popup, sized to the longest value of the editor. */
  width: string
  /** Whether the text of the first field is selected when the editor opens. */
  selectText?: boolean
}

export function CellEditorFrame({ children, width, selectText = true }: CellEditorFrameProps) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const input = box.current?.querySelector('input')
    input?.focus()
    if (selectText) input?.select()
  }, [selectText])
  return (
    <Box ref={box} {...{ [EDITOR_FRAME_ATTRIBUTE]: '' }} p="2" bg="bg.panel" borderWidth="1px" rounded="l2" shadow="md" width={width}>
      {children}
    </Box>
  )
}
