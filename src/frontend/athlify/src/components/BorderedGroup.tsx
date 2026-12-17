import { chakra } from '@chakra-ui/react'
import type { ReactNode } from 'react'

/** A thin bordered group with a small description label, rendered as a fieldset with a legend. */
export function BorderedGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <chakra.fieldset
      borderWidth="1px"
      borderColor="border"
      borderRadius="l2"
      px="2"
      pb="2"
      pt="0"
      minW="0"
      m="0"
    >
      <chakra.legend px="1" textStyle="kicker" color="fg.muted">
        {label}
      </chakra.legend>
      {children}
    </chakra.fieldset>
  )
}
