import { Skeleton, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { USERS_TABLE_HEIGHT } from './usersTableHeight'

export function UsersSkeleton() {
  const { t } = useTranslation()
  return (
    <Stack gap="3" role="status" aria-busy="true" aria-label={t('page.loading')}>
      <Skeleton h={USERS_TABLE_HEIGHT} borderRadius="l2" />
      <Skeleton h="5" w="4rem" borderRadius="l1" />
    </Stack>
  )
}
