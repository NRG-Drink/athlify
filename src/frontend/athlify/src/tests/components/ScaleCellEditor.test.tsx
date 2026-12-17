import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ScaleCellEditor } from '../../components/ag-grid/ScaleCellEditor'
import { ScaleChip } from '../../components/ag-grid/ScaleChip'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

type Props = ComponentProps<typeof ScaleCellEditor>

function renderEditor(value: number | string | null, max = 10) {
  const onValueChange = vi.fn()
  const props = {
    value,
    onValueChange,
    label: 'Anstrengung',
    min: 1,
    max,
    describe: (step: number) => `Stufe ${step}`,
    emojiOf: () => '🙂',
    emptyText: 'Nicht gesetzt',
  } as unknown as Props
  render(
    <ChakraProviderAthlify>
      <ScaleCellEditor {...props} />
    </ChakraProviderAthlify>,
  )
  return { onValueChange, user: userEvent.setup(), slider: () => screen.getByRole('slider', { name: 'Anstrengung' }) }
}

describe('ScaleCellEditor', () => {
  it('names the slider and describes its value in words', () => {
    const { slider } = renderEditor(4)

    expect(slider()).toHaveFocus()
    expect(slider()).toHaveAttribute('aria-valuenow', '4')
    expect(slider()).toHaveAttribute('aria-valuetext', 'Stufe 4')
    expect(slider()).toHaveAttribute('aria-valuemin', '1')
    expect(slider()).toHaveAttribute('aria-valuemax', '10')
  })

  it('shows that nothing is set', () => {
    const { slider } = renderEditor(null)

    expect(slider()).not.toHaveAttribute('aria-valuenow')
    expect(slider()).toHaveAttribute('aria-valuetext', 'Nicht gesetzt')
  })

  it('moves with the arrow keys and stays inside the scale', async () => {
    const { user, onValueChange } = renderEditor(2)

    await user.keyboard('{ArrowRight}')
    expect(onValueChange).toHaveBeenLastCalledWith('3')
    await user.keyboard('{ArrowUp}')
    expect(onValueChange).toHaveBeenLastCalledWith('4')
    await user.keyboard('{ArrowLeft}{ArrowDown}{ArrowDown}{ArrowDown}')
    expect(onValueChange).toHaveBeenLastCalledWith('1')
  })

  it('starts at the lowest step when nothing is set', async () => {
    const { user, onValueChange } = renderEditor(null)

    await user.keyboard('{ArrowRight}')

    expect(onValueChange).toHaveBeenLastCalledWith('1')
  })

  it('jumps to the ends with Home and End', async () => {
    const { user, onValueChange } = renderEditor(5)

    await user.keyboard('{End}')
    expect(onValueChange).toHaveBeenLastCalledWith('10')
    await user.keyboard('{Home}')
    expect(onValueChange).toHaveBeenLastCalledWith('1')
  })

  it('sets the value from digits, with 1 and 0 making 10', async () => {
    const { user, onValueChange } = renderEditor(null)

    await user.keyboard('7')
    expect(onValueChange).toHaveBeenLastCalledWith('7')
    await user.keyboard('1')
    await user.keyboard('0')
    expect(onValueChange).toHaveBeenLastCalledWith('10')
  })

  it('ignores a digit outside a short scale', async () => {
    const { user, onValueChange } = renderEditor(null, 5)

    await user.keyboard('9')

    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('clears with Delete', async () => {
    const { user, onValueChange, slider } = renderEditor(3)

    await user.keyboard('{Delete}')

    expect(onValueChange).toHaveBeenLastCalledWith('')
    expect(slider()).toHaveAttribute('aria-valuetext', 'Nicht gesetzt')
  })

  it('previews the step under the mouse without choosing it', async () => {
    const { user, onValueChange, slider } = renderEditor(2)
    const step = slider().querySelector('[data-step="5"]')!

    await user.hover(step)
    expect(slider()).toHaveTextContent('5 · Stufe 5')
    expect(slider()).toHaveAttribute('aria-valuenow', '2')

    await user.unhover(step)
    expect(slider()).toHaveTextContent('2 · Stufe 2')
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('leaves Enter, Tab and Escape to the grid', () => {
    const { slider } = renderEditor(3)
    const stop = vi.fn()

    for (const key of ['Enter', 'Tab', 'Escape']) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true })
      event.stopPropagation = stop
      slider().dispatchEvent(event)
    }

    expect(stop).not.toHaveBeenCalled()
  })
})

describe('ScaleChip', () => {
  it('names the value in words for assistive technology', () => {
    render(
      <ChakraProviderAthlify>
        <ScaleChip value={4} label="Gut" emoji="🙂" />
      </ChakraProviderAthlify>,
    )

    expect(screen.getByRole('img', { name: 'Gut (4)' })).toHaveAttribute('title', 'Gut')
  })
})
