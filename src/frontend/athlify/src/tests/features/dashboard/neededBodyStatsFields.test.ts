import { describe, expect, it } from 'vitest'
import { neededBodyStatsFields } from '../../../features/dashboard/neededBodyStatsFields'

const chart = (open: boolean, ...metrics: string[]) => ({
  id: metrics.join(),
  open,
  metrics,
  kinds: {},
  showEvents: true,
})

describe('neededBodyStatsFields', () => {
  it('collects the measurements of open charts and shown columns, once each', () => {
    expect(
      neededBodyStatsFields(
        [chart(true, 'track.distance', 'body.boneMass', 'body.weight')],
        [{ colId: 'weight' }, { colId: 'bodyFat', hide: false }, { colId: 'water', hide: true }],
      ),
    ).toEqual(['weight', 'bodyFatPercentage', 'boneMass'])
  })

  it('leaves out what a closed chart would show', () => {
    expect(neededBodyStatsFields([chart(false, 'body.weight')], [])).toEqual([])
  })
})
