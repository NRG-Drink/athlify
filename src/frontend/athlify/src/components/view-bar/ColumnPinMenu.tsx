import { Button, Menu, Portal } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuPin, LuPinOff } from 'react-icons/lu'
import type { ColumnPin } from '../ag-grid/useGridColumnPreferences'

const choices = ['none', 'left', 'right'] as const

interface ColumnPinMenuProps {
  column: string
  pin: ColumnPin
  disabled?: boolean
  onChange: (pin: ColumnPin) => void
}

export function ColumnPinMenu({ column, pin, disabled, onChange }: ColumnPinMenuProps) {
  const { t } = useTranslation()
  const current = pin ?? 'none'
  const description = t(`viewBar.pin.state.${current}`, { column })

  return (
    <Menu.Root positioning={{ placement: 'bottom-end' }}>
      <Menu.Trigger asChild>
        <Button
          size="2xs"
          variant="ghost"
          flexShrink="0"
          color={pin ? 'brand.fg' : 'fg.muted'}
          disabled={disabled}
          aria-label={description}
          title={description}
        >
          {pin ? <LuPin aria-hidden /> : <LuPinOff aria-hidden />}
          {pin && t(`viewBar.pin.short.${pin}`)}
        </Button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content colorPalette="brand">
            <Menu.RadioItemGroup
              value={current}
              onValueChange={({ value }) =>
                onChange(value === 'left' || value === 'right' ? value : null)
              }
            >
              {choices.map((choice) => (
                <Menu.RadioItem key={choice} value={choice}>
                  <Menu.ItemText>{t(`viewBar.pin.choice.${choice}`)}</Menu.ItemText>
                  <Menu.ItemIndicator />
                </Menu.RadioItem>
              ))}
            </Menu.RadioItemGroup>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  )
}
