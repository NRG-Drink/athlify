import { Box, Flex } from '@chakra-ui/react'
import { BrandMark } from './BrandMark'

export function Wordmark({ compactBelowMd = false }: { compactBelowMd?: boolean }) {
  return (
    <Flex
      as="span"
      align="center"
      gap="2"
      fontWeight="bold"
      fontSize="1.125rem"
      letterSpacing="-0.02em"
    >
      <BrandMark boxSize="7" />
      <Box as="span" srOnly={compactBelowMd ? { base: true, md: false } : undefined}>
        Athlify
      </Box>
    </Flex>
  )
}
