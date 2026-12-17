import { fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ACTIVE_BUCKET_CLASS,
  ACTIVE_CURSOR_CLASS,
  TOOLTIP_LAYER_CLASS,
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
    expect(tooltipText()).toContain('Distanz')
    expect(tooltipText()).toContain('20')
    expect(tooltipText()).toContain('km')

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

  it('draws a zero line only on an axis that shows negative values', async () => {
    const zeroLines = () => document.querySelectorAll('.recharts-reference-line')
    const { rerender } = render(chart({}))
    await waitFor(() => expect(surface()).not.toBeNull())
    expect(zeroLines()).toHaveLength(0)

    const negative = [{ ...series[0], values: new Map([[buckets[0].key, -10]]) }]
    rerender(chart({ series: negative }))

    await waitFor(() => expect(zeroLines()).toHaveLength(1))
  })

  it('lists every series as a row with its colour, label, right-aligned value and unit', async () => {
    const negative = [
      { ...series[0], color: 'rgb(1, 2, 3)', values: new Map([[buckets[1].key, -20.4]]) },
    ]
    render(chart({ series: negative, activeIndex: 1 }))

    await waitFor(() => expect(tooltipText()).toContain('KW 2'))
    const row = document.querySelector(`.${ACTIVE_BUCKET_CLASS} [data-series]`) as HTMLElement
    const [swatch, label, value, unit] = Array.from(row.children) as HTMLElement[]
    expect(swatch.style.background).toBe('rgb(1, 2, 3)')
    expect(label).toHaveTextContent('Distanz')
    expect(value).toHaveTextContent('−20')
    expect(unit).toHaveTextContent('km')
  })

  it('shows the tooltip of a bucket without values', async () => {
    const sparse = [{ ...series[0], values: new Map([[buckets[0].key, 10]]) }]
    render(chart({ series: sparse, activeIndex: 2 }))

    await waitFor(() => expect(tooltipText()).toContain('KW 3'))
    expect(tooltipText()).toContain('Distanz')
    expect(tooltipText()).toContain('—')
  })

  it('hides the tooltip when no bucket is hovered anywhere', async () => {
    const { rerender } = render(chart({ activeIndex: 2 }))
    await waitFor(() => expect(tooltipText()).toContain('KW 3'))

    rerender(chart({ activeIndex: undefined }))

    await waitFor(() => expect(tooltipText()).toBe(''))
  })

  describe('stacking of the hover mark', () => {
    const withLine: TrendSeries[] = [
      ...series,
      { ...series[0], key: 'tss', label: 'TSS', unit: 'TSS', kind: 'line', color: 'blue' },
    ]
    const follows = (first: Element, second: Element) =>
      (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
    const tooltip = () => document.querySelector(`.${ACTIVE_BUCKET_CLASS}`) as HTMLElement
    const layer = () => document.querySelector(`.${TOOLTIP_LAYER_CLASS}`) as HTMLElement

    it('draws the tooltip as HTML in a layer above the whole chart, not inside the SVG', async () => {
      render(chart({ series: withLine, activeIndex: 1 }))
      await waitFor(() => expect(tooltipText()).toContain('KW 2'))

      expect(tooltip().closest('svg')).toBeNull()
      expect(layer()).toContainElement(tooltip())
      expect(follows(surface(), layer())).toBe(true)
      expect(getComputedStyle(layer())).toMatchObject({
        position: 'absolute',
        zIndex: '1',
        pointerEvents: 'none',
      })
    })

    it('places the tooltip beside the cursor, and on its left in the right half', async () => {
      const { rerender } = render(chart({ activeIndex: 1 }))
      await waitFor(() => expect(tooltipText()).toContain('KW 2'))
      expect(getComputedStyle(tooltip())).toMatchObject({
        position: 'absolute',
        left: `${bucketX(1) + 12}px`,
        top: '24px',
      })

      rerender(chart({ activeIndex: 3 }))

      await waitFor(() => expect(tooltipText()).toContain('KW 4'))
      expect(getComputedStyle(tooltip()).left).toBe(`${bucketX(3) - 12}px`)
      expect(getComputedStyle(tooltip()).transform).toBe('translateX(-100%)')
    })

    it('draws the cursor in the Recharts cursor layer, after bars, lines and dots', async () => {
      render(chart({ series: withLine, activeIndex: 1 }))
      await waitFor(() => expect(document.querySelector(`.${ACTIVE_CURSOR_CLASS}`)).not.toBeNull())
      const cursor = document.querySelector(`.${ACTIVE_CURSOR_CLASS}`) as Element

      expect(cursor.parentElement).toHaveClass('recharts-zIndex-layer_1100')
      for (const selector of ['.recharts-bar', '.recharts-line', '.recharts-line-dots']) {
        const drawn = document.querySelector(selector)
        expect(drawn, selector).not.toBeNull()
        expect(follows(drawn as Element, cursor), selector).toBe(true)
      }
    })

    it('keeps reporting the hovered bucket while a tooltip is shown', async () => {
      const onActiveIndexChange = vi.fn()
      render(chart({ activeIndex: 0, onActiveIndexChange }))
      await waitFor(() => expect(tooltipText()).toContain('KW 1'))

      fireEvent.mouseMove(surface(), { clientX: bucketX(1), clientY: 100 })

      await waitFor(() => expect(onActiveIndexChange).toHaveBeenLastCalledWith(1))
    })
  })

  describe('events', () => {
    const markers = [
      { id: 'e1', name: 'Sturz', color: 'red', startKey: buckets[1].key, endKey: buckets[1].key },
      { id: 'e2', name: 'Pause', color: 'blue', startKey: buckets[2].key, endKey: buckets[3].key },
    ]
    const hours: TrendSeries = {
      ...series[0],
      key: 'hours',
      label: 'Zeit',
      unit: 'h',
      kind: 'line',
    }

    it('marks a single-day event with a line and a longer event with an area', async () => {
      render(chart({ markers }))

      await waitFor(() => expect(document.querySelector('.recharts-reference-line')).not.toBeNull())
      expect(document.querySelectorAll('.recharts-reference-area')).toHaveLength(1)
    })

    it('still marks events when the series use several value axes', async () => {
      render(chart({ markers, series: [series[0], hours] }))

      await waitFor(() => expect(document.querySelector('.recharts-reference-line')).not.toBeNull())
      expect(document.querySelectorAll('.recharts-reference-area')).toHaveLength(1)
    })

    it('names the events of the hovered bucket in the tooltip', async () => {
      render(chart({ markers, activeIndex: 1 }))

      await waitFor(() => expect(tooltipText()).toContain('Sturz'))
    })
  })

  describe('several metrics', () => {
    const hours: TrendSeries = {
      key: 'hours',
      label: 'Zeit',
      unit: 'h',
      decimals: 1,
      color: 'blue',
      kind: 'line',
      values: new Map(buckets.map((bucket, index) => [bucket.key, index + 1])),
    }
    const elevation: TrendSeries = { ...series[0], key: 'elevation', label: 'Höhe', unit: 'km' }

    it('draws one y-axis per unit and lets series of one unit share it', async () => {
      render(chart({ series: [series[0], hours, elevation] }))

      await waitFor(() => expect(document.querySelectorAll('.recharts-yAxis').length).toBe(2))
    })

    it('draws a series of kind area', async () => {
      render(chart({ series: [{ ...hours, kind: 'area' }] }))

      await waitFor(() => expect(document.querySelector('.recharts-area')).not.toBeNull())
      expect(document.querySelector('.recharts-line')).toBeNull()
    })

    it('lists every series with its unit in the legend', async () => {
      const { getByRole } = render(chart({ series: [series[0], hours] }))

      const legend = getByRole('list', { name: 'Legende' })
      expect(legend).toHaveTextContent('Distanz (km)')
      expect(legend).toHaveTextContent('Zeit (h)')
    })

    it('hides a series through its legend entry, but not the last one', () => {
      const onToggleSeries = vi.fn()
      const { getByRole, rerender, queryByRole } = render(
        chart({ series: [series[0], hours], onToggleSeries }),
      )

      fireEvent.click(getByRole('button', { name: /Zeit/ }))
      expect(onToggleSeries).toHaveBeenCalledWith('hours')

      rerender(chart({ series: [series[0]], onToggleSeries }))
      expect(queryByRole('button', { name: /Distanz/ })).toBeNull()
    })
  })
})
