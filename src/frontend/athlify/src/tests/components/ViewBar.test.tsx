import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SavedViewTexts } from '../../components/saved-views/savedViewTexts'
import type { SavedViewControls } from '../../components/saved-views/useSavedViews'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { ViewBar } from '../../components/view-bar/ViewBar'
import { openChip } from '../utils/viewBar'
import { mockWideViewport } from '../utils/mockViewport'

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
    undo: null,
    onRename: vi.fn(async () => true),
    onUndo: vi.fn(async () => {}),
    onDismissUndo: vi.fn(),
    onRetry: vi.fn(),
    ...overrides,
  } as SavedViewControls<View>
}

const chip = (value: string) => ({ value, isSet: false, content: () => <p>{`Inhalt ${value}`}</p> })

function renderBar(views: SavedViewControls<View>) {
  const user = userEvent.setup()
  const router = createMemoryRouter([
    {
      path: '/',
      element: (
        <ChakraProviderAthlify>
          <ViewBar
            views={views}
            texts={texts}
            period={chip('Alle')}
            filter={chip('Keine')}
            display={chip('9 Spalten')}
          />
        </ChakraProviderAthlify>
      ),
    },
  ])
  render(<RouterProvider router={router} />)
  return { user }
}

const button = (name: string) => screen.getByRole('button', { name })

/** Renders the bar and opens the view chip, which holds the list and its actions. */
async function renderViews(views: SavedViewControls<View>) {
  const { user } = renderBar(views)
  const popover = await openChip(user, 'Ansicht')
  return {
    user,
    popover,
    inPopover: (name: string) => within(popover).getByRole('button', { name }),
  }
}

