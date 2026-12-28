import { Button, Flex, IconButton, Popover, Portal, Separator, Stack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuCircleHelp,
  LuCircleUser,
  LuDownload,
  LuExternalLink,
  LuLogOut,
  LuSettings,
  LuUsers,
} from 'react-icons/lu'
import { Link as RouterLink } from 'react-router-dom'
import { useInstallPrompt } from '../app/pwa/useInstallPrompt'
import { useAuth } from '../auth/context'
import { initialsOf } from '../components/photo/initialsOf'
import { UserAvatar } from '../components/photo/UserAvatar'
import DarkModeToggle from '../components/DarkModeToggle'
import { toaster } from '../components/ui/toaster'
import { helpSiteUrl } from '../lib/helpSite'
import { paths } from '../navigation/paths'
import { useCurrentProfile } from './useCurrentProfile'

export function UserMenu() {
  const { t } = useTranslation()
  const { userName, logout, hasRole } = useAuth()
  const [open, setOpen] = useState(false)
  const profile = useCurrentProfile()
  const { canInstall, install } = useInstallPrompt()

  const initials = profile ? initialsOf(`${profile.firstName} ${profile.lastName}`) : ''
  const menuLabel =
    profile && !profile.avatarId ? `${initials}, ${t('layout.userMenu')}` : t('layout.userMenu')

  const handleLogout = async () => {
    setOpen(false)
    try {
      await logout()
    } catch {
      toaster.create({ type: 'error', title: t('auth.logout.failed') })
    }
  }

  const handleInstall = async () => {
    setOpen(false)
    await install()
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      positioning={{ placement: 'bottom-end' }}
    >
      <Popover.Trigger asChild>
        <IconButton variant="ghost" size="sm" aria-label={menuLabel}>
          {profile ? (
            <UserAvatar
              size="xs"
              avatarId={profile.avatarId}
              name={`${profile.firstName} ${profile.lastName}`}
            />
          ) : (
            <LuCircleUser />
          )}
        </IconButton>
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <Popover.Content
            width="64"
            aria-label={t('layout.userMenu')}
            bg="bg.panel"
            borderWidth="1px"
            borderRadius="l3"
            _dark={{ shadow: 'none' }}
          >
            <Popover.Body p="2">
              <Stack gap="1">
                {userName && (
                  <>
                    <Text px="3" py="2" fontFamily="heading" fontSize="lg" fontWeight="bold">
                      {userName}
                    </Text>
                    <Separator my="1" />
                  </>
                )}
                <Button asChild variant="ghost" justifyContent="flex-start" size="sm">
                  <RouterLink to={paths.settings} onClick={() => setOpen(false)}>
                    <LuSettings aria-hidden />
                    {t('nav.settings')}
                  </RouterLink>
                </Button>
                {hasRole('Admin') && (
                  <Button asChild variant="ghost" justifyContent="flex-start" size="sm">
                    <RouterLink to={paths.adminUsers} onClick={() => setOpen(false)}>
                      <LuUsers aria-hidden />
                      {t('nav.adminUsers')}
                    </RouterLink>
                  </Button>
                )}
                {canInstall && (
                  <Button
                    variant="ghost"
                    justifyContent="flex-start"
                    size="sm"
                    onClick={() => void handleInstall()}
                  >
                    <LuDownload aria-hidden />
                    {t('pwa.install')}
                  </Button>
                )}
                <Button asChild variant="ghost" justifyContent="flex-start" size="sm">
                  <a
                    href={helpSiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                  >
                    <LuCircleHelp aria-hidden />
                    {t('layout.help')}
                    <LuExternalLink aria-hidden />
                  </a>
                </Button>
                <Separator my="1" />
                <Flex align="center" justify="space-between" gap="3" px="3" py="1">
                  <Text textStyle="sm">{t('layout.colorMode')}</Text>
                  <DarkModeToggle />
                </Flex>
                <Separator my="1" />
                <Button
                  variant="ghost"
                  justifyContent="flex-start"
                  size="sm"
                  onClick={() => void handleLogout()}
                >
                  <LuLogOut aria-hidden />
                  {t('auth.logout.label')}
                </Button>
              </Stack>
            </Popover.Body>
          </Popover.Content>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  )
}
