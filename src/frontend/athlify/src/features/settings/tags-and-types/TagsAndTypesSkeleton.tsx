import { Skeleton, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { TagsAndTypesGrid } from './TagsAndTypesGrid'

/** Heights of the three lists as a new account has them. */
const PANEL_HEIGHTS = ['316px', '448px', '404px']

export function TagsAndTypesSkeleton() {
  const { t } = useTranslation()
  return (
    <Stack gap="6" role="status" aria-busy="true" aria-label={t('page.loading')}>
      <TagsAndTypesGrid>
        {PANEL_HEIGHTS.map((height) => (
          <Skeleton key={height} h={height} alignSelf="start" borderRadius="l3" />
        ))}
      </TagsAndTypesGrid>
      <Skeleton h="10" w="13rem" borderRadius="l2" />
    </Stack>
  )
}
