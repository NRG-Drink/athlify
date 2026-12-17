import { Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

/** Names Wahoo as the source of its data, as text until Wahoo's media kit with its logos is there. */
export function WahooAttribution() {
  const { t } = useTranslation()
  return (
    <Text textStyle="sm" color="fg.muted">
      {t('wahoo.attribution')}
    </Text>
  )
}
