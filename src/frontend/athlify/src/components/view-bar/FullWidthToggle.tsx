import { IconButton } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuFoldHorizontal, LuUnfoldHorizontal } from 'react-icons/lu'
import { usePageFullWidth } from '../../layouts/usePageFullWidth'

export function FullWidthToggle({ page }: { page: string }) {
  const { t } = useTranslation()
  const [fullWidth, setFullWidth] = usePageFullWidth(page)
  const label = t('layout.fullWidth')

  return (
    <IconButton
      size="sm"
      variant="ghost"
      bg={fullWidth ? 'colorPalette.subtle' : 'bg.muted'}
      color={fullWidth ? 'colorPalette.fg' : 'fg'}
      hideBelow="xl"
      aria-label={label}
      aria-pressed={fullWidth}
      title={label}
      onClick={() => setFullWidth(!fullWidth)}
    >
      {fullWidth ? <LuFoldHorizontal aria-hidden /> : <LuUnfoldHorizontal aria-hidden />}
    </IconButton>
  )
}
