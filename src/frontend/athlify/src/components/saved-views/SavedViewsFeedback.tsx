import { Button, Flex, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import type { SavedViewsChangeError, SavedViewsStatus } from './useSavedViews'

/** The texts of a page's saved-view problems; views and presets word them differently. */
export interface SavedViewsFeedbackMessages {
  loadFailed: string
  saveFailed: string
  deleteFailed: string
  limitReached: string
}

interface SavedViewsFeedbackProps {
  status: SavedViewsStatus
  changeError: SavedViewsChangeError
  onRetry: () => void
  messages: SavedViewsFeedbackMessages
}

const changeErrorMessage = {
  save: 'saveFailed',
  delete: 'deleteFailed',
  limit: 'limitReached',
} as const satisfies Record<NonNullable<SavedViewsChangeError>, keyof SavedViewsFeedbackMessages>

/** Shows why the saved views could not be loaded, with a retry, or why the last change failed. */
export function SavedViewsFeedback({
  status,
  changeError,
  onRetry,
  messages,
}: SavedViewsFeedbackProps) {
  const { t } = useTranslation()

  if (status === 'error') {
    return (
      <Flex align="center" gap="2" wrap="wrap">
        <Text role="alert" color="fg.error">
          {messages.loadFailed}
        </Text>
        <Button size="xs" variant="outline" onClick={onRetry}>
          {t('page.retry')}
        </Button>
      </Flex>
    )
  }

  if (changeError) {
    return (
      <Text role="alert" color="fg.error">
        {messages[changeErrorMessage[changeError]]}
      </Text>
    )
  }

  return null
}
