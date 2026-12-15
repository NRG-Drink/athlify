import { Alert, Button } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

interface PhotoRetryAlertProps {
  /** The failed change removed the photo instead of uploading one. */
  removal: boolean
  busy: boolean
  onRetry: () => void
}

export function PhotoRetryAlert({ removal, busy, onRetry }: PhotoRetryAlertProps) {
  const { t } = useTranslation()

  return (
    <Alert.Root status="error">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Description>
          {t(removal ? 'garage.photo.removeFailed' : 'garage.photo.uploadFailed')}
        </Alert.Description>
      </Alert.Content>
      <Button size="sm" variant="outline" loading={busy} onClick={onRetry}>
        {t('garage.photo.retry')}
      </Button>
    </Alert.Root>
  )
}
