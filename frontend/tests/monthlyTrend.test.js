import assert from 'node:assert/strict'
import { test } from 'vitest'
import { monthlyTrend } from '../src/utils/monthlyTrend.js'

test('orders readings by date and slot, preserves gaps, and filters other months', () => {
  const readings = [
    { reading_date: '2024-03-01', time_slot: 'After lunch', glucose_value: 200 },
    { reading_date: '2024-02-29', time_slot: 'After dinner', glucose_value: 140 },
    { reading_date: '2024-02-27', time_slot: 'After lunch', glucose_value: 120 },
    { reading_date: '2024-02-27', time_slot: 'Morning (fasting)', glucose_value: 100 },
    { reading_date: '2024-01-31', time_slot: 'After dinner', glucose_value: 180 },
  ]
  const { points, days, count } = monthlyTrend(readings, '2024-02')

  assert.equal(days, 29)
  assert.equal(count, 3)
  assert.deepEqual(points.slice(-4), [
    { position: 27, date: '2024-02-27', slot: 'Morning (fasting)', value: 100 },
    { position: 27.5, date: '2024-02-27', slot: 'After lunch', value: 120 },
    { position: 28, date: '2024-02-28', value: null },
    { position: 29.75, date: '2024-02-29', slot: 'After dinner', value: 140 },
  ])
})

test('returns a zero count and no plotted readings for an empty month', () => {
  const { points, days, count } = monthlyTrend([], '2026-01')
  assert.equal(days, 31)
  assert.equal(count, 0)
  assert.equal(points.length, 31)
  assert.ok(points.every(point => point.value === null))
})
