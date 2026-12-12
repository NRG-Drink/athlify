import { Box, Flex, Grid, Spinner } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Wordmark } from './Wordmark'

function AuthShell({ children }: { children: ReactNode }) {
  return (
    <Box
      as="main"
      minH="100dvh"
      display="grid"
      placeItems="center"
      bg="bg"
      bgImage="headlight"
      bgRepeat="no-repeat"
      colorPalette="brand"
      px="4"
      py="8"
    >
      <Grid width="full" maxW="md" gap="6">
        <Flex justify="center">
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
