import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RelayEnvironmentProvider } from 'react-relay'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { AuthContext } from '../../../auth/context'
import { SetupStatusProvider } from '../../../auth/setupStatus'
import { ChakraProviderAthlify } from '../../../components/ui/ChakraProviderAthlify'
import { paths } from '../../../navigation/paths'
import { routes } from '../../../routes'
import { defaultAuth } from '../../utils/renderRoute'
import { createTestEnvironment } from '../../utils/relay'

interface Reply {
  status: number
  body?: unknown
  headers?: Record<string, string>
}

type Answer = Reply | 'network-error' | Promise<Reply>

function stubServer(answers: { status?: Answer; setup?: Answer }) {
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    const url = String(input)
    const answer = url.endsWith('/auth/setup/status') ? answers.status : answers.setup
    const resolved = await answer
    if (resolved === undefined || resolved === 'network-error')
      throw new TypeError('Failed to fetch')
    return new Response(resolved.body === undefined ? null : JSON.stringify(resolved.body), {
      status: resolved.status,
      headers: resolved.headers,
    })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const user = userEvent.setup()
  const { environment } = createTestEnvironment(() => ({ data: {} }))
  render(
    <RelayEnvironmentProvider environment={environment}>
      <ChakraProviderAthlify>
        <AuthContext.Provider value={{ ...defaultAuth, isLoggedIn: false }}>
          <SetupStatusProvider>
            <RouterProvider router={router} />
          </SetupStatusProvider>
        </AuthContext.Provider>
      </ChakraProviderAthlify>
    </RelayEnvironmentProvider>,
  )
  return { router, user }
}

const open = { status: { status: 200, body: { initialized: false } } }

async function fillForm(
  user: ReturnType<typeof userEvent.setup>,
  password = 'a-long-enough-password',
) {
  await user.type(await screen.findByLabelText('Einrichtungs-Token'), 'the-token')
  await user.type(screen.getByLabelText('Vorname'), 'Ada')
  await user.type(screen.getByLabelText('Nachname'), 'Lovelace')
  await user.type(screen.getByLabelText('Benutzername'), 'ada')
  await user.type(screen.getByLabelText('Passwort', { exact: true }), password)
  await user.type(screen.getByLabelText('Passwort bestätigen'), password)
}

