import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { startTransition, Suspense, use, useState } from 'react'
import { describe, expect, it } from 'vitest'
import type { SavedViewControls } from '../../components/saved-views/useSavedViews'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { ViewLine } from '../../components/view-bar/view-line/ViewLine'
import { clickInViewList } from '../utils/viewBar'

type View = { id: string; name: string }

const items: View[] = [
  { id: 'a', name: 'Woche' },
  { id: 'b', name: 'Monat' },
]

/** A page whose new view stays unrendered until `finish`, as a heavy render does. */
function createSlowPage() {
  let resolve = () => {}
  const loaded = new Promise<void>((done) => {
    resolve = done
  })

  function Content({ viewId }: { viewId: string }) {
    if (viewId === 'b') use(loaded)
    return <p>Seite {viewId}</p>
  }

  function Page({ changed = false }: { changed?: boolean }) {
    const [selectedId, setSelectedId] = useState('a')
    const [wanted, setWanted] = useState<string>()
    const apply = (id: string) => startTransition(() => setSelectedId(id))
    const views: SavedViewControls<View> = {
      items,
      selectedId,
      isModified: changed && selectedId === 'a',
      status: 'ready',
      isSaving: false,
      changeError: null,
      notice: null,
      canSave: true,
      onApply: (id) => (changed ? setWanted(id) : apply(id)),
      onDiscard: () => {},
      switchQuestion: wanted ? { id: wanted, name: 'Woche' } : null,
      onSaveAndSwitch: async () => {},
      onDiscardAndSwitch: () => {
        setWanted(undefined)
        apply(wanted!)
      },
      onStay: () => setWanted(undefined),
      onCreate: async () => true,
      onCopy: async () => true,
      onSave: async () => true,
      onDelete: async () => true,
      undo: null,
      onRename: async () => true,
      onUndo: async () => {},
      onDismissUndo: () => {},
      onReorder: async () => true,
      onRecolor: async () => true,
      onRetry: () => {},
    }
    return (
      <ChakraProviderAthlify>
        <ViewLine views={views} />
        <Suspense>
          <Content viewId={selectedId} />
        </Suspense>
      </ChakraProviderAthlify>
    )
  }

  const finish = () => act(async () => resolve())

  return { Page, finish }
}

const segment = (name: string | RegExp) =>
  within(screen.getByRole('group', { name: 'Ansichten' })).getByRole('button', { name })

const expectHighlighted = () => {
  expect(segment('Monat')).toHaveAttribute('aria-pressed', 'true')
  expect(segment(/^Woche/)).toHaveAttribute('aria-pressed', 'false')
}

describe('ViewLine while a view is applied', () => {
  /** `userEvent` acts synchronously, where a suspended render is never retried. */
  const press = (event: () => boolean) =>
    act(async () => {
      event()
    })

  it.each([
    ['a click', () => press(() => fireEvent.click(segment('Monat')))],
    [
      'its number key',
      () =>
        press(() => fireEvent.keyDown(window, { code: 'Digit2', altKey: true, shiftKey: true })),
    ],
    ['the list', () => clickInViewList(userEvent.setup(), 'Monat')],
  ])('highlights the view chosen by %s before the page shows it', async (_, choose) => {
    const { Page, finish } = createSlowPage()
    render(<Page />)

    await choose()

    expectHighlighted()
    expect(screen.getByText('Seite a')).toBeInTheDocument()

    await finish()
    expect(await screen.findByText('Seite b')).toBeInTheDocument()
    expectHighlighted()
  })

  it('highlights the asked view as soon as the changes are discarded', async () => {
    const user = userEvent.setup()
    const { Page, finish } = createSlowPage()
    render(<Page changed />)

    await user.click(segment('Monat'))
    const question = await screen.findByRole('alertdialog')
    expect(screen.getByText('Seite a')).toBeInTheDocument()
    await user.click(within(question).getByRole('button', { name: 'Verwerfen' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expectHighlighted()
    expect(screen.queryByText('geändert')).not.toBeInTheDocument()
    expect(screen.getByText('Seite a')).toBeInTheDocument()

    await finish()
    expect(await screen.findByText('Seite b')).toBeInTheDocument()
  })

  it('keeps the highlight when it asks about unsaved changes first', async () => {
    const user = userEvent.setup()
    const { Page } = createSlowPage()
    render(<Page changed />)

    await user.click(segment('Monat'))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Abbrechen' }),
    )

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(segment('Woche, geändert')).toHaveAttribute('aria-pressed', 'true')
    expect(segment('Monat')).toHaveAttribute('aria-pressed', 'false')
  })
})
