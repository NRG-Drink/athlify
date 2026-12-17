import { bucketKey, type Grouping } from '../../lib/aggregate'
import { dateFromKey } from '../../lib/period'
import type { TrendMarker } from '../../components/TrendChart'

export interface MarkableEvent {
  id: string
  name: string
  /** Palette colour of the event's type; empty for an event without a type. */
  color: string | null
  startDate: string
  endDate: string | null
}

function markerColor(color: string | null) {
  return color
    ? `var(--chakra-colors-${color.toLowerCase()}-solid)`
    : 'var(--chakra-colors-chart-form)'
}

/**
 * The events as chart markers on the buckets of the grouping. Events outside the bucket keys
 * (`firstKey`..`lastKey`) are left out; events that reach into the range are cut at its edges.
 */
export function toMarkers(
  events: readonly MarkableEvent[],
  grouping: Grouping,
  firstKey: string,
  lastKey: string,
): TrendMarker[] {
  return events.flatMap((event) => {
    const startKey = bucketKey(dateFromKey(event.startDate), grouping)
    const endKey = bucketKey(dateFromKey(event.endDate ?? event.startDate), grouping)
    if (endKey < firstKey || startKey > lastKey) return []
    return [
      {
        id: event.id,
        name: event.name,
        color: markerColor(event.color),
        startKey: startKey < firstKey ? firstKey : startKey,
        endKey: endKey > lastKey ? lastKey : endKey,
      },
    ]
  })
}
