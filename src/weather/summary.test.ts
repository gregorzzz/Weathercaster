import { describe, expect, test } from 'vitest'
import { dayName, describeRain, temperatureRange, upcomingHours } from './summary'
import type { Forecast, HourForecast } from './types'

const hour = (time: string, changes: Partial<HourForecast> = {}): HourForecast => ({
  time: `2026-12-13T${time}`,
  temp: 8,
  feelsLike: 6,
  rainChance: 0,
  precipitationMm: 0,
  code: 3,
  windKmh: 10,
  gustKmh: 20,
  uv: 0,
  ...changes,
})

test('upcoming hours start with the hour in progress', () => {
  const forecast: Forecast = {
    now: { time: '2026-12-13T19:45', temp: 8, feelsLike: 6, code: 3, windKmh: 10 },
    hours: ['18:00', '19:00', '20:00', '21:00'].map((time) => hour(time)),
    days: [],
  }
  expect(upcomingHours(forecast, 2).map((h) => h.time)).toEqual(['2026-12-13T19:00', '2026-12-13T20:00'])
})

test('finds the coldest and warmest hours by how they feel', () => {
  const range = temperatureRange([
    hour('07:00', { temp: 6, feelsLike: 1 }),
    hour('08:00', { temp: 4, feelsLike: 3 }),
    hour('14:00', { temp: 12, feelsLike: 11 }),
  ])
  expect(range?.coldest.time).toBe('2026-12-13T07:00')
  expect(range?.warmest.time).toBe('2026-12-13T14:00')
  expect(temperatureRange([])).toBeNull()
})

describe('rain', () => {
  test.each([
    ['likely later', [hour('09:00'), hour('10:00', { rainChance: 70, code: 61 })], 'Rain likely from 10:00.'],
    ['likely now', [hour('09:00', { rainChance: 90, code: 63 })], 'Rain likely now.'],
    ['snow', [hour('09:00'), hour('10:00', { rainChance: 80, code: 73 })], 'Snow likely from 10:00.'],
    ['possible', [hour('09:00', { rainChance: 35 })], 'Up to a 35% chance of rain.'],
    ['unlikely', [hour('09:00', { rainChance: 5 })], 'Rain is unlikely.'],
    ['unknown', [hour('09:00', { rainChance: null })], null],
  ])('%s', (_name, hours, expected) => {
    expect(describeRain(hours)).toBe(expected)
  })
})

test('names days by date, whatever timezone the viewer is in', () => {
  expect(dayName('2026-12-13', '2026-12-13')).toBe('Today')
  expect(dayName('2026-12-14', '2026-12-13')).toBe('Monday')
})
