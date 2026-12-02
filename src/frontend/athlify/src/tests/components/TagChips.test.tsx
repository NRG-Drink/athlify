import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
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
    expect(screen.getByTitle('Gravel, Alltag, Winter')).toBeInTheDocument()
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
