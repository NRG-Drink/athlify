import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { SavedViewControls } from '../../components/saved-views/useSavedViews'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { ViewBar } from '../../components/view-bar/ViewBar'
import { clickInViewList, openChip, openViewList } from '../utils/viewBar'
import { mockWideViewport } from '../utils/mockViewport'

type View = { id: string; name: string }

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
    onDiscard: vi.fn(),
    switchQuestion: null,
    onSaveAndSwitch: vi.fn(async () => {}),
    onDiscardAndSwitch: vi.fn(),
    onStay: vi.fn(),
    onCreate: vi.fn(async () => true),
    onCopy: vi.fn(async () => true),
    onSave: vi.fn(async () => true),
    onDelete: vi.fn(async () => true),
    undo: null,
    onRename: vi.fn(async () => true),
    onUndo: vi.fn(async () => {}),
    onDismissUndo: vi.fn(),
    onReorder: vi.fn(async () => true),
    onRetry: vi.fn(),
    ...overrides,
  }
}

const chip = (value: string) => ({ value, isSet: false, content: () => <p>{`Inhalt ${value}`}</p> })

function renderBar(views: SavedViewControls<View>, extra?: ReactNode) {
  const user = userEvent.setup()
  const router = createMemoryRouter([
    {
      path: '/',
      element: (
        <ChakraProviderAthlify>
          <ViewBar
            views={views}
            period={chip('Alle')}
            filter={chip('Keine')}
            display={chip('9 Spalten')}
          />
          {extra}
        </ChakraProviderAthlify>
      ),
    },
  ])
  const result = render(<RouterProvider router={router} />)
  return { user, ...result }
}

const button = (name: string) => screen.getByRole('button', { name })

function segmentWidth(this: HTMLElement) {
  return this instanceof HTMLButtonElement ? 100 : 0
}

