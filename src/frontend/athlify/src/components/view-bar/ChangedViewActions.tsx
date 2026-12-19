import { Button, IconButton } from '@chakra-ui/react'
import { LuRotateCcw, LuSave } from 'react-icons/lu'
import { ActionLabel } from '../ActionLabel'
import type { SavedViewTexts } from '../saved-views/savedViewTexts'
import type { SavedViewControls } from '../saved-views/useSavedViews'

interface ChangedViewActionsProps {
  views: SavedViewControls<{ id: string; name: string }>
  texts: SavedViewTexts
  onSave: () => void
  /** Beside the chips: icons only below `xl`, and "reset" always, so the row stays one line. */
  compact: boolean
}

/** Save and reset, shown beside the chips while the page differs from the chosen view. */
export function ChangedViewActions({ views, texts, onSave, compact }: ChangedViewActionsProps) {
  const reset = () => views.onApply(views.selectedId)

  return (
    <>
      <Button
        size="sm"
        aria-label={texts.save}
        title={texts.save}
        onClick={onSave}
        disabled={!views.canSave || views.isSaving}
      >
        <LuSave aria-hidden />
        <ActionLabel collapsible={compact}>{texts.save}</ActionLabel>
      </Button>
      {compact ? (
        <IconButton
          size="sm"
          variant="ghost"
          aria-label={texts.reset}
          title={texts.reset}
          onClick={reset}
          disabled={views.isSaving}
        >
          <LuRotateCcw aria-hidden />
        </IconButton>
      ) : (
        <Button size="sm" variant="ghost" onClick={reset} disabled={views.isSaving}>
          <LuRotateCcw aria-hidden />
          {texts.reset}
        </Button>
      )}
    </>
  )
}
