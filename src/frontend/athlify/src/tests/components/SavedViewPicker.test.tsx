import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { SavedViewPicker } from '../../components/saved-views/SavedViewPicker'
import type { SavedViewTexts } from '../../components/saved-views/savedViewTexts'
import type { SavedViewControls } from '../../components/saved-views/useSavedViews'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

type View = { id: string; name: string }

const texts: SavedViewTexts = {
  group: 'Ansicht',
  select: 'Ansichten',
  none: 'Keine Ansicht',
  loading: 'Ansichten werden geladen …',
  name: 'Name der Ansicht',
  duplicateName: 'Name existiert bereits.',
  create: 'Neu',
  createTitle: 'Neue Ansicht anlegen',
  createSubmit: 'Anlegen',
  copy: 'Kopieren',
  reset: 'Zurücksetzen',
  save: 'Speichern',
  saveTitle: 'Ansicht speichern',
  saveDescription: 'Die Ansicht wird überschrieben.',
  saveSubmit: 'Überschreiben',
  delete: 'Löschen',
  deleteTitle: 'Ansicht löschen?',
  deleteDescription: 'Endgültig.',
  discardTitle: 'Nicht gespeicherte Änderungen',
  discardDescription: 'Änderungen gehen verloren.',
  discardSubmit: 'Verwerfen',
  modified: 'geändert',
  created: 'Angelegt.',
  copied: 'Kopiert.',
  updated: 'Gespeichert.',
  deleted: 'Gelöscht.',
  loadFailed: 'Laden fehlgeschlagen.',
  saveFailed: 'Speichern fehlgeschlagen.',
  updateFailed: 'Aktualisieren fehlgeschlagen.',
  nameTaken: 'Name vergeben.',
  deleteFailed: 'Löschen fehlgeschlagen.',
  limitReached: 'Zu viele Ansichten.',
}

function controls(overrides: Partial<SavedViewControls<View>> = {}): SavedViewControls<View> {
  return {
    items: [
      { id: 'a', name: 'Woche' },
      { id: 'b', name: 'Monat' },
    ],
    selectedId: '',
    isModified: false,
    status: 'ready',
    isSaving: false,
    changeError: null,
    notice: null,
    canSave: true,
    onApply: vi.fn(),
    onCreate: vi.fn(async () => true),
    onCopy: vi.fn(async () => true),
    onSave: vi.fn(async () => true),
    onDelete: vi.fn(async () => true),
    onRetry: vi.fn(),
    ...overrides,
  }
}

function renderPicker(views: SavedViewControls<View>, saveBlocked = false) {
  const user = userEvent.setup()
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <ChakraProviderAthlify>
            <SavedViewPicker views={views} texts={texts} saveBlocked={saveBlocked} />
            <Link to="/other">Weg</Link>
          </ChakraProviderAthlify>
        ),
      },
      { path: '/other', element: <p>Andere Seite</p> },
    ],
    { initialEntries: ['/'] },
  )
  render(<RouterProvider router={router} />)
  return { user, router }
}

const button = (name: string) => screen.getByRole('button', { name })

