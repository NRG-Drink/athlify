import { Button } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuMaximize2 } from 'react-icons/lu'
import { useTableFullScreen } from '../../layouts/useTableFullScreen'

/** Opens the full screen table view; inside that view it renders nothing. */
export function FullScreenButton({ withLabel = false }: { withLabel?: boolean }) {
  const { t } = useTranslation()
  const { fullScreen, enter } = useTableFullScreen()
  const label = t('layout.fullScreen.enter')

  if (fullScreen) return null

  return (
    <Button
      size="sm"
      h={withLabel ? '11' : undefined}
      px={withLabel ? '3' : '0'}
      variant="ghost"
      bg="bg.muted"
      color="fg"
      data-full-screen-toggle
      aria-label={label}
      title={label}
      onClick={enter}
    >
      <LuMaximize2 aria-hidden />
      {withLabel && label}
    </Button>
  )
}
