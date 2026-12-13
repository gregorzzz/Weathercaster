import { expect, test } from 'vitest'
import type { Forecast } from '../weather/types'
import { defaultOuting, outingHours, readConditions } from './conditions'
import { hour } from './fixtures'

const forecast = (time: string): Forecast => ({
  now: { time: `2026-12-13T${time}`, temp: 8, feelsLike: 6, code: 3, windKmh: 10 },
  hours: [
    ...Array.from({ length: 24 }, (_, h) => hour(`${String(h).padStart(2, '0')}:00`, h)),
    { ...hour('00:00', 30), time: '2026-12-14T00:00' },
    { ...hour('00:00', 31), time: '2026-12-14T01:00' },
  ],
  days: ['2026-12-13', '2026-12-14'].map((date) => ({ date, min: 0, max: 9, rainChance: 0, code: 3 })),
})

test.each([
  ['05:30', { date: '2026-12-13', from: 8, length: 10 }],
  ['11:20', { date: '2026-12-13', from: 11, length: 7 }],
  ['18:45', { date: '2026-12-13', from: 18, length: 4 }],
  ['21:00', { date: '2026-12-14', from: 8, length: 10 }],
])('at %s, plans for the useful part of the day', (time, expected) => {
  expect(defaultOuting(forecast(time))).toEqual(expected)
})

test('an evening out can run past midnight', () => {
  const hours = outingHours(forecast('18:00'), { date: '2026-12-13', from: 22, length: 3 })
  expect(hours.map((h) => h.time.slice(5))).toEqual(['12-13T22:00', '12-13T23:00', '12-14T00:00', '12-14T01:00'])
})

test('uses the amount of rain when there is no percentage', () => {
  expect(readConditions([hour('08:00', 5, { rainChance: null, precipitationMm: 1 })])?.rain).toBe('likely')
  expect(readConditions([hour('08:00', 5, { rainChance: null })])?.rain).toBe('unlikely')
  expect(readConditions([])).toBeNull()
})
