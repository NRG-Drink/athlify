import { Box, Flex, IconButton, Input, Text } from '@chakra-ui/react'
import { useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuX } from 'react-icons/lu'
import { isUsableSavedViewName, maxSavedViewNameLength } from '../../saved-views/useSavedViews'

interface ViewNameFieldProps {
  views: readonly { id: string; name: string }[]
  /** The view that is renamed; leave out for a new one. */
  exceptId?: string
  initialName?: string
  busy: boolean
  /** Stores the name; resolves to whether it did, and only then the field closes. */
  onSubmit: (name: string) => Promise<boolean>
  onClose: () => void
}

/** The name of a new or renamed view, typed where the view is shown. */
export function ViewNameField({
  views,
  exceptId,
  initialName = '',
  busy,
  onSubmit,
  onClose,
}: ViewNameFieldProps) {
  const { t } = useTranslation()
  const [name, setName] = useState(initialName)
  const trimmed = name.trim()
  const usable = isUsableSavedViewName(trimmed, views, exceptId)

  const submit = async () => {
    if (usable && !busy && (await onSubmit(trimmed))) onClose()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      void submit()
    }
    if (event.key === 'Escape') {
      // The field closes alone, not the popover around it.
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
  }

  return (
    <Box minW="0">
      <Flex align="center" gap="1">
        <Input
          size="sm"
          w="12rem"
          minW="0"
          bg="bg.panel"
          autoFocus
          aria-label={t('savedViews.name')}
          placeholder={t('savedViews.name')}
          maxLength={maxSavedViewNameLength}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <IconButton
          size="xs"
          variant="ghost"
          aria-label={t('savedViews.confirmName')}
          onClick={() => void submit()}
          disabled={!usable || busy}
        >
          <LuCheck aria-hidden />
        </IconButton>
        <IconButton size="xs" variant="ghost" aria-label={t('form.cancel')} onClick={onClose}>
          <LuX aria-hidden />
        </IconButton>
      </Flex>
      {trimmed !== '' && !usable && (
        <Text role="alert" fontSize="xs" color="fg.error">
          {t('savedViews.duplicateName')}
        </Text>
      )}
    </Box>
  )
}
