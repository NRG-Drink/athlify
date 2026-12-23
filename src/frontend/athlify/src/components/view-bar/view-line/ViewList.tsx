import { Button, Checkbox, Flex, Stack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCopy, LuPencil, LuTrash2 } from 'react-icons/lu'
import { TagDot } from '../../TagDot'
import type { SavedViewControls } from '../../saved-views/useSavedViews'
import { ViewNameField } from './ViewNameField'

interface ViewListProps {
  views: SavedViewControls<{ id: string; name: string }>
  /** Whether the keys 1 to 9 choose a view. */
  shortcuts: { enabled: boolean; setEnabled: (enabled: boolean) => void }
  /** Closes the popover around the list. */
  close: () => void
}

/** Every view of the page, "no view", and what can be done with the chosen one. */
export function ViewList({ views, shortcuts, close }: ViewListProps) {
  const { t } = useTranslation()
  const [renaming, setRenaming] = useState(false)
  const selected = views.items.find(({ id }) => id === views.selectedId)
  const andClose = (action: () => void) => () => {
    close()
    action()
  }

  const choose = (id: string) =>
    andClose(() => {
      if (id !== views.selectedId || id === '') views.onApply(id)
    })

  const row = (id: string, name: string) => (
    <Button
      size="sm"
      variant={id === views.selectedId ? 'subtle' : 'ghost'}
      aria-pressed={id === views.selectedId}
      justifyContent="flex-start"
      flex="1"
      minW="0"
      h="auto"
      minH="10"
      onClick={choose(id)}
    >
      {id !== '' && <TagDot id={id} />}
      <Text as="span" truncate title={name}>
        {name}
      </Text>
    </Button>
  )

  return (
    <Stack gap="3">
      <Stack role="group" aria-label={t('savedViews.all')} gap="1" maxH="16rem" overflowY="auto">
        <Flex flexShrink="0">{row('', t('savedViews.choose'))}</Flex>
        {views.items.map(({ id, name }) => (
          <Flex key={id} flexShrink="0" align="center" gap="1">
            {renaming && id === views.selectedId ? (
              <ViewNameField
                views={views.items}
                exceptId={id}
                initialName={name}
                busy={views.isSaving}
                onSubmit={views.onRename}
                onClose={() => setRenaming(false)}
              />
            ) : (
              row(id, name)
            )}
          </Flex>
        ))}
      </Stack>
      <Flex wrap="wrap" gap="2" borderTopWidth="1px" pt="3">
        <Button
          size="sm"
          variant="outline"
          onClick={() => setRenaming(true)}
          disabled={!selected || views.isSaving}
        >
          <LuPencil aria-hidden />
          {t('savedViews.rename')}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={andClose(() => void views.onCopy())}
          disabled={!selected || views.isSaving}
        >
          <LuCopy aria-hidden />
          {t('savedViews.copy')}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={andClose(() => void views.onDelete())}
          disabled={!selected || views.isSaving}
        >
          <LuTrash2 aria-hidden />
          {t('savedViews.delete')}
        </Button>
      </Flex>
      <Checkbox.Root
        size="sm"
        colorPalette="brand"
        checked={shortcuts.enabled}
        onCheckedChange={({ checked }) => shortcuts.setEnabled(checked === true)}
        minH="10"
        alignItems="center"
      >
        <Checkbox.HiddenInput />
        <Checkbox.Control borderColor="fg.muted">
          <Checkbox.Indicator />
        </Checkbox.Control>
        <Checkbox.Label>{t('savedViews.numberKeys')}</Checkbox.Label>
      </Checkbox.Root>
    </Stack>
  )
}