describe('ViewBar', () => {
  const segment = (name: string) =>
    within(screen.getByRole('group', { name: 'Ansichten' })).getByRole('button', { name })

  it('shows every view on its own line and names every chip with its value', () => {
    renderBar(controls({ selectedId: 'a' }))

    expect(segment('Woche')).toHaveAttribute('aria-pressed', 'true')
    expect(segment('Monat')).toHaveAttribute('aria-pressed', 'false')
    for (const name of ['Zeitraum Alle', 'Filter Keine', 'Darstellung 9 Spalten']) {
      expect(button(name)).toHaveAttribute('aria-haspopup', 'dialog')
    }
    expect(screen.queryByRole('button', { name: /^Ansicht / })).not.toBeInTheDocument()
  })

  it('saves once and switches with one click on a wide screen too', async () => {
    mockWideViewport()
    const views = controls({ selectedId: 'a', isModified: true })
    const { user } = renderBar(views)

    expect(screen.getAllByRole('button', { name: 'Speichern' })).toHaveLength(1)
    await user.click(segment('Monat'))

    expect(views.onApply).toHaveBeenCalledWith('b')
  })

  it('opens a chip, closes it with Escape and returns the focus to the chip', async () => {
    const { user } = renderBar(controls())

    const popover = await openChip(user, 'Filter')
    expect(within(popover).getByText('Inhalt Keine')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(button('Filter Keine')).toHaveFocus()
  })

  it('shows a view with one click', async () => {
    const views = controls({ selectedId: 'a' })
    const { user } = renderBar(views)

    await user.click(segment('Monat'))

    expect(views.onApply).toHaveBeenCalledWith('b')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('moves the views that do not fit under the arrow, but never the chosen one', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(250)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(segmentWidth)

    renderBar(
      controls({
        selectedId: 'c',
        items: [
          { id: 'a', name: 'Woche' },
          { id: 'b', name: 'Monat' },
          { id: 'c', name: 'Jahr' },
        ],
      }),
    )

    const line = screen.getByRole('group', { name: 'Ansichten' })
    expect(
      within(line)
        .getAllByRole('button')
        .map((view) => view.title),
    ).toEqual(['Woche', 'Jahr'])
    expect(button('+1, alle Ansichten')).toBeInTheDocument()
  })

  it('marks a modified view and saves or discards without asking', async () => {
    const views = controls({ selectedId: 'a', isModified: true })
    const { user } = renderBar(views)

    expect(segment('Woche, geändert')).toHaveAttribute('aria-pressed', 'true')
    await user.click(button('Speichern'))
    await user.click(button('Verwerfen'))

    expect(views.onSave).toHaveBeenCalled()
    expect(views.onDiscard).toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it.each([
    ['sheet', () => {}],
    ['popover', mockWideViewport],
  ])('closes only the name field on Escape during a rename in the %s', async (_, arrange) => {
    arrange()
    const { user } = renderBar(controls({ selectedId: 'a' }))
    await user.click(button('Alle Ansichten'))
    const panel = await screen.findByRole('dialog')
    const rename = within(panel).getByRole('button', { name: 'Umbenennen' })

    await user.click(rename)
    await user.keyboard('{Escape}')

    expect(within(panel).queryByRole('textbox')).not.toBeInTheDocument()
    expect(panel).toHaveAttribute('data-state', 'open')
    expect(rename).toHaveFocus()
  })

  it('offers no save or discard while the view is unchanged', () => {
    renderBar(controls({ selectedId: 'a' }))

    expect(screen.queryByRole('button', { name: 'Speichern' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Verwerfen' })).not.toBeInTheDocument()
  })

  it('names the loading state and keeps the chips usable', async () => {
    const { user } = renderBar(controls({ status: 'loading', items: [] }))

    expect(screen.getByText('Ansichten werden geladen …')).toBeInTheDocument()
    expect(button('Alle Ansichten')).toBeDisabled()
    expect(button('Neue Ansicht')).toBeDisabled()
    expect(await openChip(user, 'Zeitraum')).toBeInTheDocument()
  })

  it('shows why the views could not be loaded and offers a retry', async () => {
    const views = controls({ status: 'error', items: [] })
    const { user } = renderBar(views)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Die gespeicherten Ansichten konnten nicht geladen werden.',
    )
    await user.click(button('Erneut versuchen'))

    expect(views.onRetry).toHaveBeenCalled()
  })

  it('offers only "no view" without a chosen view', async () => {
    const { user } = renderBar(controls())

    const list = await openViewList(user)

    expect(within(list).getByRole('button', { name: 'Keine Ansicht' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    for (const name of ['Umbenennen', 'Kopieren', 'Löschen']) {
      expect(within(list).getByRole('button', { name })).toBeDisabled()
    }
  })

  it('copies, deletes and leaves the chosen view from the list', async () => {
    const views = controls({ selectedId: 'a' })
    const { user } = renderBar(views)

    for (const name of ['Kopieren', 'Löschen', 'Keine Ansicht']) {
      await clickInViewList(user, name)
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    }

    expect(views.onCopy).toHaveBeenCalled()
    expect(views.onDelete).toHaveBeenCalled()
    expect(views.onApply).toHaveBeenCalledWith('')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('blocks a new view while the page cannot be stored', () => {
    renderBar(controls({ canSave: false }))

    expect(button('Neue Ansicht')).toBeDisabled()
  })

  it('names a new view in the line, rejects a duplicate and leaves with Escape', async () => {
    const views = controls()
    const { user } = renderBar(views)

    await user.click(button('Neue Ansicht'))
    const name = screen.getByRole('textbox', { name: 'Name der Ansicht' })
    await user.type(name, 'woche{Enter}')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Eine Ansicht mit diesem Namen gibt es bereits.',
    )
    expect(views.onCreate).not.toHaveBeenCalled()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()

    await user.click(button('Neue Ansicht'))
    await user.type(screen.getByRole('textbox', { name: 'Name der Ansicht' }), ' Jahr {Enter}')

    expect(views.onCreate).toHaveBeenCalledWith('Jahr')
    await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument())
  })

  it('keeps the name when the view could not be created', async () => {
    const views = controls({ onCreate: vi.fn(async () => false) })
    const { user } = renderBar(views)

    await user.click(button('Neue Ansicht'))
    await user.type(screen.getByRole('textbox', { name: 'Name der Ansicht' }), 'Jahr{Enter}')

    expect(views.onCreate).toHaveBeenCalled()
    expect(screen.getByRole('textbox', { name: 'Name der Ansicht' })).toHaveValue('Jahr')
  })

  it('renames the chosen view inside the list', async () => {
    const views = controls({ selectedId: 'a' })
    const { user } = renderBar(views)

    await clickInViewList(user, 'Umbenennen')
    const name = screen.getByRole('textbox', { name: 'Name der Ansicht' })
    expect(name).toHaveValue('Woche')
    await user.clear(name)
    await user.type(name, 'Morgen{Enter}')

    expect(views.onRename).toHaveBeenCalledWith('Morgen')
  })

  it.each([
    ['switch', 'Woche', 'Änderungen an „Woche“ nicht gespeichert.'],
    ['switch', '', 'Die vorherigen Einstellungen wurden ersetzt.'],
    ['discard', 'Woche', 'Änderungen an „Woche“ verworfen.'],
    ['save', 'Woche', '„Woche“ gespeichert.'],
    ['delete', 'Woche', '„Woche“ gelöscht.'],
  ] as const)('offers to take back a %s of "%s"', async (kind, name, text) => {
    const views = controls({ undo: { kind, name } })
    const { user } = renderBar(views)

    expect(screen.getByText(text)).toHaveAttribute('role', 'status')
    await user.click(button('Rückgängig'))
    await user.click(button('Hinweis schliessen'))

    expect(views.onUndo).toHaveBeenCalled()
    expect(views.onDismissUndo).toHaveBeenCalled()
  })

  it.each([
    ['Speichern', 'onSaveAndSwitch'],
    ['Verwerfen', 'onDiscardAndSwitch'],
    ['Abbrechen', 'onStay'],
  ] as const)('asks before it leaves unsaved changes and takes "%s"', async (name, action) => {
    const views = controls({
      selectedId: 'a',
      isModified: true,
      switchQuestion: { name: 'Woche' },
    })
    const { user } = renderBar(views)

    const question = await screen.findByRole('alertdialog', { name: 'Ungespeicherte Änderungen' })
    expect(question).toHaveTextContent('Die Änderungen an „Woche“ vor dem Wechseln speichern?')
    await waitFor(() =>
      expect(within(question).getByRole('button', { name: 'Abbrechen' })).toHaveFocus(),
    )
    await user.click(within(question).getByRole('button', { name }))

    expect(views[action]).toHaveBeenCalled()
  })

  it('names the number key of each view in the list too', async () => {
    mockWideViewport()
    const { user } = renderBar(controls({ selectedId: 'a' }))

    const list = await openViewList(user)

    const row = within(list).getByRole('button', { name: 'Monat' })
    expect(row).toHaveAttribute('aria-keyshortcuts', '2')
  })

  describe('number keys', () => {
    it('show the view at that place and name the key on each view', async () => {
      const views = controls({ selectedId: 'a' })
      const { user } = renderBar(views)

      expect(segment('Monat')).toHaveAttribute('aria-keyshortcuts', '2')
      await user.keyboard('2')

      expect(views.onApply).toHaveBeenCalledExactlyOnceWith('b')
    })

    it.each([
      ['the chosen view', '1', {}],
      ['a place without a view', '3', {}],
      ['a modifier', '{Control>}2{/Control}', {}],
      ['loading views', '2', { status: 'loading' as const }],
      ['a running change', '2', { isSaving: true }],
    ])('do nothing for %s', async (_, keys, overrides) => {
      const views = controls({ selectedId: 'a', ...overrides })
      const { user } = renderBar(views)

      await user.keyboard(keys)

      expect(views.onApply).not.toHaveBeenCalled()
    })

    it.each([
      ['a text field', <input aria-label="Ziel" />],
      [
        'a table',
        <div role="grid">
          <button aria-label="Ziel" />
        </div>,
      ],
      [
        'a dialog',
        <div role="dialog">
          <button aria-label="Ziel" />
        </div>,
      ],
    ])('do nothing while the focus is in %s', async (_, element) => {
      const views = controls()
      const { user } = renderBar(views, element)

      screen.getByLabelText('Ziel').focus()
      await user.keyboard('2')

      expect(views.onApply).not.toHaveBeenCalled()
    })

    it('work after a checkbox of the page was ticked', async () => {
      const views = controls()
      const { user } = renderBar(views, <input type="checkbox" aria-label="Ziel" />)

      await user.click(screen.getByLabelText('Ziel'))
      await user.keyboard('2')

      expect(views.onApply).toHaveBeenCalledWith('b')
    })

    it('stay off once the user switched them off', async () => {
      const views = controls()
      const first = renderBar(views)
      const list = await openViewList(first.user)
      await first.user.click(
        within(list).getByRole('checkbox', { name: 'Schnellwechsel mit Tasten 1–9' }),
      )
      await first.user.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      await first.user.keyboard('2')
      first.unmount()

      const { user } = renderBar(views)
      await user.keyboard('2')

      expect(views.onApply).not.toHaveBeenCalled()
      expect(segment('Monat')).not.toHaveAttribute('aria-keyshortcuts')
    })
  })

  describe('own order', () => {
    const items = [
      { id: 'a', name: 'Woche' },
      { id: 'b', name: 'Monat' },
      { id: 'c', name: 'Jahr' },
    ]

    const openRows = async () => {
      const views = controls({ items })
      const { user } = renderBar(views)
      const list = await openViewList(user)
      const handle = (name: string) =>
        within(list).getByRole('button', { name: `„${name}“ verschieben` })
      return { views, user, list, handle }
    }

    it('moves a view with the arrow keys on its handle', async () => {
      const { views, user, handle } = await openRows()

      handle('Monat').focus()
      await user.keyboard('{ArrowUp}')
      await user.keyboard('{ArrowDown}')

      expect(vi.mocked(views.onReorder).mock.calls).toEqual([[['b', 'a', 'c']], [['a', 'c', 'b']]])
    })

    it('does not move the first view up or the last one down', async () => {
      const { views, user, handle } = await openRows()

      handle('Woche').focus()
      await user.keyboard('{ArrowUp}')
      handle('Jahr').focus()
      await user.keyboard('{ArrowDown}')

      expect(views.onReorder).not.toHaveBeenCalled()
    })

    const layRowsOut = (list: HTMLElement) =>
      list.querySelectorAll<HTMLElement>('[data-view-row]').forEach((row, index) => {
        vi.spyOn(row, 'getBoundingClientRect').mockReturnValue({
          top: index * 40,
          height: 40,
        } as DOMRect)
      })

    it('stores the order once a dragged row is dropped', async () => {
      const { views, list, handle } = await openRows()
      layRowsOut(list)

      fireEvent.pointerDown(handle('Jahr'), { button: 0 })
      fireEvent.pointerMove(window, { clientY: 5 })
      expect(views.onReorder).not.toHaveBeenCalled()
      fireEvent.pointerUp(window)

      expect(views.onReorder).toHaveBeenCalledExactlyOnceWith(['c', 'a', 'b'])
    })

    it('stores nothing when the drag is cancelled', async () => {
      const { views, list, handle } = await openRows()
      layRowsOut(list)

      fireEvent.pointerDown(handle('Jahr'), { button: 0 })
      fireEvent.pointerMove(window, { clientY: 5 })
      fireEvent.pointerCancel(window)

      expect(views.onReorder).not.toHaveBeenCalled()
    })

    it('shows why a new order was not stored', () => {
      renderBar(controls({ changeError: 'reorder' }))

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Die neue Reihenfolge konnte nicht gespeichert werden.',
      )
    })
  })
})