function setupCalls(fetchMock: ReturnType<typeof stubServer>) {
  return fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/auth/setup'))
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('first-run routing', () => {
  test('sends the login page to the setup page while no administrator exists', async () => {
    stubServer(open)
    const { router } = renderApp(paths.login)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Athlify einrichten' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(paths.setup)
  })

  test('shows the login form on an initialized instance', async () => {
    stubServer({ status: { status: 200, body: { initialized: true } } })
    const { router } = renderApp(paths.login)

    expect(await screen.findByRole('heading', { level: 1, name: 'Anmelden' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(paths.login)
  })

  test('shows no form until the server has answered', async () => {
    let answer: (value: { status: number; body: unknown }) => void = () => {}
    stubServer({ status: new Promise((resolve) => (answer = resolve)) })
    renderApp(paths.login)

    expect(await screen.findByRole('status')).toHaveTextContent('Wird geladen …')
    expect(screen.queryByLabelText('Benutzername')).not.toBeInTheDocument()

    answer({ status: 200, body: { initialized: true } })
    expect(await screen.findByLabelText('Benutzername')).toBeInTheDocument()
  })

  test.each([
    ['a network error', 'network-error' as const],
    ['a server error', { status: 500 }],
  ])('shows the login form with a server message after %s', async (_name, status) => {
    stubServer({ status })
    renderApp(paths.login)

    expect(await screen.findByRole('alert')).toHaveTextContent('Der Server ist nicht bereit.')
    expect(screen.getByLabelText('Benutzername')).toBeInTheDocument()
  })

  test('removes the server message after a successful retry and keeps the entries', async () => {
    const answers: { status: Answer } = { status: { status: 500 } }
    stubServer(answers)
    const { user } = renderApp(paths.login)
    await user.type(await screen.findByLabelText('Benutzername'), 'ada')

    answers.status = { status: 200, body: { initialized: true } }
    await user.click(screen.getByRole('button', { name: 'Erneut versuchen' }))

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(screen.getByLabelText('Benutzername')).toHaveValue('ada')
  })

  test('leads to the setup page when a retry finds no administrator', async () => {
    const answers: { status: Answer } = { status: 'network-error' }
    stubServer(answers)
    const { router, user } = renderApp(paths.login)
    const retry = await screen.findByRole('button', { name: 'Erneut versuchen' })

    answers.status = open.status
    await user.click(retry)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Athlify einrichten' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(paths.setup)
  })

  test('keeps the server message when a retry fails again', async () => {
    const fetchMock = stubServer({ status: { status: 500 } })
    const { user } = renderApp(paths.login)

    await user.click(await screen.findByRole('button', { name: 'Erneut versuchen' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    expect(await screen.findByRole('button', { name: 'Erneut versuchen' })).toBeEnabled()
    expect(screen.getByRole('alert')).toHaveTextContent('Der Server ist nicht bereit.')
  })

  test('sends the setup page to the login page when the server cannot answer', async () => {
    stubServer({ status: { status: 500 } })
    const { router } = renderApp(paths.setup)

    expect(await screen.findByRole('alert')).toHaveTextContent('Der Server ist nicht bereit.')
    expect(router.state.location.pathname).toBe(paths.login)
  })

  test('sends the setup page of an initialized instance to the login page', async () => {
    stubServer({ status: { status: 200, body: { initialized: true } } })
    const { router } = renderApp(paths.setup)

    expect(await screen.findByRole('heading', { level: 1, name: 'Anmelden' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(paths.login)
  })
})

describe('SetupPage', () => {
  test('checks the confirmation on the client and sends nothing', async () => {
    const fetchMock = stubServer(open)
    const { user } = renderApp(paths.setup)
    await fillForm(user)
    await user.clear(screen.getByLabelText('Passwort bestätigen'))
    await user.type(screen.getByLabelText('Passwort bestätigen'), 'something-else')
    await user.click(screen.getByRole('button', { name: 'Administrator erstellen' }))

    expect(await screen.findByText('Die Passwörter stimmen nicht überein.')).toBeInTheDocument()
    expect(screen.getByLabelText('Passwort bestätigen')).toHaveFocus()
    expect(setupCalls(fetchMock)).toHaveLength(0)
  })

  test('requires every field', async () => {
    stubServer(open)
    const { user } = renderApp(paths.setup)
    await user.click(await screen.findByRole('button', { name: 'Administrator erstellen' }))

    expect(await screen.findAllByText('Pflichtfeld.')).toHaveLength(6)
    expect(screen.getByLabelText('Einrichtungs-Token')).toHaveFocus()
  })

  test('shows a wrong token under the token field', async () => {
    stubServer({
      ...open,
      setup: { status: 403, body: { errors: [{ code: 'SETUP_TOKEN_INVALID' }] } },
    })
    const { user } = renderApp(paths.setup)
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Administrator erstellen' }))

    expect(await screen.findByText('Das Token stimmt nicht.')).toBeInTheDocument()
    expect(screen.getByLabelText('Einrichtungs-Token')).toHaveFocus()
  })

  test('shows the password policy of the server under the password field', async () => {
    stubServer({
      ...open,
      setup: {
        status: 400,
        body: {
          errors: [{ code: 'PASSWORD_TOO_SHORT', field: 'password', values: { minLength: 8 } }],
        },
      },
    })
    const { user } = renderApp(paths.setup)
    await fillForm(user, 'short-pw')
    await user.click(screen.getByRole('button', { name: 'Administrator erstellen' }))

    expect(
      await screen.findByText('Das Passwort braucht mindestens 8 Zeichen.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Passwort', { exact: true })).toHaveFocus()
  })

  test('shows a taken username under the username field', async () => {
    stubServer({
      ...open,
      setup: { status: 409, body: { errors: [{ code: 'USERNAME_TAKEN', field: 'username' }] } },
    })
    const { user } = renderApp(paths.setup)
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Administrator erstellen' }))

    expect(await screen.findByText('Dieser Benutzername ist schon vergeben.')).toBeInTheDocument()
  })

  test('leads to the login page when another request finished the setup first', async () => {
    stubServer({
      ...open,
      setup: { status: 409, body: { errors: [{ code: 'SETUP_ALREADY_COMPLETE' }] } },
    })
    const { router, user } = renderApp(paths.setup)
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Administrator erstellen' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Anmelden' })).toBeInTheDocument()
    expect(screen.getByText('Die Einrichtung ist bereits abgeschlossen.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(paths.login)
  })

  test('says when to try again after too many attempts and keeps the entries', async () => {
    stubServer({
      ...open,
      setup: {
        status: 429,
        headers: { 'Retry-After': '600' },
        body: { errors: [{ code: 'TOO_MANY_ATTEMPTS' }] },
      },
    })
    const { user } = renderApp(paths.setup)
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Administrator erstellen' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Zu viele Versuche. Versuch es in 10 Minuten erneut.',
    )
    expect(screen.getByLabelText('Passwort', { exact: true })).toHaveValue('a-long-enough-password')
  })

  test('keeps the entries but not the passwords after a server error', async () => {
    stubServer({ ...open, setup: { status: 500 } })
    const { user } = renderApp(paths.setup)
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Administrator erstellen' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Die Einrichtung konnte nicht abgeschlossen werden. Versuch es erneut.',
    )
    expect(screen.getByLabelText('Benutzername')).toHaveValue('ada')
    expect(screen.getByLabelText('Passwort', { exact: true })).toHaveValue('')
    expect(screen.getByLabelText('Passwort bestätigen')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Administrator erstellen' })).toBeEnabled()
  })

  test('sends the entries and returns to the login with the username filled in', async () => {
    const fetchMock = stubServer({ ...open, setup: { status: 201 } })
    const { router, user } = renderApp(paths.setup)
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Administrator erstellen' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Anmelden' })).toBeInTheDocument()
    expect(screen.getByText('Administrator erstellt. Melde dich jetzt an.')).toBeInTheDocument()
    expect(screen.getByLabelText('Benutzername')).toHaveValue('ada')
    expect(screen.getByLabelText('Passwort')).toHaveValue('')
    expect(router.state.location.pathname).toBe(paths.login)
    await waitFor(() => expect(router.state.location.state).toBeNull())
    expect(screen.getByText('Administrator erstellt. Melde dich jetzt an.')).toBeInTheDocument()

    const [, init] = setupCalls(fetchMock)[0]
    expect(JSON.parse(String(init?.body))).toEqual({
      token: 'the-token',
      firstName: 'Ada',
      lastName: 'Lovelace',
      username: 'ada',
      password: 'a-long-enough-password',
      language: 'de',
    })
    await waitFor(() => expect(document.title).toBe('Anmelden · Athlify'))
  })
})