describe('SavedViewPicker', () => {
  it('disables the select and names the loading state while the views load', () => {
    renderPicker(controls({ status: 'loading', items: [] }))

    expect(screen.getByRole('combobox', { name: 'Ansichten' })).toBeDisabled()
    expect(screen.getByRole('option', { name: 'Ansichten werden geladen …' })).toBeInTheDocument()
    expect(button('Neu')).toBeDisabled()
  })

  it('always shows the five buttons and enables only New without a selected view', () => {
    renderPicker(controls())

    expect(button('Neu')).toBeEnabled()
    expect(button('Kopieren')).toBeDisabled()
    expect(button('Zurücksetzen')).toBeDisabled()
    expect(button('Speichern')).toBeDisabled()
    expect(button('Löschen')).toBeDisabled()
  })

  it('enables Copy, Save and Delete for a selected view', () => {
    renderPicker(controls({ selectedId: 'a' }))

    expect(button('Kopieren')).toBeEnabled()
    expect(button('Speichern')).toBeEnabled()
    expect(button('Löschen')).toBeEnabled()
  })

  it('blocks New and Save while the page cannot be stored', () => {
    renderPicker(controls({ selectedId: 'a' }), true)

    expect(button('Neu')).toBeDisabled()
    expect(button('Speichern')).toBeDisabled()
    expect(button('Kopieren')).toBeEnabled()
  })

  it('applies the chosen view and the "no view" option', async () => {
    const views = controls({ selectedId: 'a' })
    const { user } = renderPicker(views)

    await user.selectOptions(screen.getByRole('combobox', { name: 'Ansichten' }), 'Keine Ansicht')

    expect(views.onApply).toHaveBeenCalledWith('')
  })

  it('creates a view from a name and rejects a duplicate one', async () => {
    const views = controls()
    const { user } = renderPicker(views)

    await user.click(button('Neu'))
    const dialog = await screen.findByRole('dialog', { name: 'Neue Ansicht anlegen' })
    const name = within(dialog).getByRole('textbox', { name: 'Name der Ansicht' })
    await user.type(name, 'woche')
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Name existiert bereits.')
    expect(within(dialog).getByRole('button', { name: 'Anlegen' })).toBeDisabled()

    await user.clear(name)
    await user.type(name, 'Jahr{Enter}')

    expect(views.onCreate).toHaveBeenCalledWith('Jahr')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('keeps the dialog open when the view could not be created', async () => {
    const views = controls({ onCreate: vi.fn(async () => false) })
    const { user } = renderPicker(views)

    await user.click(button('Neu'))
    const dialog = await screen.findByRole('dialog', { name: 'Neue Ansicht anlegen' })
    await user.type(within(dialog).getByRole('textbox', { name: 'Name der Ansicht' }), 'Jahr')
    await user.click(within(dialog).getByRole('button', { name: 'Anlegen' }))

    expect(views.onCreate).toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Neue Ansicht anlegen' })).toBeInTheDocument()
  })

  it('restores the stored view without asking, and only while it is modified', async () => {
    const unmodified = controls({ selectedId: 'a' })
    const { unmount } = render(
      <RouterProvider
        router={createMemoryRouter([
          {
            path: '/',
            element: (
              <ChakraProviderAthlify>
                <SavedViewPicker views={unmodified} texts={texts} />
              </ChakraProviderAthlify>
            ),
          },
        ])}
      />,
    )
    expect(button('Zurücksetzen')).toBeDisabled()
    unmount()

    const views = controls({ selectedId: 'a', isModified: true })
    const { user } = renderPicker(views)
    await user.click(button('Zurücksetzen'))

    expect(views.onApply).toHaveBeenCalledWith('a')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('copies the selected view without asking', async () => {
    const views = controls({ selectedId: 'a' })
    const { user } = renderPicker(views)

    await user.click(button('Kopieren'))

    expect(views.onCopy).toHaveBeenCalledTimes(1)
  })

  it('saves under the selected view after the name was edited and the overwrite confirmed', async () => {
    const views = controls({ selectedId: 'a', isModified: true })
    const { user } = renderPicker(views)

    await user.click(button('Speichern'))
    const dialog = await screen.findByRole('dialog', { name: 'Ansicht speichern' })
    expect(within(dialog).getByText('Die Ansicht wird überschrieben.')).toBeInTheDocument()
    const name = within(dialog).getByRole('textbox', { name: 'Name der Ansicht' })
    expect(name).toHaveValue('Woche')
    await user.clear(name)
    await user.type(name, 'Woche neu')
    await user.click(within(dialog).getByRole('button', { name: 'Überschreiben' }))

    expect(views.onSave).toHaveBeenCalledWith('Woche neu')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('does not accept the name of another view when saving', async () => {
    const { user } = renderPicker(controls({ selectedId: 'a' }))

    await user.click(button('Speichern'))
    const dialog = await screen.findByRole('dialog', { name: 'Ansicht speichern' })
    const name = within(dialog).getByRole('textbox', { name: 'Name der Ansicht' })
    await user.clear(name)
    await user.type(name, 'monat')

    expect(within(dialog).getByRole('button', { name: 'Überschreiben' })).toBeDisabled()
  })

  it('deletes only after a confirmation and returns the focus to the select', async () => {
    const views = controls({ selectedId: 'a' })
    const { user } = renderPicker(views)

    await user.click(button('Löschen'))
    const cancelDialog = await screen.findByRole('alertdialog')
    await user.click(within(cancelDialog).getByRole('button', { name: 'Abbrechen' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(views.onDelete).not.toHaveBeenCalled()

    await user.click(button('Löschen'))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Löschen' }))

    expect(views.onDelete).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Ansichten' })).toHaveFocus())
  })

  it('marks a modified view in the select', () => {
    renderPicker(controls({ selectedId: 'a', isModified: true }))

    expect(screen.getByRole('option', { name: 'Woche (geändert)' })).toBeInTheDocument()
  })

  it('asks before another view replaces unsaved changes', async () => {
    const views = controls({ selectedId: 'a', isModified: true })
    const { user } = renderPicker(views)
    const select = screen.getByRole('combobox', { name: 'Ansichten' })

    await user.selectOptions(select, 'Monat')
    const cancelDialog = await screen.findByRole('alertdialog')
    await user.click(within(cancelDialog).getByRole('button', { name: 'Abbrechen' }))
    expect(views.onApply).not.toHaveBeenCalled()

    await user.selectOptions(select, 'Monat')
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Verwerfen' }))

    expect(views.onApply).toHaveBeenCalledWith('b')
  })

  it('warns before leaving the page with unsaved changes and lets the user stay or go', async () => {
    const { user, router } = renderPicker(controls({ selectedId: 'a', isModified: true }))

    await user.click(screen.getByRole('link', { name: 'Weg' }))
    const stay = await screen.findByRole('alertdialog')
    expect(router.state.location.pathname).toBe('/')
    await user.click(within(stay).getByRole('button', { name: 'Abbrechen' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(router.state.location.pathname).toBe('/')

    await user.click(screen.getByRole('link', { name: 'Weg' }))
    const leave = await screen.findByRole('alertdialog')
    await user.click(within(leave).getByRole('button', { name: 'Verwerfen' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/other'))
  })

  it('leaves without a warning while the view is unmodified', async () => {
    const { user, router } = renderPicker(controls({ selectedId: 'a' }))

    await user.click(screen.getByRole('link', { name: 'Weg' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/other'))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})
