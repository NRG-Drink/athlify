import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SavedViewPicker } from '../../components/saved-views/SavedViewPicker'
import type { SavedViewTexts } from '../../components/saved-views/savedViewTexts'
import type { SavedViewControls } from '../../components/saved-views/useSavedViews'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

type View = { id: string; name: string }

const texts: SavedViewTexts = {
  select: 'Ansichten',
  choose: 'Ansicht auswählen',
  loading: 'Ansichten werden geladen …',
  saveCurrent: 'Ansicht speichern',
  name: 'Name der Ansicht',
  duplicateName: 'Name existiert bereits.',
  save: 'Speichern',
  delete: 'Ansicht löschen',
  loadFailed: 'Laden fehlgeschlagen.',
  saveFailed: 'Speichern fehlgeschlagen.',
  deleteFailed: 'Löschen fehlgeschlagen.',
  limitReached: 'Zu viele Ansichten.',
}

function controls(overrides: Partial<SavedViewControls<View>> = {}): SavedViewControls<View> {
  return {
    items: [{ id: 'a', name: 'Woche' }],
    selectedId: '',
    status: 'ready',
    isSaving: false,
    changeError: null,
    canSave: true,
    onApply: vi.fn(),
    onSave: vi.fn(async () => true),
    onDelete: vi.fn(async () => true),
    onRetry: vi.fn(),
    ...overrides,
  }
}

function renderPicker(views: SavedViewControls<View>, saveBlocked = false) {
  const user = userEvent.setup()
  render(
    <ChakraProviderAthlify>
      <SavedViewPicker views={views} texts={texts} saveBlocked={saveBlocked} />
    </ChakraProviderAthlify>,
  )
  return user
}

async function openSave(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Ansicht speichern' }))
  return screen.findByRole('textbox', { name: 'Name der Ansicht' })
}

describe('SavedViewPicker', () => {
  it('disables the select and names the loading state while the views load', () => {
    renderPicker(controls({ status: 'loading', items: [] }))

    expect(screen.getByRole('combobox', { name: 'Ansichten' })).toBeDisabled()
    expect(screen.getByRole('option', { name: 'Ansichten werden geladen …' })).toBeInTheDocument()
  })

  it('applies the chosen view and the placeholder', async () => {
    const views = controls({ selectedId: 'a' })
    const user = renderPicker(views)

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Ansichten' }),
      'Ansicht auswählen',
    )

    expect(views.onApply).toHaveBeenCalledWith('')
  })

  it('deletes only a selected view', async () => {
    const unselected = controls()
    const { unmount } = render(
      <ChakraProviderAthlify>
        <SavedViewPicker views={unselected} texts={texts} />
      </ChakraProviderAthlify>,
    )
    expect(screen.getByRole('button', { name: 'Ansicht löschen' })).toBeDisabled()
    unmount()

    const selected = controls({ selectedId: 'a' })
    const user = renderPicker(selected)
    await user.click(screen.getByRole('button', { name: 'Ansicht löschen' }))

    expect(selected.onDelete).toHaveBeenCalled()
  })

  it('rejects a duplicate name and a blocked save', async () => {
    const user = renderPicker(controls(), true)
    const name = await openSave(user)

    await user.type(name, 'woche')
    expect(screen.getByRole('alert')).toHaveTextContent('Name existiert bereits.')
    expect(screen.getByRole('button', { name: 'Speichern' })).toBeDisabled()

    await user.clear(name)
    await user.type(name, 'Monat')
    expect(screen.getByRole('button', { name: 'Speichern' })).toBeDisabled()
  })

  it('closes the popover after a successful save and keeps it open after a failed one', async () => {
    const onSave = vi.fn(async () => false)
    const views = controls({ onSave })
    const user = renderPicker(views)
    const name = await openSave(user)
    await user.type(name, 'Monat')

    await user.click(screen.getByRole('button', { name: 'Speichern' }))
    expect(onSave).toHaveBeenCalledWith('Monat')
    expect(screen.getByRole('textbox', { name: 'Name der Ansicht' })).toHaveValue('Monat')

    onSave.mockResolvedValue(true)
    await user.click(screen.getByRole('button', { name: 'Speichern' }))
    await waitFor(() =>
      expect(screen.queryByRole('textbox', { name: 'Name der Ansicht' })).not.toBeInTheDocument(),
    )
  })
})
