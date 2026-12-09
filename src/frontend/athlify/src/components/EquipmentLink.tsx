import { chakra } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { garageEquipmentPath } from '../navigation/paths'

interface EquipmentLinkProps {
  equipmentId: string
  label: string
}

const opensElsewhere = (event: MouseEvent) =>
  event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey

/**
 * Links an equipment name to its item in the Garage. The click is handled natively on the anchor
 * and does not bubble, because AG Grid starts a single-click edit from the cell's own listener,
 * which a React handler (delegated at the root) cannot stop. The link stays out of the tab order
 * so that Enter and F2 on the cell keep opening the editor.
 */
export function EquipmentLink({ equipmentId, label }: EquipmentLinkProps) {
  const navigate = useNavigate()
  const anchor = useRef<HTMLAnchorElement>(null)
  const href = garageEquipmentPath(equipmentId)
  const [inGridCell, setInGridCell] = useState(false)

  useEffect(() => {
    setInGridCell(anchor.current?.closest('[role="gridcell"]') != null)
  }, [])

  useEffect(() => {
    const element = anchor.current
    if (!element) return
    const onClick = (event: MouseEvent) => {
      event.stopPropagation()
      if (opensElsewhere(event)) return
      event.preventDefault()
      void navigate(href)
    }
    element.addEventListener('click', onClick)
    return () => element.removeEventListener('click', onClick)
  }, [href, navigate])

  return (
    <chakra.a
      ref={anchor}
      href={href}
      tabIndex={inGridCell ? -1 : undefined}
      color="fg"
      textDecoration="underline"
      textDecorationColor="border.emphasized"
      _hover={{ textDecorationColor: 'currentColor' }}
    >
      {label}
    </chakra.a>
  )
}
