import { Heading, SimpleGrid, Skeleton, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

export function GarageSkeleton() {
  const { t } = useTranslation()

  return (
    <Stack gap="8" role="status" aria-busy="true" aria-label={t('page.loading')}>
      {['maintenance', 'bicycles', 'gadgets'].map((section) => (
        <Stack key={section} gap="4">
          <Heading as="h2" size="xl" srOnly>
            {t(`garage.${section}.title`)}
          </Heading>
          <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} h="40" borderRadius="l3" />
            ))}
          </SimpleGrid>
        </Stack>
      ))}
    </Stack>
  )
}
