import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GridDateFilter, type GridDateFilterModel } from '../../components/ag-grid/GridDateFilter'
import { RelativeDateField } from '../../components/RelativeDateField'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'

vi.mock('ag-grid-react', () => ({ useGridFilter: vi.fn() }))

const commits: string[] = []

function Harness({ initial = '' }: { initial?: string }) {
  const [value, setValue] = useState(initial)
  return (
    <RelativeDateField
      label="Von"
      value={value}
      commitEmpty
      invalidDateText="Ungültiges Datum"
      onCommit={(next) => {
        commits.push(next)
        setValue(next)
      }}
    />
  )
}

const renderField = (initial?: string) =>
  render(
    <ChakraProviderAthlify>
      <Harness initial={initial} />
    </ChakraProviderAthlify>,
  )

beforeEach(() => {
  commits.length = 0
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 9, 10, 15))
})

afterEach(() => vi.useRealTimers())

describe('RelativeDateField', () => {
  it('commits an absolute date once it is complete', async () => {
    const user = userEvent.setup()
    renderField()

    await user.type(screen.getByRole('textbox', { name: 'Von' }), '12.02.2026')

    expect(commits.at(-1)).toBe('2026-02-12')
  })

  it('shows a stored relative date as an expression with a preview of today', () => {
    renderField('now-3d/d')

    expect(screen.getByRole('textbox', { name: 'Von' })).toHaveValue('now-3d/d')
    expect(screen.getByTitle('Heute: 07.10.2026')).toBeInTheDocument()
  })

  it('commits a relative expression as typed and not its resolved date', async () => {
    const user = userEvent.setup()
    renderField()

    await user.click(screen.getByRole('button', { name: 'Von: relatives Datum verwenden' }))
    await user.type(screen.getByRole('textbox', { name: 'Von' }), 'now-7d')

    expect(commits.at(-1)).toBe('now-7d')
    expect(screen.getByTitle('Heute: 03.10.2026')).toBeInTheDocument()
  })

  it('shows a translated error for an invalid expression and does not commit it', async () => {
    const user = userEvent.setup()
    renderField('now/d')

    const input = screen.getByRole('textbox', { name: 'Von' })
    await user.clear(input)
    await user.type(input, 'now-3x')

    expect(screen.getByText(/Ungültiger Ausdruck/)).toBeInTheDocument()
    expect(commits).not.toContain('now-3x')
    expect(commits.some((value) => value.startsWith('now-3'))).toBe(false)
  })

  it('pre-fills the nearest expression when switching to relative', async () => {
    const user = userEvent.setup()
    renderField('2026-10-07')

    await user.click(screen.getByRole('button', { name: 'Von: relatives Datum verwenden' }))

    expect(screen.getByRole('textbox', { name: 'Von' })).toHaveValue('now-3d/d')
    expect(commits.at(-1)).toBe('now-3d/d')
  })

  it('explains the syntax in a help popover in relative mode only', async () => {
    const user = userEvent.setup()
    renderField()

    expect(
      screen.queryByRole('button', { name: 'Hilfe zu relativen Daten' }),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Von: relatives Datum verwenden' }))
    await user.click(screen.getByRole('button', { name: 'Hilfe zu relativen Daten' }))

    expect(await screen.findByText(/Lokale Zeitzone/)).toBeInTheDocument()
  })

  it('switches back to the date it resolves to today', async () => {
    const user = userEvent.setup()
    renderField('now-3d/d')

    await user.click(screen.getByRole('button', { name: 'Von: festes Datum verwenden' }))

    expect(screen.getByRole('textbox', { name: 'Von' })).toHaveValue('07.10.2026')
    expect(commits.at(-1)).toBe('2026-10-07')
  })
})

describe('GridDateFilter', () => {
  function FilterHarness() {
    const [model, setModel] = useState<GridDateFilterModel | null>(null)
    return (
      <>
        <GridDateFilter model={model} onModelChange={setModel} namespace="events" />
        <output aria-label="model">{JSON.stringify(model)}</output>
      </>
    )
  }

  it('stores a relative date in the filter model as typed', async () => {
    const user = userEvent.setup()
    render(
      <ChakraProviderAthlify>
        <FilterHarness />
      </ChakraProviderAthlify>,
    )

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filterart' }), 'greaterThan')
    await user.click(screen.getByRole('button', { name: 'Datum: relatives Datum verwenden' }))
    await user.type(screen.getByRole('textbox', { name: 'Datum' }), 'now-30d/d')

    expect(JSON.parse(screen.getByLabelText('model').textContent!)).toEqual({
      type: 'greaterThan',
      filterType: 'date',
      dateFrom: 'now-30d/d',
    })
  })

  it('clears the model when no filter is chosen', async () => {
    const user = userEvent.setup()
    render(
      <ChakraProviderAthlify>
        <FilterHarness />
      </ChakraProviderAthlify>,
    )

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filterart' }), 'blank')
    expect(screen.getByLabelText('model')).toHaveTextContent('"type":"blank"')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filterart' }), 'none')

    expect(screen.getByLabelText('model')).toHaveTextContent('null')
  })
})