describe('ViewBar', () => {
  afterEach(() => vi.restoreAllMocks())

  it('names every chip with its value and marks it as opening a dialog', () => {
    renderBar(controls({ selectedId: 'a' }))

    for (const name of [
      'Ansicht Woche',
      'Zeitraum Alle',
      'Filter Keine',
      'Darstellung 9 Spalten',
    ]) {
      expect(button(name)).toHaveAttribute('aria-haspopup', 'dialog')
    }
  })

  it('opens a chip, closes it with Escape and returns the focus to the chip', async () => {
    const { user } = renderBar(controls())

    const popover = await openChip(user, 'Filter')
    expect(within(popover).getByText('Inhalt Keine')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(button('Filter Keine')).toHaveFocus()
  })

  it('disables the view chip and names the loading state while the views load', async () => {
    const { user } = renderBar(controls({ status: 'loading', items: [] }))

    expect(button('Ansicht Ansichten werden geladen …')).toBeDisabled()
    expect(await openChip(user, 'Zeitraum')).toBeInTheDocument()
  })

  it('shows why the views could not be loaded and offers a retry', async () => {
    const views = controls({ status: 'error', items: [] })
    const { user } = renderBar(views)

    expect(screen.getByRole('alert')).toHaveTextContent('Laden fehlgeschlagen.')
    await user.click(button('Erneut versuchen'))

    expect(views.onRetry).toHaveBeenCalled()
    expect(button('Ansicht Keine')).toBeDisabled()
  })

  it('enables only New without a selected view', async () => {
    const { inPopover } = await renderViews(controls())

    expect(inPopover('Neu')).toBeEnabled()
    expect(inPopover('Kopieren')).toBeDisabled()
    expect(inPopover('Zurücksetzen')).toBeDisabled()
    expect(inPopover('Speichern')).toBeDisabled()
    expect(inPopover('Löschen')).toBeDisabled()
  })

  it('enables Copy, Save and Delete for a selected view', async () => {
    const { inPopover } = await renderViews(controls({ selectedId: 'a' }))

    expect(inPopover('Kopieren')).toBeEnabled()
    expect(inPopover('Speichern')).toBeEnabled()
    expect(inPopover('Löschen')).toBeEnabled()
  })

  it('blocks New and Save while the page cannot be stored', async () => {
    const { inPopover } = await renderViews(controls({ selectedId: 'a', canSave: false }))

    expect(inPopover('Neu')).toBeDisabled()
    expect(inPopover('Speichern')).toBeDisabled()
    expect(inPopover('Kopieren')).toBeEnabled()
  })

  it('applies the chosen view and the "no view" entry, and closes', async () => {
    const views = controls({ selectedId: 'a' })
    const { user, inPopover } = await renderViews(views)

    await user.click(inPopover('Keine Ansicht'))

    expect(views.onApply).toHaveBeenCalledWith('')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('creates a view from a name and rejects a duplicate one', async () => {
    const views = controls()
    const { user, inPopover } = await renderViews(views)

    await user.click(inPopover('Neu'))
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
    const { user, inPopover } = await renderViews(views)

    await user.click(inPopover('Neu'))
    const dialog = await screen.findByRole('dialog', { name: 'Neue Ansicht anlegen' })
    await user.type(within(dialog).getByRole('textbox', { name: 'Name der Ansicht' }), 'Jahr')
    await user.click(within(dialog).getByRole('button', { name: 'Anlegen' }))

    expect(views.onCreate).toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Neue Ansicht anlegen' })).toBeInTheDocument()
  })

  it('offers save and reset beside the chips only while the view is modified', () => {
    renderBar(controls({ selectedId: 'a' }))

    expect(screen.queryByRole('button', { name: 'Speichern' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Zurücksetzen' })).not.toBeInTheDocument()
  })

  it('restores the stored view without asking', async () => {
    const views = controls({ selectedId: 'a', isModified: true })
    const { user } = renderBar(views)

    await user.click(button('Zurücksetzen'))

    expect(views.onApply).toHaveBeenCalledWith('a')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('keeps unsaved changes when the selected view is picked again', async () => {
    const views = controls({ selectedId: 'a', isModified: true })
    const { user, inPopover } = await renderViews(views)

    await user.click(inPopover('Woche'))

    expect(views.onApply).not.toHaveBeenCalled()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('copies the selected view without asking', async () => {
    const views = controls({ selectedId: 'a' })
    const { user, inPopover } = await renderViews(views)

    await user.click(inPopover('Kopieren'))

    expect(views.onCopy).toHaveBeenCalledTimes(1)
  })

  it('saves under the selected view after the name was edited and the overwrite confirmed', async () => {
    const views = controls({ selectedId: 'a', isModified: true })
    const { user } = renderBar(views)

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
    const { user, inPopover } = await renderViews(controls({ selectedId: 'a' }))

    await user.click(inPopover('Speichern'))
    const dialog = await screen.findByRole('dialog', { name: 'Ansicht speichern' })
    const name = within(dialog).getByRole('textbox', { name: 'Name der Ansicht' })
    await user.clear(name)
    await user.type(name, 'monat')

    expect(within(dialog).getByRole('button', { name: 'Überschreiben' })).toBeDisabled()
  })

  it('deletes only after a confirmation and returns the focus to the view chip', async () => {
    const views = controls({ selectedId: 'a' })
    const { user, inPopover } = await renderViews(views)

    await user.click(inPopover('Löschen'))
    const cancelDialog = await screen.findByRole('alertdialog')
    await user.click(within(cancelDialog).getByRole('button', { name: 'Abbrechen' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(views.onDelete).not.toHaveBeenCalled()

    const popover = await openChip(user, 'Ansicht')
    await user.click(within(popover).getByRole('button', { name: 'Löschen' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Löschen' }))

    expect(views.onDelete).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    await waitFor(() => expect(button('Ansicht Woche')).toHaveFocus())
  })

  it('marks a modified view in the dock and in the row', () => {
    renderBar(controls({ selectedId: 'a', isModified: true }))
    expect(screen.getAllByRole('status').map((status) => status.textContent)).toContain('geändert')

    mockWideViewport()
    renderBar(controls({ selectedId: 'a', isModified: true }))
    expect(screen.getAllByRole('button', { name: 'Speichern' })).toHaveLength(2)
  })

  it('asks before another view replaces unsaved changes', async () => {
    const views = controls({ selectedId: 'a', isModified: true })
    const { user, inPopover } = await renderViews(views)

    await user.click(inPopover('Monat'))
    const cancelDialog = await screen.findByRole('alertdialog')
    await user.click(within(cancelDialog).getByRole('button', { name: 'Abbrechen' }))
    expect(views.onApply).not.toHaveBeenCalled()

    const popover = await openChip(user, 'Ansicht')
    await user.click(within(popover).getByRole('button', { name: 'Monat' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Verwerfen' }))

    expect(views.onApply).toHaveBeenCalledWith('b')
  })
})
