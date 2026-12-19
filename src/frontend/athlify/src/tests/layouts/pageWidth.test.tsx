import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, test } from 'vitest'
import { FullWidthBleed } from '../../components/ag-grid/FullWidthBleed'
import { GridToolbar } from '../../components/ag-grid/GridToolbar'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { PageWidthProvider } from '../../layouts/PageWidthProvider'
import {
  PAGE_WIDTH_STORAGE_KEY,
  parsePageWidthPreferences,
} from '../../layouts/pageWidthPreferences'

function renderToolbar(namespace: string) {
  return render(
    <ChakraProviderAthlify>
      <PageWidthProvider>
        <FullWidthBleed page={namespace}>
          <p>Tabelle</p>
        </FullWidthBleed>
        <GridToolbar
          namespace={namespace}
          columnIds={[]}
          resultCount={null}
          isCreating={false}
          visibleColumns={[]}
          onCreate={() => undefined}
          onColumnVisibleChange={() => undefined}
        />
      </PageWidthProvider>
    </ChakraProviderAthlify>,
  )
}

const tableWidth = () => screen.getByText('Tabelle').parentElement

const toggle = () => screen.getByRole('button', { name: 'Volle Bildschirmbreite' })

describe('parsePageWidthPreferences', () => {
  test('reads the boolean entries and ignores everything else', () => {
    expect(
      parsePageWidthPreferences('{"activities":true,"events":false,"bodyStats":"yes"}'),
    ).toEqual({ activities: true, events: false })
  })

  test.each([null, '', 'nope', '[]', '"text"', 'null'])('falls back to empty for %s', (raw) => {
    expect(parsePageWidthPreferences(raw)).toEqual({})
  })
})

describe('full width toggle', () => {
  beforeEach(() => window.localStorage.clear())

  test('starts with the limited width and an unpressed toggle', () => {
    renderToolbar('activities')
    expect(tableWidth()).toHaveAttribute('data-full-width', 'false')
    expect(toggle()).toHaveAttribute('aria-pressed', 'false')
  })

  test('switches to the full width and back', async () => {
    const user = userEvent.setup()
    renderToolbar('activities')

    await user.click(toggle())
    expect(tableWidth()).toHaveAttribute('data-full-width', 'true')
    expect(toggle()).toHaveAttribute('aria-pressed', 'true')

    await user.click(toggle())
    expect(tableWidth()).toHaveAttribute('data-full-width', 'false')
    expect(toggle()).toHaveAttribute('aria-pressed', 'false')
  })

  test('keeps the choice after a reload', async () => {
    const user = userEvent.setup()
    const first = renderToolbar('activities')
    await user.click(toggle())
    expect(JSON.parse(window.localStorage.getItem(PAGE_WIDTH_STORAGE_KEY) ?? '{}')).toEqual({
      activities: true,
    })
    first.unmount()

    renderToolbar('activities')
    expect(tableWidth()).toHaveAttribute('data-full-width', 'true')
    expect(toggle()).toHaveAttribute('aria-pressed', 'true')
  })

  test('remembers the choice per page', () => {
    window.localStorage.setItem(PAGE_WIDTH_STORAGE_KEY, JSON.stringify({ activities: true }))
    renderToolbar('events')
    expect(tableWidth()).toHaveAttribute('data-full-width', 'false')
    expect(toggle()).toHaveAttribute('aria-pressed', 'false')
  })
})
