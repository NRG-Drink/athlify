import { Box, Button, IconButton, Popover, SimpleGrid } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck } from 'react-icons/lu'
import { TAG_COLORS, tagColorPalette, type TagColor } from '../../../lib/tagColors'

interface TagColorPickerProps {
  tag: { id: string; name: string; color?: TagColor | null }
  disabled: boolean
  /** Whether "no chosen colour" is offered; only tags have it. */
  allowAutomatic?: boolean
  onChange: (color: TagColor | null) => void
}

function Swatch({ palette }: { palette: string }) {
  return <Box w="4" h="4" borderRadius="full" colorPalette={palette} bg="colorPalette.solid" />
}

/** Picks one of the predefined colours of a tag or an Event type. */
export function TagColorPicker({
  tag,
  disabled,
  allowAutomatic = true,
  onChange,
}: TagColorPickerProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  const pick = (color: TagColor | null) => {
    setOpen(false)
    onChange(color)
  }

  return (
    <Popover.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
      <Popover.Trigger asChild>
        <IconButton
          size="xs"
          variant="ghost"
          aria-label={t('tagsAndTypes.color.choose', { name: tag.name })}
          disabled={disabled}
        >
          <Swatch palette={tagColorPalette(tag.id, tag.color)} />
        </IconButton>
      </Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content width="auto">
          <Popover.Body p="3">
            <SimpleGrid columns={5} gap="1">
              {TAG_COLORS.map((color) => (
                <IconButton
                  key={color}
                  size="xs"
                  variant={tag.color === color ? 'outline' : 'ghost'}
                  aria-label={t(`tagsAndTypes.color.names.${color}`)}
                  aria-pressed={tag.color === color}
                  title={t(`tagsAndTypes.color.names.${color}`)}
                  onClick={() => pick(color)}
                >
                  {tag.color === color ? <LuCheck /> : <Swatch palette={color.toLowerCase()} />}
                </IconButton>
              ))}
            </SimpleGrid>
            {allowAutomatic && (
              <Button
                mt="2"
                size="xs"
                variant="outline"
                width="full"
                aria-pressed={!tag.color}
                onClick={() => pick(null)}
              >
                {t('tagsAndTypes.color.automatic')}
              </Button>
            )}
          </Popover.Body>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  )
}
