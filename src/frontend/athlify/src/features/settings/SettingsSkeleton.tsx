import { Skeleton } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { SettingsGrid } from './SettingsGrid'

/** Heights of the loaded panels: profile, picture, password, Wahoo, tags and types. */
const PANEL_HEIGHTS = [
  '446px',
  { base: '224px', lg: '200px' },
  { base: '438px', lg: '418px' },
  { base: '352px', md: '332px', lg: '252px' },
  { base: '232px', md: '208px', lg: '184px' },
]

export function SettingsSkeleton() {
  const { t } = useTranslation()
  return (
    <SettingsGrid role="status" aria-busy="true" aria-label={t('page.loading')}>
      {PANEL_HEIGHTS.map((height, index) => (
        <Skeleton key={index} h={height} alignSelf="start" borderRadius="l3" />
      ))}
    </SettingsGrid>
  )
}
