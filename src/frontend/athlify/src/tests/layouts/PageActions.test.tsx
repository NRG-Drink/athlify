import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { PageActions } from '../../layouts/PageActions'
import { PageActionsProvider } from '../../layouts/PageActionsProvider'
import { PageActionsTarget } from '../../layouts/PageActionsTarget'

function Counter() {
  const [count, setCount] = useState(0)
  return <button onClick={() => setCount(count + 1)}>{`Gedrückt ${count}`}</button>
}

function Layout() {
  const [place, setPlace] = useState<'none' | 'header' | 'bar'>('none')
  return (
    <PageActionsProvider>
      {(['none', 'header', 'bar'] as const).map((next) => (
        <button key={next} onClick={() => setPlace(next)}>
          {next}
        </button>
      ))}
      {place !== 'none' && (
        <section aria-label={place} key={place}>
          <PageActionsTarget slot="header" />
        </section>
      )}
      <main>
        <PageActions slot="header">
          <Counter />
        </PageActions>
      </main>
    </PageActionsProvider>
  )
}

describe('PageActions', () => {
  it('stays in place without a layout around it', () => {
    render(
      <main>
        <PageActions slot="primary">
          <button>Neu</button>
        </PageActions>
      </main>,
    )

    expect(within(screen.getByRole('main')).getByRole('button', { name: 'Neu' })).toBeVisible()
  })

  it('moves to the target of its slot and keeps its state on the way', async () => {
    const user = userEvent.setup()
    render(
      <ChakraProviderAthlify>
        <Layout />
      </ChakraProviderAthlify>,
    )
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Gedrückt 0' }))

    for (const place of ['header', 'bar']) {
      await user.click(screen.getByRole('button', { name: place }))
      const target = screen.getByRole('region', { name: place })
      expect(within(target).getByRole('button', { name: 'Gedrückt 1' })).toBeVisible()
    }

    await user.click(screen.getByRole('button', { name: 'none' }))
    expect(
      within(screen.getByRole('main')).getByRole('button', { name: 'Gedrückt 1' }),
    ).toBeVisible()
  })
})
