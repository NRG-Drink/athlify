import { SimpleGrid, Skeleton, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { GarageSection } from './GarageSection'

const sections = [
  { key: 'bicycles', columns: 3, height: '64' },
  { key: 'gadgets', columns: 3, height: '16' },
  { key: 'maintenance', columns: 1, height: '24' },
] as const

export function GarageSkeleton() {
  const { t } = useTranslation()

  return (
    <Stack
      gap={{ base: '6', md: '3' }}
      role="status"
      aria-busy="true"
      aria-label={t('page.loading')}
    >
      {sections.map(({ key, columns, height }) => (
        <GarageSection key={key} id={`garage-${key}-loading`} title={t(`garage.${key}.title`)}>
          <SimpleGrid columns={{ base: 1, md: columns }} gap="3">
            {Array.from({ length: columns }, (_, item) => (
              <Skeleton key={item} h={height} borderRadius="l3" />
            ))}
          </SimpleGrid>
        </GarageSection>
      ))}
    </Stack>
  )
}
