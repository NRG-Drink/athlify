import { Box, Flex, Skeleton, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { useViewportFillHeight } from './ag-grid/useViewportFillHeight'
import { ViewBarSkeleton } from './ViewBarSkeleton'

/** Placeholder of a page that is a view bar, a result count and a table down to the window's end. */
export function GridPageSkeleton({ countRowHeight = '9' }: { countRowHeight?: string }) {
  const { t } = useTranslation()
  const { ref, height } = useViewportFillHeight(true)
  return (
    <Stack gap="4" role="status" aria-busy="true" aria-label={t('page.loading')}>
      <ViewBarSkeleton />
      <Stack gap="3">
        <Flex h={countRowHeight} align="center">
          <Skeleton h="4" w="6rem" borderRadius="l1" />
        </Flex>
        <Box ref={ref}>
          <Skeleton h={height ?? '24rem'} borderRadius="l2" />
        </Box>
      </Stack>
    </Stack>
  )
}
