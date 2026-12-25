import { Badge, Box, Button, Stack } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuFilter, LuRotateCcw } from 'react-icons/lu'
import { useDockedLayout } from '../../layouts/useDockedLayout'
import { FilterPopover } from '../FilterPopover'

interface FilterMenuProps {
  /** How many of the menu's filters are set. */
  count: number
  canReset: boolean
  onReset: () => void
  /** Shows the icon and the count only, where the row is narrow. */
  compact?: boolean
  children: ReactNode
}

export function FilterMenu({
  count,
  canReset,
  onReset,
  compact = false,
  children,
}: FilterMenuProps) {
  const { t } = useTranslation()
  const phone = useDockedLayout()
  const label = t('viewBar.filter')

  return (
    <FilterPopover
      title={label}
      trigger={
        <Button
          size="sm"
          h={phone ? '11' : undefined}
          minW={phone ? '11' : undefined}
          px="3"
          variant={count > 0 ? 'subtle' : 'outline'}
          aria-label={count > 0 ? `${label} ${count}` : label}
        >
          <LuFilter aria-hidden />
          {!compact && label}
          {count > 0 && (
            <Badge variant="solid" rounded="full" minW="5" justifyContent="center">
              {count}
            </Badge>
          )}
        </Button>
      }
      content={() => (
        <Box maxH="min(28rem, 55dvh)" overflowY="auto" mx="-1" px="1">
          <Stack gap="4">{children}</Stack>
        </Box>
      )}
      footer={
        <Button size="sm" variant="ghost" disabled={!canReset} onClick={onReset}>
          <LuRotateCcw aria-hidden />
          {t('pageControls.resetFilters')}
        </Button>
      }
    />
  )
}
