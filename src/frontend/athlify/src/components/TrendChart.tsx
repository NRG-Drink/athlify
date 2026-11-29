import { Box, Center, Stack, Text, useBreakpointValue } from '@chakra-ui/react'
import { memo, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { LuChartLine } from 'react-icons/lu'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  DefaultZIndexes,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  usePlotArea,
  useXAxisScale,
  XAxis,
  YAxis,
  ZIndexLayer,
} from 'recharts'
import { useFormat } from '../i18n/useFormat'
import type { MetricUnit } from '../lib/metrics'

export interface TrendSeries {
  key: string
  label: string
  unit: MetricUnit
  decimals: number
  /** A CSS colour, normally a `var(--chakra-colors-chart-…)` token. */
  color: string
  kind: 'bar' | 'line'
  /** Values by bucket key; buckets without a value are left out. */
  values: ReadonlyMap<string, number>
}

export interface TrendBucket {
  key: string
  label: string
}

/** An event drawn at its bucket; `endKey` differs from `startKey` for events that last several buckets. */
export interface TrendMarker {
  id: string
  name: string
  color: string
  startKey: string
  endKey: string
}

export interface TrendChartProps {
  buckets: readonly TrendBucket[]
  series: readonly TrendSeries[]
  markers: readonly TrendMarker[]
  /** Accessible name; the chart is a graphic, so it also carries a text summary. */
  summary: string
  emptyMessage: string
  emptyAction?: ReactNode
  height: number
  /** Fixed y-axis range, so charts shown side by side use the same scale; unset scales to the data. */
  yDomain?: readonly [number, number]
  /** Position of the bucket whose tooltip is shown, shared with other charts and tables. */
  activeIndex?: number
  /** Called with the hovered bucket position, and with undefined when the pointer leaves. */
  onActiveIndexChange?: (index: number | undefined) => void
}

/** Class of the tooltip shown at the active bucket. */
export const ACTIVE_BUCKET_CLASS = 'trend-active-bucket'

/** Class of the cursor line drawn at the active bucket. */
export const ACTIVE_CURSOR_CLASS = 'trend-active-cursor'

/** Class of the HTML layer above the chart that holds the tooltip. */
export const TOOLTIP_LAYER_CLASS = 'trend-tooltip-layer'

/** Gap in pixels between the cursor line and the tooltip beside it. */
const TOOLTIP_GAP = 12

type Row = { key: string; label: string } & Record<string, string | number | undefined>

function toBucketIndex(value: unknown): number | undefined {
  const index = typeof value === 'string' ? Number(value) : value
  return typeof index === 'number' && Number.isInteger(index) && index >= 0 ? index : undefined
}

/**
 * Several series over bucketed time, with the events of the period marked in the chart. Memoized:
 * drawing is the expensive part, so it only happens when the series, buckets or markers change.
 */
