import { useBreakpointValue } from '@chakra-ui/react'

export function useDockedLayout() {
  return useBreakpointValue({ base: true, sm: false }, { ssr: false }) ?? true
}
