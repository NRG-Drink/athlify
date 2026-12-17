import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TagChips } from '../../components/TagChips'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

const tags = [
  { id: '1', name: 'Gravel' },
  { id: '2', name: 'Alltag' },
  { id: '3', name: 'Winter' },
]

const renderChips = (props: Parameters<typeof TagChips>[0]) =>
  render(
    <ChakraProviderAthlify>
      <TagChips {...props} />
    </ChakraProviderAthlify>,
  )

describe('TagChips', () => {
  it('shows the chips up to the limit and counts the rest', () => {
    renderChips({ tags, limit: 2 })

    expect(screen.getByText('Gravel')).toBeVisible()
    expect(screen.getByText('Alltag')).toBeVisible()
    expect(screen.queryByText('Winter')).not.toBeInTheDocument()
    expect(screen.getByText('+1')).toBeVisible()
    expect(screen.getByLabelText('1 weitere: Winter')).toHaveTextContent('+1')
  })

  it('opens a popover with the hidden chips when the overflow is clicked and closes it on Escape', async () => {
    renderChips({ tags, limit: 1 })
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: '2 weitere: Alltag, Winter' }))

    const popover = await screen.findByRole('dialog', { name: '2 weitere' })
    expect(within(popover).getByText('Alltag')).toBeVisible()
    expect(within(popover).getByText('Winter')).toBeVisible()
    expect(within(popover).queryByText('Gravel')).not.toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('opens the popover with the keyboard', async () => {
    renderChips({ tags, limit: 1 })
    const user = userEvent.setup()

    await user.tab()
    await user.keyboard('{Enter}')

    expect(await screen.findByRole('dialog', { name: '2 weitere' })).toBeVisible()
  })

  describe('in a measured column', () => {
    const more = [...tags, { id: '4', name: 'Regen' }]
    let columnWidth = 200
    let resize: () => void = () => {}

    beforeEach(() => {
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => columnWidth)
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(60)
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: () => void) {
            resize = callback
          }
          observe() {}
          unobserve() {}
          disconnect() {}
        },
      )
    })

    afterEach(() => {
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
    })

    it('shows the chips that fit next to the overflow and folds the rest', () => {
      columnWidth = 200
      renderChips({ tags: more, limit: 2 })

      expect(screen.getByText('Gravel')).toBeVisible()
      expect(screen.getByText('Alltag')).toBeVisible()
      expect(screen.getByText('Winter')).not.toBeVisible()
      expect(screen.getByText('+2')).toBeVisible()
    })

    it('folds more chips into the overflow when the column gets narrower', () => {
      columnWidth = 200
      renderChips({ tags: more, limit: 2 })
      expect(screen.getByText('Alltag')).toBeVisible()

      columnWidth = 130
      act(() => resize())

      expect(screen.getByText('Gravel')).toBeVisible()
      expect(screen.getByText('Alltag')).not.toBeVisible()
      expect(screen.getByText('+3')).toBeVisible()
    })

    it('keeps the overflow visible when one chip alone is too wide', () => {
      columnWidth = 70
      renderChips({ tags: more, limit: 2 })

      expect(screen.getByText('Gravel')).toBeVisible()
      expect(screen.getByText('+3')).toBeVisible()
    })
  })

  it('shows every tag without a limit', () => {
    renderChips({ tags })

    expect(screen.getByText('Winter')).toBeVisible()
    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument()
  })

  it('shows nothing without tags', () => {
    renderChips({ tags: [] })

    expect(screen.queryByText(/./, { ignore: 'script, style' })).not.toBeInTheDocument()
  })
})
