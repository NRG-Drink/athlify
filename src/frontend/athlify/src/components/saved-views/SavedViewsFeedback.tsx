import { Button, Flex, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import type { SavedViewTexts } from './savedViewTexts'
import type { SavedViewControls, SavedViewsChangeError } from './useSavedViews'

interface SavedViewsFeedbackProps {
  views: Pick<SavedViewControls<{ id: string; name: string }>, 'status' | 'changeError' | 'onRetry'>
  texts: Pick<SavedViewTexts, 'loadFailed' | 'saveFailed' | 'deleteFailed' | 'limitReached'>
}

const changeErrorText = {
  save: 'saveFailed',
  delete: 'deleteFailed',
  limit: 'limitReached',
} as const satisfies Record<
  NonNullable<SavedViewsChangeError>,
  keyof SavedViewsFeedbackProps['texts']
>

/** Shows why the saved views could not be loaded, with a retry, or why the last change failed. */
export function SavedViewsFeedback({ views, texts }: SavedViewsFeedbackProps) {
  const { t } = useTranslation()

  if (views.status === 'error') {
    return (
      <Flex align="center" gap="2" wrap="wrap">
        <Text role="alert" color="fg.error">
          {texts.loadFailed}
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
        {texts[changeErrorText[views.changeError]]}
      </Text>
    )
  }

  return null
}
