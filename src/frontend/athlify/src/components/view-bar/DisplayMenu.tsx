import { Box, Button, Stack } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSlidersHorizontal } from 'react-icons/lu'
import { useDockedLayout } from '../../layouts/useDockedLayout'
import { FilterPopover } from '../FilterPopover'

interface DisplayMenuProps {
  /** Shows the icon only, where the row is narrow. */
  compact?: boolean
  children: ReactNode
}

/** All display settings behind one button. */
export function DisplayMenu({ compact = false, children }: DisplayMenuProps) {
  const { t } = useTranslation()
  const phone = useDockedLayout()
  const label = t('viewBar.display')

  return (
    <FilterPopover
      title={label}
      trigger={
        <Button
          size="sm"
          h={phone ? '11' : undefined}
          minW={phone ? '11' : undefined}
          px="3"
          variant="ghost"
          bg="bg.muted"
          color="fg"
          aria-label={label}
        >
          <LuSlidersHorizontal aria-hidden />
          {!compact && label}
        </Button>
      }
      content={() => (
        <Box maxH="min(28rem, 55dvh)" overflowY="auto">
          <Stack gap="4">{children}</Stack>
        </Box>
      )}
    />
  )
}
