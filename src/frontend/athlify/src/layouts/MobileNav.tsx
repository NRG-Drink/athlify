import { Box, CloseButton, Drawer, IconButton, Portal } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuMenu } from 'react-icons/lu'
import { BrandMark } from '../components/BrandMark'
import { DueCountBadge } from './DueCountBadge'
import { NavLinks } from './PrimaryNav'

interface MobileNavProps {
  /** Due maintenance cycles shown on the menu button and the Garage entry; null while unknown. */
  dueCount: number | null
}

export function MobileNav({ dueCount }: MobileNavProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  return (
    <Box hideFrom="md">
      <Drawer.Root open={open} onOpenChange={(details) => setOpen(details.open)} placement="start">
        <Drawer.Trigger asChild>
          <IconButton
            variant="ghost"
            size="sm"
            position="relative"
            aria-label={
              dueCount ? t('layout.openMenuWithDue', { count: dueCount }) : t('layout.openMenu')
            }
          >
            <LuMenu />
            {!!dueCount && (
              <DueCountBadge
                count={dueCount}
                variant="counter"
                position="absolute"
                top="-1.5"
                insetEnd="-1"
              />
            )}
          </IconButton>
        </Drawer.Trigger>
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content
              bg="bg.panel"
              borderEndWidth="1px"
              borderEndRadius="l3"
              _dark={{ shadow: 'none' }}
            >
              <Drawer.Header>
                <Drawer.Title display="flex" alignItems="center" gap="2">
                  <BrandMark boxSize="6" />
                  Athlify
                </Drawer.Title>
              </Drawer.Header>
              <Drawer.Body>
                <Box as="nav" aria-label={t('nav.primaryLabel')}>
                  <NavLinks
                    dueCount={dueCount}
                    direction="column"
                    onNavigate={() => setOpen(false)}
                  />
                </Box>
              </Drawer.Body>
              <Drawer.CloseTrigger asChild>
                <CloseButton size="sm" aria-label={t('layout.closeMenu')} />
              </Drawer.CloseTrigger>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </Box>
  )
}
