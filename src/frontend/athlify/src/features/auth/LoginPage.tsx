import { Alert, Button, Field, Grid, Heading, Input, Text } from '@chakra-ui/react'
import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../../components/AuthLayout'
import { useAuth } from '../../auth/context'
import { SignInThrottledError } from '../../auth/errors'
import { useSetupStatus, type SetupHandOff } from '../../auth/setupStatusContext'
import { paths } from '../../navigation/paths'
import { tooManyAttemptsText } from './tooManyAttemptsText'

function readLocationState(state: unknown): Partial<SetupHandOff> {
  if (typeof state !== 'object' || state === null) return {}
  const { notice, username } = state as Record<string, unknown>
  return {
    notice: notice === 'setupComplete' || notice === 'alreadyComplete' ? notice : undefined,
    username: typeof username === 'string' ? username : undefined,
  }
}

export function LoginPage() {
  const { t } = useTranslation()
  const { login, isLoading, bootstrapError } = useAuth()
  const { status, retry, isRetrying } = useSetupStatus(false)
  const isServerUnavailable = status === 'unavailable'
  const navigate = useNavigate()
  const location = useLocation()
  const [{ notice, username: initialUsername }] = useState(() => readLocationState(location.state))
  const [username, setUsername] = useState(initialUsername ?? '')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState<string | null>(null)

  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  useEffect(() => {
    document.title = `${t('auth.login.title')} · Athlify`
  }, [t])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoginError(null)
    try {
      await login(username.trim(), password)
      navigate(paths.dashboard, { replace: true })
    } catch (error) {
      setLoginError(
        error instanceof SignInThrottledError
          ? tooManyAttemptsText(t, error.retryAfterSeconds)
          : t('auth.login.failed'),
      )
    }
  }

  return (
    <AuthLayout>
      <Grid gap="2">
        <Heading as="h1" fontSize="2rem" lineHeight="1.1">
          {t('auth.login.title')}
        </Heading>
        <Text color="fg.muted">{t('auth.login.description')}</Text>
      </Grid>

      {notice && (
        <Alert.Root status={notice === 'setupComplete' ? 'success' : 'info'}>
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{t(`auth.login.notice.${notice}`)}</Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}

      {isServerUnavailable && (
        <Alert.Root status="warning" role="alert">
          <Alert.Indicator />
          <Alert.Content gap="2" alignItems="flex-start">
            <Alert.Description>{t('auth.login.serverNotReady')}</Alert.Description>
            <Button size="sm" variant="outline" loading={isRetrying} onClick={retry}>
              {t('page.retry')}
            </Button>
          </Alert.Content>
        </Alert.Root>
      )}

      {bootstrapError && !isServerUnavailable && (
        <Alert.Root status="error" role="alert">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{t('auth.login.sessionRestoreFailed')}</Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}

      {loginError && (
        <Alert.Root status="error" role="alert">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{loginError}</Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}

      <form onSubmit={handleSubmit}>
        <Grid gap="4">
          <Field.Root required>
            <Field.Label>{t('auth.login.username')}</Field.Label>
            <Input
              name="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </Field.Root>

          <Field.Root required>
            <Field.Label>{t('auth.login.password')}</Field.Label>
            <Input
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field.Root>

          <Button type="submit" width="full" loading={isLoading}>
            {t('auth.login.submit')}
          </Button>
        </Grid>
      </form>
    </AuthLayout>
  )
}
