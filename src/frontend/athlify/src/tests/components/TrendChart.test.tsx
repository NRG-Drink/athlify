import { fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ACTIVE_BUCKET_CLASS,
  TrendChart,
  type TrendBucket,
  type TrendSeries,
} from '../../components/TrendChart'
import { ChakraProviderAthlify } from '../../components/ui/ChakraProviderAthlify'
import { mockGridViewport } from '../utils/gridViewport'

const buckets: TrendBucket[] = ['KW 1', 'KW 2', 'KW 3', 'KW 4'].map((label, index) => ({
  key: `2026-01-0${index + 1}`,
  label,
}))

const series: TrendSeries[] = [
  {
    key: 'distance',
    label: 'Distanz',
    unit: 'km',
    decimals: 0,
    color: 'red',
    kind: 'bar',
    values: new Map(buckets.map((bucket, index) => [bucket.key, (index + 1) * 10])),
  },
]

type ChartProps = Partial<React.ComponentProps<typeof TrendChart>>

const chart = (props: ChartProps) => (
  <ChakraProviderAthlify>
    <TrendChart
      buckets={buckets}
      series={series}
      markers={[]}
      summary="Distanz"
      emptyMessage="Keine Daten"
      height={300}
      {...props}
    />
  </ChakraProviderAthlify>
)

/** The plot spans x = 44 (after the y-axis) to x = 792 of the 800 px wide chart. */
const bucketX = (index: number) => 44 + ((792 - 44) / buckets.length) * (index + 0.5)

const surface = () => document.querySelector('.recharts-wrapper') as HTMLElement

const tooltipText = () => document.querySelector(`.${ACTIVE_BUCKET_CLASS}`)?.textContent ?? ''

describe('TrendChart', () => {
  afterEach(() => vi.unstubAllGlobals())
  beforeEach(() => mockGridViewport())

  it('shows the tooltip of the bucket hovered elsewhere and follows it', async () => {
    const { rerender } = render(chart({ activeIndex: 1 }))
    await waitFor(() => expect(tooltipText()).toContain('KW 2'))
    expect(tooltipText()).toContain('Distanz: 20 km')

    rerender(chart({ activeIndex: 3 }))

    await waitFor(() => expect(tooltipText()).toContain('KW 4'))
  })

  it('reports the hovered bucket and clears it when the pointer leaves', async () => {
    const onActiveIndexChange = vi.fn()
    render(chart({ onActiveIndexChange }))
    await waitFor(() => expect(surface()).not.toBeNull())

    fireEvent.mouseMove(surface(), { clientX: bucketX(2), clientY: 100 })
    await waitFor(() => expect(onActiveIndexChange).toHaveBeenLastCalledWith(2))

    fireEvent.mouseLeave(surface())
    await waitFor(() => expect(onActiveIndexChange).toHaveBeenLastCalledWith(undefined))
  })

  it('follows the bucket hovered elsewhere after the pointer has left the chart', async () => {
    const { rerender } = render(chart({}))
    await waitFor(() => expect(surface()).not.toBeNull())
    fireEvent.mouseMove(surface(), { clientX: bucketX(0), clientY: 100 })
    await waitFor(() => expect(tooltipText()).toContain('KW 1'))
    fireEvent.mouseLeave(surface())

    rerender(chart({ activeIndex: 3 }))

    await waitFor(() => expect(tooltipText()).toContain('KW 4'))
    expect(tooltipText()).not.toContain('KW 1')
  })

  it('shows the tooltip of a bucket without values', async () => {
    const sparse = [{ ...series[0], values: new Map([[buckets[0].key, 10]]) }]
    render(chart({ series: sparse, activeIndex: 2 }))

    await waitFor(() => expect(tooltipText()).toContain('KW 3'))
    expect(tooltipText()).toContain('Distanz:')
  })

  it('hides the tooltip when no bucket is hovered anywhere', async () => {
    const { rerender } = render(chart({ activeIndex: 2 }))
    await waitFor(() => expect(tooltipText()).toContain('KW 3'))

    rerender(chart({ activeIndex: undefined }))

    await waitFor(() => expect(tooltipText()).toBe(''))
  })
})
