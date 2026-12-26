import { Box, Button, IconButton, Popover, Portal, SimpleGrid } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck } from 'react-icons/lu'
import { TAG_COLORS, tagColorPalette, type TagColor } from '../lib/tagColors'

interface ColorPickerProps {
  item: { id: string; name: string; color?: TagColor | null }
  disabled: boolean
  /** Whether "no chosen colour" is offered; Event types always have one. */
  allowAutomatic?: boolean
  onChange: (color: TagColor | null) => void
}

function Swatch({ palette }: { palette: string }) {
  return <Box w="4" h="4" borderRadius="full" colorPalette={palette} bg="colorPalette.solid" />
}

/** Picks one of the predefined colours of a tag, an Event type or a saved view. */
export function ColorPicker({ item, disabled, allowAutomatic = true, onChange }: ColorPickerProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  const pick = (color: TagColor | null) => {
    setOpen(false)
    onChange(color)
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      lazyMount
      unmountOnExit
    >
      <Popover.Trigger asChild>
        <IconButton
          size="xs"
          variant="ghost"
          aria-label={t('colorPicker.choose', { name: item.name })}
          disabled={disabled}
        >
          <Swatch palette={tagColorPalette(item.id, item.color)} />
        </IconButton>
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <Popover.Content width="auto" colorPalette="brand">
            <Popover.Body p="3">
              <SimpleGrid columns={5} gap="1">
                {TAG_COLORS.map((color) => (
                  <IconButton
                    key={color}
                    size="xs"
                    variant={item.color === color ? 'outline' : 'ghost'}
                    aria-label={t(`colorPicker.names.${color}`)}
                    aria-pressed={item.color === color}
                    title={t(`colorPicker.names.${color}`)}
                    onClick={() => pick(color)}
                  >
                    {item.color === color ? <LuCheck /> : <Swatch palette={color.toLowerCase()} />}
                  </IconButton>
                ))}
              </SimpleGrid>
              {allowAutomatic && (
                <Button
                  mt="2"
                  size="xs"
                  variant="outline"
                  width="full"
                  aria-pressed={!item.color}
                  onClick={() => pick(null)}
                >
                  {t('colorPicker.automatic')}
                </Button>
              )}
            </Popover.Body>
          </Popover.Content>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  )
}
