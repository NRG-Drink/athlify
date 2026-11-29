import { Skeleton, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

const PLACEHOLDER_CARDS = 3

export function BicycleListSkeleton() {
  const { t } = useTranslation()
  return (
    <Stack gap="4" maxW="3xl" role="status" aria-busy="true" aria-label={t('page.loading')}>
      {Array.from({ length: PLACEHOLDER_CARDS }, (_, index) => (
        <Skeleton key={index} h="32" borderRadius="l3" />
      ))}
    </Stack>
  )
}
