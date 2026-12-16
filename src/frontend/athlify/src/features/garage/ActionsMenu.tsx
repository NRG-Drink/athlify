import { IconButton, Menu, Portal } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuArchive, LuEllipsis, LuPencil, LuTrash2 } from 'react-icons/lu'

interface ActionsMenuProps {
  name: string
  disabled?: boolean
  onEdit: () => void
  onTakeOutOfService?: () => void
  onDelete: () => void
}

export function ActionsMenu({
  name,
  disabled,
  onEdit,
  onTakeOutOfService,
  onDelete,
}: ActionsMenuProps) {
  const { t } = useTranslation()

  return (
    <Menu.Root positioning={{ placement: 'bottom-end' }} lazyMount unmountOnExit>
      <Menu.Trigger asChild>
        <IconButton
          variant="outline"
          flexShrink="0"
          disabled={disabled}
          aria-label={t('garage.actions.menuNamed', { name })}
        >
          <LuEllipsis aria-hidden />
        </IconButton>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content colorPalette="brand">
            <Menu.Item value="edit" onClick={onEdit}>
              <LuPencil aria-hidden />
              {t('garage.actions.edit')}
            </Menu.Item>
            {onTakeOutOfService && (
              <Menu.Item value="retire" onClick={onTakeOutOfService}>
                <LuArchive aria-hidden />
                {t('garage.actions.takeOutOfService')}
              </Menu.Item>
            )}
            <Menu.Item value="delete" color="fg.error" onClick={onDelete}>
              <LuTrash2 aria-hidden />
              {t('garage.actions.delete')}
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  )
}
