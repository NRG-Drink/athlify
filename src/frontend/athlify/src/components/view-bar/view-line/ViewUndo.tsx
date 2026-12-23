import { Button, Flex, IconButton, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuUndo2, LuX } from 'react-icons/lu'
import type { SavedViewControls } from '../../saved-views/useSavedViews'

interface ViewUndoProps {
  views: SavedViewControls<{ id: string; name: string }>
}

/** Says what the last action replaced and takes it back; it stays until the next action. */
export function ViewUndo({ views }: ViewUndoProps) {
  const { t } = useTranslation()
  const { undo } = views
  if (!undo) return null

  const key = undo.kind === 'switch' && undo.name === '' ? 'switchUnnamed' : undo.kind

  return (
    <Flex align="center" wrap="wrap" gap="2">
      <Text role="status" fontSize="sm" color="fg.muted">
        {t(`savedViews.undo.${key}`, { name: undo.name })}
      </Text>
      <Button
        size="xs"
        variant="outline"
        onClick={() => void views.onUndo()}
        disabled={views.isSaving}
      >
        <LuUndo2 aria-hidden />
        {t('savedViews.undoAction')}
      </Button>
      <IconButton
        size="xs"
        variant="ghost"
        aria-label={t('savedViews.dismissUndo')}
        onClick={views.onDismissUndo}
      >
        <LuX aria-hidden />
      </IconButton>
    </Flex>
  )
}
