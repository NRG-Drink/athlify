import { Collapsible } from '@chakra-ui/react'
import { LuChevronRight } from 'react-icons/lu'

export function FoldIndicator() {
  return (
    <Collapsible.Indicator
      transition="transform 0.15s"
      _open={{ transform: 'rotate(90deg)' }}
      _motionReduce={{ transition: 'none' }}
    >
      <LuChevronRight aria-hidden />
    </Collapsible.Indicator>
  )
}
