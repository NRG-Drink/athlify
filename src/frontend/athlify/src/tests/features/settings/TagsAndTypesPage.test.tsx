import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TagsAndTypesPage } from '../../../features/settings/tags-and-types/TagsAndTypesPage'
import { renderWithRelay, type Handler } from '../../utils/relay'

const PAGE = 'TagsAndTypesPageQuery'
const usage = { activityCount: 0, bicycleCount: 0, gadgetCount: 0, eventCount: 0 }

const lists = {
  data: {
    activityTypes: {
      nodes: [
        { id: 'type-road', name: 'Strasse', color: 'BLUE', activityCount: 3 },
        { id: 'type-indoor', name: 'Rolle', color: 'PURPLE', activityCount: 0 },
      ],
    },
    eventTypes: {
      nodes: [
        { id: 'event-type-crash', name: 'Sturz', color: 'ORANGE', eventCount: 2 },
        { id: 'event-type-goal', name: 'Ziel', color: 'BLUE', eventCount: 0 },
      ],
    },
    tags: {
      nodes: [
        {
          id: 'tag-used',
          name: 'Pendeln',
          color: null,
          usage: { ...usage, activityCount: 2, bicycleCount: 1 },
        },
        { id: 'tag-unused', name: 'Urlaub', color: 'RED', usage },
      ],
    },
  },
}

function page(operations: Record<string, unknown> = {}) {
  const handler: Handler = (operation) => (operation === PAGE ? lists : operations[operation])
  return renderWithRelay(<TagsAndTypesPage />, handler, { path: '/', routePath: '/' })
}

describe('TagsAndTypesPage', () => {
  it('lists types and tags without usage counts', async () => {
    page()

    expect(await screen.findByText('Strasse')).toBeInTheDocument()
    expect(screen.getByText('Pendeln')).toBeInTheDocument()
    expect(screen.queryByText(/Aktivitäten$|Fahrrad|Nicht verwendet/)).not.toBeInTheDocument()
  })

  it('deletes an unused tag without asking', async () => {
    const DELETE = 'useTagsAndTypesMutationsDeleteTagMutation'
    const { user, calls } = page({ [DELETE]: { data: { deleteTag: true } } })

    await user.click(await screen.findByRole('button', { name: 'Urlaub löschen' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(calls(DELETE)).toEqual([{ id: 'tag-unused' }])
    await waitFor(() => expect(calls(PAGE)).toHaveLength(2))
  })

  it('asks before deleting a used type and says what happens to its activities', async () => {
    const DELETE = 'useTagsAndTypesMutationsDeleteTypeMutation'
    const { user, calls } = page({ [DELETE]: { data: { deleteActivityType: true } } })

    await user.click(await screen.findByRole('button', { name: 'Strasse löschen' }))
    const dialog = await screen.findByRole('alertdialog')

    expect(dialog).toHaveTextContent('Verwendet in: 3 Aktivitäten.')
    expect(dialog).toHaveTextContent('haben danach keinen Typ')
    expect(calls(DELETE)).toHaveLength(0)
    await user.click(within(dialog).getByRole('button', { name: 'Löschen' }))
    expect(calls(DELETE)).toEqual([{ id: 'type-road' }])
  })

  it('asks before deleting a used event type and says what happens to its events', async () => {
    const DELETE = 'useTagsAndTypesMutationsDeleteEventTypeMutation'
    const { user, calls } = page({ [DELETE]: { data: { deleteEventType: true } } })

    await user.click(await screen.findByRole('button', { name: 'Sturz löschen' }))
    const dialog = await screen.findByRole('alertdialog')

    expect(dialog).toHaveTextContent('Verwendet in: 2 Events.')
    expect(dialog).toHaveTextContent('haben danach keinen Typ')
    await user.click(within(dialog).getByRole('button', { name: 'Löschen' }))
    expect(calls(DELETE)).toEqual([{ id: 'event-type-crash' }])
  })

  it('saves the colour of an event type, which has no automatic one', async () => {
    const UPDATE = 'useTagsAndTypesMutationsUpdateEventTypeMutation'
    const { user, calls } = page({
      [UPDATE]: {
        data: { updateEventType: { id: 'event-type-goal', name: 'Ziel', color: 'GREEN' } },
      },
    })

    await user.click(await screen.findByRole('button', { name: 'Farbe von Ziel wählen' }))
    const green = await screen.findByRole('button', { name: 'Grün' })

    expect(screen.queryByRole('button', { name: 'Automatisch' })).not.toBeInTheDocument()
    await user.click(green)
    expect(calls(UPDATE)).toEqual([
      { id: 'event-type-goal', input: { name: 'Ziel', color: 'GREEN' } },
    ])
  })

  it('saves the colour of an activity type, which has no automatic one', async () => {
    const UPDATE = 'useTagsAndTypesMutationsUpdateTypeMutation'
    const { user, calls } = page({
      [UPDATE]: {
        data: { updateActivityType: { id: 'type-road', name: 'Strasse', color: 'GREEN' } },
      },
    })

    await user.click(await screen.findByRole('button', { name: 'Farbe von Strasse wählen' }))
    const green = await screen.findByRole('button', { name: 'Grün' })

    expect(screen.queryByRole('button', { name: 'Automatisch' })).not.toBeInTheDocument()
    await user.click(green)
    expect(calls(UPDATE)).toEqual([{ id: 'type-road', input: { name: 'Strasse', color: 'GREEN' } }])
  })

  it('says everywhere a tag is used before deleting it', async () => {
    const { user } = page()

    await user.click(await screen.findByRole('button', { name: 'Pendeln löschen' }))

    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'Verwendet in: 2 Aktivitäten und 1 Fahrrad.',
    )
  })

  it.each([
    ['Blau', 'BLUE'],
    ['Automatisch', null],
  ])('saves the colour %s of a tag and keeps its name', async (choice, color) => {
    const UPDATE = 'useTagsAndTypesMutationsUpdateTagMutation'
    const { user, calls } = page({
      [UPDATE]: { data: { updateTag: { id: 'tag-unused', name: 'Urlaub', color } } },
    })

    await user.click(await screen.findByRole('button', { name: 'Farbe von Urlaub wählen' }))
    await user.click(await screen.findByRole('button', { name: choice }))

    expect(calls(UPDATE)).toEqual([{ id: 'tag-unused', input: { name: 'Urlaub', color } }])
  })

  it('says that a new name is taken and keeps the text', async () => {
    const CREATE = 'useTagsAndTypesMutationsCreateTagMutation'
    const { user, calls } = page({
      [CREATE]: {
        data: null,
        errors: [
          { message: 'server text', extensions: { code: 'VALIDATION', rule: 'NAME_TAKEN' } },
        ],
      },
    })
    const input = await screen.findByRole('textbox', { name: 'Neuer Tag' })

    await user.type(input, ' pendeln {Enter}')

    expect(calls(CREATE)).toEqual([{ input: { name: 'pendeln' } }])
    expect(await screen.findByText('Diesen Namen gibt es schon.')).toBeInTheDocument()
    expect(input).toHaveValue(' pendeln ')
  })
})