export const TrendChart = memo(function TrendChart({
  buckets,
  series,
  markers,
  summary,
  emptyMessage,
  emptyAction,
  height,
  yDomain,
  activeIndex,
  onActiveIndexChange,
}: TrendChartProps) {
  const format = useFormat()
  const [hoveredIndex, setHoveredIndex] = useState<number>()
  const [tooltipLayer, setTooltipLayer] = useState<HTMLDivElement | null>(null)
  const maxTicks = useBreakpointValue({ base: 4, md: 10 }) ?? 4
  const data = useMemo<Row[]>(
    () =>
      buckets.map((bucket) => {
        const row: Row = { key: bucket.key, label: bucket.label }
        for (const entry of series) row[entry.key] = entry.values.get(bucket.key)
        return row
      }),
    [buckets, series],
  )
  const hasValues = series.some((entry) => entry.values.size > 0)

  if (!hasValues) {
    return (
      <Center h={`${height}px`}>
        <Stack align="center" gap="3" textAlign="center">
          <Box color="fg.muted" fontSize="2xl">
            <LuChartLine aria-hidden />
          </Box>
          <Text color="fg.muted">{emptyMessage}</Text>
          {emptyAction}
        </Stack>
      </Center>
    )
  }

  const labelByKey = new Map(buckets.map((bucket) => [bucket.key, bucket.label]))
  const interval = Math.max(0, Math.ceil(buckets.length / maxTicks) - 1)
  const activeRow = data[activeIndex ?? hoveredIndex ?? -1]
  const changeHoveredIndex = (index: number | undefined) => {
    setHoveredIndex(index)
    onActiveIndexChange?.(index)
  }

  return (
    <Box
      role="img"
      aria-label={summary}
      h={`${height}px`}
      w="full"
      position="relative"
      css={{ '& *:focus': { outline: 'none' } }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          onMouseMove={(state) => changeHoveredIndex(toBucketIndex(state.activeTooltipIndex))}
          onMouseLeave={() => changeHoveredIndex(undefined)}
        >
          <CartesianGrid stroke="var(--chakra-colors-border)" vertical={false} />
          <XAxis
            dataKey="key"
            tickFormatter={(key: string) => labelByKey.get(key) ?? key}
            interval={interval}
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            stroke="var(--chakra-colors-fg-muted)"
          />
          <YAxis
            domain={yDomain ? [yDomain[0], yDomain[1]] : undefined}
            tickFormatter={(value: number) => format.number(value, 0)}
            axisLine={false}
            tickLine={false}
            width={44}
            stroke="var(--chakra-colors-fg-muted)"
          />
          {markers.map((marker) => {
            if (!labelByKey.has(marker.startKey) || !labelByKey.has(marker.endKey)) return null
            return marker.startKey === marker.endKey ? (
              <ReferenceLine
                key={marker.id}
                x={marker.startKey}
                stroke={marker.color}
                strokeWidth={2}
                strokeDasharray="4 3"
                ifOverflow="visible"
              />
            ) : (
              <ReferenceArea
                key={marker.id}
                x1={marker.startKey}
                x2={marker.endKey}
                fill={marker.color}
                fillOpacity={0.15}
                ifOverflow="visible"
              />
            )
          })}
          {series.map((entry) =>
            entry.kind === 'bar' ? (
              <Bar
                key={entry.key}
                dataKey={entry.key}
                fill={entry.color}
                radius={[3, 3, 0, 0]}
                isAnimationActive={false}
              />
            ) : (
              <Line
                key={entry.key}
                dataKey={entry.key}
                stroke={entry.color}
                strokeWidth={2}
                dot={buckets.length <= 40 ? { r: 2.5 } : false}
                connectNulls
                isAnimationActive={false}
              />
            ),
          )}
          {activeRow && (
            <ActiveBucketMark
              row={activeRow}
              series={series}
              markers={markers}
              tooltipLayer={tooltipLayer}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
      <Box
        ref={setTooltipLayer}
        className={TOOLTIP_LAYER_CLASS}
        position="absolute"
        inset="0"
        zIndex="1"
        pointerEvents="none"
      />
    </Box>
  )
})

interface TrendTooltipProps {
  row: Row
  series: readonly TrendSeries[]
  markers: readonly TrendMarker[]
}

interface ActiveBucketMarkProps extends TrendTooltipProps {
  /** HTML layer above the chart's SVG; the tooltip is rendered there so no bar or line covers it. */
  tooltipLayer: HTMLElement | null
}

/**
 * Cursor and tooltip at the active bucket, drawn from the chart's own props rather than from the
 * Recharts tooltip state: Recharts 3 ignores `Tooltip defaultIndex` once a chart has been hovered,
 * and it leaves the tooltip empty for a bucket without values. The cursor sits in Recharts' cursor
 * layer above bars and lines; the tooltip is HTML in a layer above the whole SVG, because SVG has no
 * z-index and Recharts draws bars, lines and dots in layers above plain chart children.
 */
function ActiveBucketMark({ row, series, markers, tooltipLayer }: ActiveBucketMarkProps) {
  const xScale = useXAxisScale()
  const plot = usePlotArea()
  const x = xScale?.(row.key, { position: 'middle' })
  if (x === undefined || !plot) return null
  const flip = x - plot.x > plot.width / 2

  return (
    <>
      <ZIndexLayer zIndex={DefaultZIndexes.cursorLine}>
        <line
          className={ACTIVE_CURSOR_CLASS}
          x1={x}
          x2={x}
          y1={plot.y}
          y2={plot.y + plot.height}
          stroke="var(--chakra-colors-border-emphasized)"
          pointerEvents="none"
        />
      </ZIndexLayer>
      {tooltipLayer &&
        createPortal(
          <Box
            className={ACTIVE_BUCKET_CLASS}
            position="absolute"
            top={`${plot.y}px`}
            left={`${flip ? x - TOOLTIP_GAP : x + TOOLTIP_GAP}px`}
            transform={flip ? 'translateX(-100%)' : undefined}
            w="max-content"
          >
            <TrendTooltip row={row} series={series} markers={markers} />
          </Box>,
          tooltipLayer,
        )}
    </>
  )
}

function TrendTooltip({ row, series, markers }: TrendTooltipProps) {
  const format = useFormat()
  const events = markers.filter((marker) => marker.startKey <= row.key && row.key <= marker.endKey)

  return (
    <Stack gap="1" bg="bg.panel" borderWidth="1px" borderRadius="l2" px="3" py="2" shadow="md">
      <Text fontSize="sm" color="fg.muted">
        {row.label}
      </Text>
      {series.map((entry) => (
        <Text key={entry.key} fontSize="sm">
          {entry.label}:{' '}
          <Text as="span" textStyle="kpi">
            {format.measure(row[entry.key] as number | undefined, entry.unit, entry.decimals)}
          </Text>
        </Text>
      ))}
      {events.map((event) => (
        <Text key={event.id} fontSize="sm" style={{ color: event.color }}>
          {event.name}
        </Text>
      ))}
    </Stack>
  )
}
