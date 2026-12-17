import { Box, chakra, Flex, Grid, Spinner } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { pickAuthBackground } from './authBackground'
import { Wordmark } from './Wordmark'

const background = pickAuthBackground()

function AuthShell({ children }: { children: ReactNode }) {
  return (
    <Box
      as="main"
      position="relative"
      isolation="isolate"
      overflow="hidden"
      minH="100dvh"
      display="grid"
      placeItems="center"
      bg="bg"
      colorPalette="brand"
      px="4"
      py="8"
    >
      <chakra.picture position="absolute" inset="0" zIndex="-2" aria-hidden="true">
        <source media="(max-width: 767px)" srcSet={background.phone} type="image/webp" />
        <chakra.img
          src={background.desktop}
          alt=""
          width="full"
          height="full"
          objectFit="cover"
          decoding="async"
        />
      </chakra.picture>
      <Box position="absolute" inset="0" zIndex="-1" bg="blackAlpha.600" data-auth-scrim />
      <Grid width="full" maxW="md" gap="6">
        <Flex justify="center" color="white">
          <Wordmark />
        </Flex>
        {children}
      </Grid>
    </Box>
  )
}

/** The frame of the pages before sign-in: brand mark above a panel that holds the page's content. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <AuthShell>
      <Box borderWidth="1px" borderColor="border" borderRadius="l3" bg="bg.panel" p="6">
        <Grid gap="6">{children}</Grid>
      </Box>
    </AuthShell>
  )
}

/** The frame while the server's answer is open, so no page flashes before the right one is known. */
export function AuthPending() {
  const { t } = useTranslation()
  return (
    <AuthShell>
      <Flex role="status" justify="center" py="8">
        <Spinner size="lg" color="colorPalette.solid" />
        <Box srOnly>{t('page.loading')}</Box>
      </Flex>
    </AuthShell>
  )
}
