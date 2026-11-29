import { describe, expect, it } from 'vitest'
import {
  clampTableWidth,
  parseDashboardPreferences,
} from '../../../features/dashboard/dashboardPreferences'

const tableWidthOf = (stored: unknown) =>
  parseDashboardPreferences(JSON.stringify({ tableWidth: stored })).tableWidth

describe('dashboard table width preference', () => {
  it('defaults to 40 percent', () => {
    expect(parseDashboardPreferences(null).tableWidth).toBe(40)
    expect(tableWidthOf(undefined)).toBe(40)
  })

  it('keeps a stored width inside the allowed range', () => {
    expect(tableWidthOf(55)).toBe(55)
    expect(tableWidthOf(10)).toBe(25)
    expect(tableWidthOf(95)).toBe(70)
  })

  it('ignores a width that is not a finite number', () => {
    expect(tableWidthOf('60')).toBe(40)
    expect(tableWidthOf(null)).toBe(40)
  })

  it('rounds and clamps a width set by the divider', () => {
    expect(clampTableWidth(47.6)).toBe(48)
    expect(clampTableWidth(-5)).toBe(25)
    expect(clampTableWidth(100)).toBe(70)
  })
})

describe('dashboard chart metrics preference', () => {
  const metricsOf = (stored: unknown) =>
    parseDashboardPreferences(JSON.stringify(stored)).chartMetrics

  it('shows the distance by default', () => {
    expect(parseDashboardPreferences(null).chartMetrics).toEqual(['track.distance'])
  })

  it('keeps stored metrics of every group in registry order', () => {
    expect(metricsOf({ chartMetrics: ['body.weight', 'track.tss', 'fitness.ctl'] })).toEqual([
      'track.tss',
      'fitness.ctl',
      'body.weight',
    ])
  })

  it('drops unknown metrics and never ends up empty', () => {
    expect(metricsOf({ chartMetrics: ['track.tss', 'nope'] })).toEqual(['track.tss'])
    expect(metricsOf({ chartMetrics: ['nope'] })).toEqual(['track.distance'])
    expect(metricsOf({ chartMetrics: [] })).toEqual(['track.distance'])
  })

  it('migrates the single track metric of earlier versions', () => {
    expect(metricsOf({ trackMetric: 'elevationGain', bodyMetric: 'weight' })).toEqual([
      'track.elevationGain',
    ])
    expect(metricsOf({ trackMetric: 'unknown' })).toEqual(['track.distance'])
  })

  it('takes the open state of the chart from the earlier track card', () => {
    const open = (stored: unknown) =>
      parseDashboardPreferences(JSON.stringify(stored)).cardsOpen.chart
    expect(open({ cardsOpen: { track: false } })).toBe(false)
    expect(open({ cardsOpen: { chart: true, track: false } })).toBe(true)
    expect(open({})).toBe(true)
  })
})

describe('dashboard chart types preference', () => {
  const kindsOf = (stored: unknown) =>
    parseDashboardPreferences(JSON.stringify({ chartKinds: stored })).chartKinds

  it('has no override by default', () => {
    expect(parseDashboardPreferences(null).chartKinds).toEqual({})
    expect(kindsOf(undefined)).toEqual({})
    expect(kindsOf([])).toEqual({})
  })

  it('keeps a valid type per known metric', () => {
    expect(kindsOf({ 'track.distance': 'line', 'body.weight': 'area' })).toEqual({
      'track.distance': 'line',
      'body.weight': 'area',
    })
  })

  it('drops unknown metrics and unknown types', () => {
    expect(kindsOf({ 'track.nope': 'line', 'track.tss': 'pie', 'track.hours': 'bar' })).toEqual({
      'track.hours': 'bar',
    })
  })
})
