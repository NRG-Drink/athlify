import { Alert, Button } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import type { EquipmentKind } from './garageTypes'

interface PhotoRetryAlertProps {
  kind: EquipmentKind
  /** The failed change removed the photo instead of uploading one. */
  removal: boolean
  busy: boolean
  onRetry: () => void
}

export function PhotoRetryAlert({ kind, removal, busy, onRetry }: PhotoRetryAlertProps) {
  const { t } = useTranslation()

  return (
    <Alert.Root status="error">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Description>
          {t(`garage.photo.${removal ? 'removeFailed' : 'uploadFailed'}.${kind}`)}
        </Alert.Description>
      </Alert.Content>
      <Button size="sm" variant="outline" loading={busy} onClick={onRetry}>
        {t('garage.photo.retry')}
      </Button>
    </Alert.Root>
  )
}
