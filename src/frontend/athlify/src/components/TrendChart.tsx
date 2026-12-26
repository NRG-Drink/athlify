import { Box, Button, Center, Flex, Grid, Stack, Text } from '@chakra-ui/react'
import { memo, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { LuChartLine } from 'react-icons/lu'
import {
  Area,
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
  /** Series with the same axis share one y-axis; defaults to the unit. */
  axis?: string
  /** Title of a shared axis; defaults to the units of its series. */
  axisLabel?: string
  decimals: number
  /** A CSS colour, normally a `var(--chakra-colors-chart-…)` token. */
  color: string
  kind: 'bar' | 'line' | 'area'
  /** SVG dash pattern of a line, so series that repeat a colour stay apart; solid when unset. */
  dash?: string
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
  /** Fixed y-axis range per axis (the unit unless the series name an axis), so charts shown side by side use the same scale; unset scales to the data. */
  yDomain?: Readonly<Record<string, readonly [number, number]>>
  /** Called with the key of a legend entry that is clicked; without it the legend only explains. */
  onToggleSeries?: (key: string) => void
  /** Position of the bucket whose tooltip is shown, shared with other charts and tables. */
  activeIndex?: number
  /** Called with the hovered bucket position, and with undefined when the pointer leaves. */
  onActiveIndexChange?: (index: number | undefined) => void
  /** Hovering an empty bucket selects the nearest bucket that has a value, for charts with mostly empty buckets. */
  snapToValues?: boolean
}

/** Class of the tooltip shown at the active bucket. */
export const ACTIVE_BUCKET_CLASS = 'trend-active-bucket'

/** Class of the cursor line drawn at the active bucket. */
export const ACTIVE_CURSOR_CLASS = 'trend-active-cursor'

/** Class of the HTML layer above the chart that holds the tooltip. */
export const TOOLTIP_LAYER_CLASS = 'trend-tooltip-layer'

/** Narrowest y-axis; one with long numbers is wider. */
const MIN_AXIS_WIDTH = 44
/** Room in pixels for one character of a tick label. */
const TICK_CHARACTER_WIDTH = 9
/** Room in pixels between a tick label and the plot. */
const TICK_GAP = 8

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
  onToggleSeries,
  activeIndex,
  onActiveIndexChange,
  snapToValues,
}: TrendChartProps) {
  const format = useFormat()
  const [hoveredIndex, setHoveredIndex] = useState<number>()
  const [tooltipLayer, setTooltipLayer] = useState<HTMLDivElement | null>(null)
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
  const valueIndexes = useMemo(
    () =>
      snapToValues
        ? buckets.flatMap((bucket, index) =>
            series.some((entry) => entry.values.has(bucket.key)) ? [index] : [],
          )
        : [],
    [snapToValues, buckets, series],
  )
  const axes = useMemo(() => {
    const byAxis = new Map<string, TrendSeries[]>()
    for (const entry of series) {
      const axis = entry.axis ?? entry.unit
      byAxis.set(axis, [...(byAxis.get(axis) ?? []), entry])
    }
    return [...byAxis].map(([axis, entries]) => ({
      axis,
      label:
        entries.find((entry) => entry.axisLabel)?.axisLabel ??
        [...new Set(entries.map((entry) => entry.unit))].join(' / '),
      entries,
    }))
  }, [series])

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
  const activeRow = data[activeIndex ?? hoveredIndex ?? -1]
  const axisWidth = (axis: string, entries: readonly TrendSeries[]) => {
    const values = yDomain?.[axis] ?? entries.flatMap((entry) => [...entry.values.values()])
    const highestTick = Math.max(0, ...values) * 1.25
    const characters = format.number(highestTick, 0).length
    return Math.max(MIN_AXIS_WIDTH, characters * TICK_CHARACTER_WIDTH + TICK_GAP)
  }
  const changeHoveredIndex = (hovered: number | undefined) => {
    const index =
      hovered === undefined || valueIndexes.length === 0
        ? hovered
        : valueIndexes.reduce((nearest, candidate) =>
            Math.abs(candidate - hovered) < Math.abs(nearest - hovered) ? candidate : nearest,
          )
    setHoveredIndex(index)
    onActiveIndexChange?.(index)
  }

  return (
    <Stack gap="2">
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
            margin={{ top: 24, right: 8, bottom: 0, left: 0 }}
            onMouseMove={(state) => changeHoveredIndex(toBucketIndex(state.activeTooltipIndex))}
            onMouseLeave={() => changeHoveredIndex(undefined)}
          >
            <CartesianGrid stroke="var(--chakra-colors-border)" vertical={false} />
            <XAxis
              dataKey="key"
              tickFormatter={(key: string) => labelByKey.get(key) ?? key}
              interval="equidistantPreserveStart"
              minTickGap={24}
              axisLine={false}
              tickLine={false}
              tickMargin={8}
              stroke="var(--chakra-colors-fg-muted)"
            />
            {axes.map(({ axis, label, entries }, index) => {
              const domain = yDomain?.[axis]
              const color =
                entries.length === 1 ? entries[0].color : 'var(--chakra-colors-fg-muted)'
              return (
                <YAxis
                  key={axis}
                  yAxisId={axis}
                  orientation={index % 2 === 0 ? 'left' : 'right'}
                  domain={domain ? [domain[0], domain[1]] : undefined}
                  tickFormatter={(value: number) => format.number(value, 0)}
                  axisLine={false}
                  tickLine={false}
                  width={axisWidth(axis, entries)}
                  stroke={color}
                  label={{ value: label, position: 'top', offset: 8, fill: color, fontSize: 12 }}
                />
              )
            })}
            {axes
              .filter(
                ({ axis, entries }) =>
                  (yDomain?.[axis]?.[0] ?? 0) < 0 ||
                  entries.some((entry) => [...entry.values.values()].some((value) => value < 0)),
              )
              .map(({ axis }) => (
                <ReferenceLine
                  key={`zero-${axis}`}
                  yAxisId={axis}
                  y={0}
                  stroke="var(--chakra-colors-fg-muted)"
                  strokeWidth={1.5}
                  ifOverflow="visible"
                />
              ))}
            {markers.map((marker) => {
              if (!labelByKey.has(marker.startKey) || !labelByKey.has(marker.endKey)) return null
              return marker.startKey === marker.endKey ? (
                <ReferenceLine
                  yAxisId={axes[0].axis}
                  key={marker.id}
                  x={marker.startKey}
                  stroke={marker.color}
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  ifOverflow="visible"
                />
              ) : (
                <ReferenceArea
                  yAxisId={axes[0].axis}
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
                  yAxisId={entry.axis ?? entry.unit}
                  fill={entry.color}
                  radius={[3, 3, 0, 0]}
                  isAnimationActive={false}
                />
              ) : entry.kind === 'area' ? (
                <Area
                  key={entry.key}
                  dataKey={entry.key}
                  yAxisId={entry.axis ?? entry.unit}
                  stroke={entry.color}
                  strokeDasharray={entry.dash}
                  strokeWidth={2}
                  fill={entry.color}
                  fillOpacity={0.2}
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
              ) : (
                <Line
                  key={entry.key}
                  dataKey={entry.key}
                  yAxisId={entry.axis ?? entry.unit}
                  stroke={entry.color}
                  strokeDasharray={entry.dash}
                  strokeWidth={2}
                  dot={buckets.length <= 40 || entry.values.size <= 40 ? { r: 2.5 } : false}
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
      <TrendLegend series={series} onToggleSeries={onToggleSeries} />
    </Stack>
  )
})

interface TrendLegendProps {
  series: readonly TrendSeries[]
  onToggleSeries?: (key: string) => void
}

/** Names every series with its shape, colour and unit; an entry is a button that hides its series. */
function TrendLegend({ series, onToggleSeries }: TrendLegendProps) {
  const { t } = useTranslation()
  const toggleable = onToggleSeries !== undefined && series.length > 1

  return (
    <Flex
      as="ul"
      listStyleType="none"
      wrap="wrap"
      columnGap="3"
      rowGap="1"
      aria-label={t('trend.legend')}
    >
      {series.map((entry) => {
        const content = (
          <>
            <svg width="20" height="10" aria-hidden>
              {entry.kind === 'bar' ? (
                <rect x="3" y="0" width="14" height="10" rx="2" fill={entry.color} />
              ) : entry.kind === 'area' ? (
                <>
                  <rect x="0" y="0" width="20" height="10" fill={entry.color} fillOpacity="0.2" />
                  <line
                    x1="0"
                    x2="20"
                    y1="1"
                    y2="1"
                    stroke={entry.color}
                    strokeWidth="2"
                    strokeDasharray={entry.dash}
                  />
                </>
              ) : (
                <line
                  x1="0"
                  x2="20"
                  y1="5"
                  y2="5"
                  stroke={entry.color}
                  strokeWidth="2"
                  strokeDasharray={entry.dash}
                />
              )}
            </svg>
            <Text as="span" fontSize="sm">
              {entry.label} ({entry.unit})
            </Text>
          </>
        )
        return (
          <li key={entry.key}>
            {toggleable ? (
              <Button
                size="xs"
                variant="ghost"
                gap="2"
                aria-pressed
                title={t('trend.hideSeries', { label: entry.label })}
                onClick={() => onToggleSeries(entry.key)}
              >
                {content}
              </Button>
            ) : (
              <Flex align="center" gap="2">
                {content}
              </Flex>
            )}
          </li>
        )
      })}
    </Flex>
  )
}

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
      <Grid
        templateColumns="auto auto auto auto"
        columnGap="2"
        rowGap="1"
        alignItems="baseline"
        fontSize="sm"
      >
        {series.map((entry) => {
          const value = row[entry.key] as number | undefined
          return (
            <Box key={entry.key} display="contents" data-series={entry.key}>
              <Box
                aria-hidden
                w="2.5"
                h="2.5"
                borderRadius="l1"
                alignSelf="center"
                style={{ background: entry.color }}
              />
              <Text>{entry.label}</Text>
              <Text
                textStyle="kpiSmall"
                textAlign="end"
                color={value === undefined ? 'fg.muted' : undefined}
              >
                {value === undefined ? '—' : format.number(value, entry.decimals).replace('-', '−')}
              </Text>
              <Text color="fg.muted">{value === undefined ? '' : entry.unit}</Text>
            </Box>
          )
        })}
      </Grid>
      {events.map((event) => (
        <Text key={event.id} fontSize="sm" style={{ color: event.color }}>
          {event.name}
        </Text>
      ))}
    </Stack>
  )
}
