import { Box, Container, SkipNavContent, SkipNavLink } from '@chakra-ui/react'
import { Suspense, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router-dom'
import { LoadingIndicator } from '../components/Page'
import { AppHeader } from './AppHeader'
import { PageActionsProvider } from './PageActionsProvider'
import { PageWidthProvider } from './PageWidthProvider'
import { useActiveNavItem } from './useActiveNavItem'

const mainContentId = 'main-content'

export function AppLayout({ children }: { children?: ReactNode }) {
  const { t } = useTranslation()
  const activeItem = useActiveNavItem()

  return (
    <PageWidthProvider>
      <PageActionsProvider>
        <Box
          minH="100dvh"
          bgColor="bg"
          bgImage="headlight"
          bgRepeat="no-repeat"
          colorPalette="brand"
        >
          <SkipNavLink id={mainContentId} zIndex="skipNav">
            {t('layout.skipToContent')}
          </SkipNavLink>
          <AppHeader />
          <SkipNavContent as="main" id={mainContentId} containerType="inline-size">
            <Container
              maxW="7xl"
              pt={activeItem ? '4' : { base: '6', md: '10' }}
              pb={
                activeItem
                  ? 'var(--page-bottom-space, var(--chakra-spacing-4))'
                  : { base: '6', md: '10' }
              }
            >
              <Suspense fallback={<LoadingIndicator />}>{children ?? <Outlet />}</Suspense>
            </Container>
          </SkipNavContent>
        </Box>
      </PageActionsProvider>
    </PageWidthProvider>
  )
}
