import { Navigate } from 'react-router-dom'
import { useAuth } from '../../auth/context'
import { useSetupStatus } from '../../auth/setupStatusContext'
import { AuthPending } from '../../components/AuthLayout'
import { AppLayout } from '../../layouts/AppLayout'
import { paths } from '../../navigation/paths'
import { LoginPage } from './LoginPage'
import { SetupPage } from './SetupPage'

export function LoginRoute() {
  const { isLoggedIn } = useAuth()
  const { status } = useSetupStatus(!isLoggedIn)
  if (isLoggedIn) return <Navigate to={paths.dashboard} replace />
  if (status === 'pending') return <AuthPending />
  if (status === 'uninitialized') return <Navigate to={paths.setup} replace />
  return <LoginPage />
}

export function SetupRoute() {
  const { isLoggedIn } = useAuth()
  const { status, handOff } = useSetupStatus(!isLoggedIn)
  if (isLoggedIn) return <Navigate to={paths.dashboard} replace />
  if (status === 'pending') return <AuthPending />
  if (status !== 'uninitialized') return <Navigate to={paths.login} replace state={handOff} />
  return <SetupPage />
}

export function AuthenticatedAppLayout() {
  const { isLoggedIn } = useAuth()
  return isLoggedIn ? <AppLayout /> : <Navigate to={paths.login} replace />
}
