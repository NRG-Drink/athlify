import { useBreakpointValue } from '@chakra-ui/react'

/** Whether the screen is a phone, where the view bar is a dock and page actions move to the header. */
export function useDockedLayout() {
  return useBreakpointValue({ base: true, sm: false }, { ssr: false }) ?? true
}
