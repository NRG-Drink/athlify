import { screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { redirectTo } from '../../../features/wahoo/redirect'
import { WahooPanel } from '../../../features/wahoo/WahooPanel'
import { graphqlError, renderWithRelay, type Handler } from '../../utils/relay'

vi.mock('../../../features/wahoo/redirect', () => ({ redirectTo: vi.fn() }))

const QUERY = 'WahooPanelQuery'
const SAVE = 'useWahooSaveMutation'
const REMOVE = 'useWahooRemoveMutation'
const START = 'useWahooStartMutation'
const COMPLETE = 'useWahooCompleteMutation'
const DISCONNECT = 'useWahooDisconnectMutation'
const CHECK = 'useWahooCheckMutation'

const status = (clientId: string | null, connected = false, configured = true) => ({
  configured,
  clientId,
  connected,
  lastSyncAt: null,
  lastSyncError: null,
})

const answer =
  (current: ReturnType<typeof status>, mutations: Record<string, unknown> = {}): Handler =>
  (operation) =>
    operation === QUERY ? { data: { wahooStatus: current } } : mutations[operation]

const render = (handler: Handler, path = '/settings') =>
  renderWithRelay(
    <StrictMode>
      <WahooPanel />
    </StrictMode>,
    handler,
    { path, routePath: '/settings' },
  )

describe('WahooPanel', () => {
  beforeEach(() => {
    vi.mocked(redirectTo).mockClear()
  })

  it('shows the card with the setting to add when the server has no encryption key', async () => {
    render(answer(status(null, false, false)))

    expect(await screen.findByText('Wahoo ist noch nicht aktiviert')).toBeVisible()
    expect(screen.getByText(/Wahoo:EncryptionKey/)).toBeVisible()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('saves the user’s own credentials and then offers to connect', async () => {
    const { user, calls } = render(
      answer(status(null), { [SAVE]: { data: { saveWahooCredentials: status('my-app') } } }),
    )

    const save = await screen.findByRole('button', { name: 'Zugangsdaten speichern' })
    expect(save).toBeDisabled()
    expect(screen.queryByLabelText(/Weiterleitungsadresse/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Wahoo-Entwicklerportal/ })).toHaveAttribute(
      'href',
      'https://developers.wahooligan.com/cloud',
    )
    expect(screen.getByText('https://<your-host>/settings')).toBeInTheDocument()
    expect(screen.getByLabelText(/Client-Secret/)).toHaveAttribute('type', 'password')

    await user.type(screen.getByLabelText(/Client-ID/), 'my-app')
    await user.type(screen.getByLabelText(/Client-Secret/), 'top-secret')
    await user.click(save)

    expect(await screen.findByRole('button', { name: 'Mit Wahoo verbinden' })).toBeVisible()
    expect(screen.getByText('Client-ID: my-app')).toBeVisible()
    expect(calls(SAVE)).toEqual([{ clientId: 'my-app', clientSecret: 'top-secret' }])
  })

  it('sends the user to Wahoo with the Settings address as the way back', async () => {
    const { user, calls } = render(
      answer(status('my-app'), {
        [START]: { data: { startWahooConnection: 'https://wahoo.test/authorize' } },
      }),
    )

    await user.click(await screen.findByRole('button', { name: 'Mit Wahoo verbinden' }))

    await waitFor(() => expect(redirectTo).toHaveBeenCalledWith('https://wahoo.test/authorize'))
    expect(calls(START)).toEqual([{ redirectUri: `${window.location.origin}/settings` }])
  })

  it('never fills the secret in when credentials are changed', async () => {
    const { user } = render(answer(status('my-app')))

    await user.click(await screen.findByRole('button', { name: 'Zugangsdaten ändern' }))

    expect(screen.getByLabelText(/Client-ID/)).toHaveValue('my-app')
    expect(screen.getByLabelText(/Client-Secret/)).toHaveValue('')
    await user.click(screen.getByRole('button', { name: 'Abbrechen' }))
    expect(screen.getByRole('button', { name: 'Mit Wahoo verbinden' })).toBeVisible()
  })

  it('deletes the credentials after a confirmation', async () => {
    const { user, calls } = render(
      answer(status('my-app'), { [REMOVE]: { data: { removeWahooCredentials: status(null) } } }),
    )

    await user.click(await screen.findByRole('button', { name: 'Zugangsdaten löschen' }))
    expect(calls(REMOVE)).toHaveLength(0)
    await user.click(await screen.findByRole('button', { name: 'Löschen' }))

    expect(await screen.findByRole('button', { name: 'Zugangsdaten speichern' })).toBeVisible()
    expect(calls(REMOVE)).toHaveLength(1)
  })

  it('completes the connection once on return and removes the query', async () => {
    const { calls, router } = render(
      answer(status('my-app'), {
        [COMPLETE]: { data: { completeWahooConnection: status('my-app', true) } },
      }),
      '/settings?code=abc&state=signed',
    )

    expect(await screen.findByText('Verbunden')).toBeVisible()
    expect(calls(COMPLETE)).toEqual([{ code: 'abc', state: 'signed' }])
    expect(router.state.location.search).toBe('')
    expect(screen.getByRole('heading', { name: 'Wahoo' })).toHaveFocus()
  })

  it('explains a denied consent without asking the server', async () => {
    const { calls, router } = render(answer(status('my-app')), '/settings?error=access_denied')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Wahoo hat den Zugriff nicht erlaubt.',
    )
    expect(calls(COMPLETE)).toHaveLength(0)
    expect(router.state.location.search).toBe('')
  })

  it.each([
    ['WAHOO_CREDENTIALS_REJECTED', 'Prüfe Client-ID und Client-Secret.'],
    ['WAHOO_ACCOUNT_ALREADY_LINKED', 'bereits mit einem anderen Athlify-Konto verbunden'],
    ['WAHOO_STATE_INVALID', 'zu lange gedauert'],
    ['SOMETHING_ELSE', 'Das hat nicht geklappt.'],
  ])('translates the failure %s and keeps the connect button', async (code, text) => {
    render(
      answer(status('my-app'), { [COMPLETE]: graphqlError(code) }),
      '/settings?code=abc&state=signed',
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(text)
    expect(screen.getByRole('button', { name: 'Mit Wahoo verbinden' })).toBeVisible()
    expect(screen.queryByText('server text')).not.toBeInTheDocument()
  })

  it.each([
    [true, false],
    [false, true],
  ])('disconnects after a confirmation (deauthorized: %s)', async (deauthorized, warns) => {
    const { user, calls } = render(
      answer(status('my-app', true), {
        [DISCONNECT]: { data: { disconnectWahoo: { deauthorized, status: status('my-app') } } },
      }),
    )

    await user.click(await screen.findByRole('button', { name: 'Trennen' }))
    expect(await screen.findByText(/Importierte Fahrten bleiben erhalten/)).toBeVisible()
    expect(calls(DISCONNECT)).toHaveLength(0)
    await user.click(screen.getAllByRole('button', { name: 'Trennen' }).at(-1)!)

    expect(await screen.findByRole('button', { name: 'Mit Wahoo verbinden' })).toBeVisible()
    expect(screen.queryByText(/Wahoo war nicht erreichbar/) !== null).toBe(warns)
  })

  it('confirms a working connection', async () => {
    const { user, calls } = render(
      answer(status('my-app', true), {
        [CHECK]: {
          data: { checkWahooConnection: { outcome: 'OK', status: status('my-app', true) } },
        },
      }),
    )

    await user.click(await screen.findByRole('button', { name: 'Verbindung prüfen' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Die Verbindung funktioniert.')
    expect(calls(CHECK)).toHaveLength(1)
    expect(screen.getByText('Verbunden')).toBeVisible()
  })

  it('offers to connect again when Wahoo ended the connection', async () => {
    const { user } = render(
      answer(status('my-app', true), {
        [CHECK]: {
          data: { checkWahooConnection: { outcome: 'DISCONNECTED', status: status('my-app') } },
        },
      }),
    )

    await user.click(await screen.findByRole('button', { name: 'Verbindung prüfen' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'akzeptiert die Verbindung nicht mehr',
    )
    expect(screen.getByRole('button', { name: 'Mit Wahoo verbinden' })).toBeVisible()
  })

  it.each([
    ['MISSING_PERMISSION', 'erlaubt das Lesen deiner Fahrten nicht mehr'],
    ['RATE_LIMITED', 'nimmt gerade keine Anfragen an'],
    ['UNAVAILABLE', 'nicht erreichbar'],
  ])('warns about %s and keeps the connection', async (outcome, text) => {
    const { user } = render(
      answer(status('my-app', true), {
        [CHECK]: { data: { checkWahooConnection: { outcome, status: status('my-app', true) } } },
      }),
    )

    await user.click(await screen.findByRole('button', { name: 'Verbindung prüfen' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(text)
    expect(screen.getByText('Verbunden')).toBeVisible()
  })
})
