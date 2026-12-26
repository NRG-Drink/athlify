import { Box, Container, SkipNavContent, SkipNavLink } from '@chakra-ui/react'
import { Suspense, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router-dom'
import { LoadingIndicator } from '../components/Page'
import { AppHeader } from './AppHeader'
import { PageActionsProvider } from './PageActionsProvider'
import { PageWidthProvider } from './PageWidthProvider'
import { useActiveNavItem } from './useActiveNavItem'
import { useTableFullScreen } from './useTableFullScreen'
import { PAGE_BOTTOM_SPACE } from '../lib/pageBottomSpace'

const mainContentId = 'main-content'

export function AppLayout({ children }: { children?: ReactNode }) {
  const { t } = useTranslation()
  const activeItem = useActiveNavItem()
  const { fullScreen } = useTableFullScreen()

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
          {!fullScreen && <AppHeader />}
          <SkipNavContent as="main" id={mainContentId} containerType="inline-size">
            <Container
              maxW={fullScreen ? 'full' : '7xl'}
              pt={activeItem ? '4' : { base: '6', md: '10' }}
              pb={activeItem ? PAGE_BOTTOM_SPACE : { base: '6', md: '10' }}
            >
              <Suspense fallback={<LoadingIndicator />}>{children ?? <Outlet />}</Suspense>
            </Container>
          </SkipNavContent>
        </Box>
      </PageActionsProvider>
    </PageWidthProvider>
  )
}
