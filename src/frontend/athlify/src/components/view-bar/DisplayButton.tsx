import { Button } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { FilterPopover } from '../FilterPopover'

interface DisplayButtonProps {
  label: string
  /** Shown instead of the label where the chosen entry says enough. */
  text?: string
  icon: ReactNode
  content: ReactNode
}

/** A display setting on the filter line: grey, so that it does not read as a filter. */
export function DisplayButton({ label, text = label, icon, content }: DisplayButtonProps) {
  const name = text === label ? label : `${label}: ${text}`

  return (
    <FilterPopover
      title={label}
      trigger={
        <Button size="sm" variant="ghost" bg="bg.muted" color="fg" aria-label={name} title={name}>
          {icon}
          {text}
        </Button>
      }
      content={() => content}
    />
  )
}
