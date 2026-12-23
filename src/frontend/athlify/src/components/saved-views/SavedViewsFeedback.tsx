import { Box, Button, Flex, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import {
  maxSavedViewsPerScope,
  type SavedViewControls,
  type SavedViewsChangeError,
} from './useSavedViews'

interface SavedViewsFeedbackProps {
  views: Pick<
    SavedViewControls<{ id: string; name: string }>,
    'status' | 'changeError' | 'notice' | 'onRetry'
  >
}

const changeErrorText = {
  save: 'saveFailed',
  update: 'updateFailed',
  nameTaken: 'nameTaken',
  delete: 'deleteFailed',
  reorder: 'reorderFailed',
  limit: 'limitReached',
} as const satisfies Record<NonNullable<SavedViewsChangeError>, string>

/** Shows why the saved views could not be loaded, with a retry, or why the last change failed. */
export function SavedViewsFeedback({ views }: SavedViewsFeedbackProps) {
  const { t } = useTranslation()

  if (views.status === 'error') {
    return (
      <Flex align="center" gap="2" wrap="wrap">
        <Text role="alert" color="fg.error">
          {t('savedViews.loadFailed')}
        </Text>
        <Button size="xs" variant="outline" onClick={views.onRetry}>
          {t('page.retry')}
        </Button>
      </Flex>
    )
  }

  if (views.changeError) {
    return (
      <Text role="alert" color="fg.error">
        {t(`savedViews.${changeErrorText[views.changeError]}`, { max: maxSavedViewsPerScope })}
      </Text>
    )
  }

  return (
    <Box role="status" srOnly>
      {views.notice ? t(`savedViews.${views.notice}`) : ''}
    </Box>
  )
}
