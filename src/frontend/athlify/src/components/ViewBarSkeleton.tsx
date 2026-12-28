import { Flex, Skeleton, Stack, type SkeletonProps } from '@chakra-ui/react'
import { PageActionsTarget } from '../layouts/PageActionsTarget'
import { useDockedLayout } from '../layouts/useDockedLayout'

const Control = (props: SkeletonProps) => <Skeleton h="9" borderRadius="l2" {...props} />

/** Placeholder for the saved views line and the filter line, wrapping where the real bar wraps. */
export function ViewBarSkeleton() {
  const phone = useDockedLayout()
  return (
    <Stack gap={phone ? '1' : '2'}>
      <Flex align="center" justify="space-between" gap="2">
        <Control h={phone ? '11' : '10'} w="32" />
        <PageActionsTarget slot="view" />
      </Flex>
      {phone ? (
        <Flex gap="2">
          <Control h="11" flex="1" />
          <Control h="11" w="11" />
          <Control h="11" w="11" />
          <Control h="11" w="11" />
        </Flex>
      ) : (
        <Flex gap="2" wrap="wrap" align="center">
          <Control h="10" w="15rem" />
          <Control h="10" w="15rem" />
          <Control w={{ base: '11rem', lg: '15rem' }} />
          <Control w="23" />
          <Flex gap="2" ms="auto">
            <Control w="9" />
            <Control w="9" />
            <Control w="28" />
            <Control w={{ base: '11.5', xl: '34' }} />
          </Flex>
        </Flex>
      )}
    </Stack>
  )
}
