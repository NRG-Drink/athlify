import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './theme/fonts'
import './i18n'
import { ChakraProviderAthlify } from './components/ui/ChakraProviderAthlify.tsx'
import { routes } from './routes.tsx'
import { OfflineBanner } from './app/pwa/OfflineBanner.tsx'
import { UpdatePrompt } from './app/pwa/UpdatePrompt.tsx'
import { AuthAndRelayProvider } from './auth/AuthAndRelayProvider.tsx'
import { SetupStatusProvider } from './auth/setupStatus.tsx'
import { migratePageStorage } from './pageStorageMigration.ts'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Root element not found')

migratePageStorage()

const router = createBrowserRouter(routes)

createRoot(rootElement).render(
  <StrictMode>
    <ChakraProviderAthlify>
      <AuthAndRelayProvider>
        <SetupStatusProvider>
          <RouterProvider router={router} />
        </SetupStatusProvider>
      </AuthAndRelayProvider>
      <OfflineBanner />
      <UpdatePrompt />
    </ChakraProviderAthlify>
  </StrictMode>,
)
