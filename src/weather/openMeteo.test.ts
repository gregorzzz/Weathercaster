import { expect, test } from 'vitest'
import { parseForecast } from './openMeteo'

const response = () => ({
  current: {
    time: '2026-12-13T19:15',
    temperature_2m: 7.5,
    apparent_temperature: 5,
    weather_code: 0,
    wind_speed_10m: 7.9,
  },
  hourly: {
    time: ['2026-12-13T19:00'],
    temperature_2m: [7.4],
    apparent_temperature: [4.9],
    precipitation_probability: [null],
    precipitation: [0],
    weather_code: [0],
    wind_speed_10m: [8],
    wind_gusts_10m: [17],
    uv_index: [0],
  } as never,
  daily: {
    time: ['2026-12-13'],
    temperature_2m_max: [9],
    temperature_2m_min: [3],
    precipitation_probability_max: [20],
    weather_code: [3],
  } as never,
})

test('turns the API columns into hours and days', () => {
  const forecast = parseForecast(response())
  expect(forecast.now.feelsLike).toBe(5)
  expect(forecast.hours).toHaveLength(1)
  expect(forecast.hours[0]).toMatchObject({ time: '2026-12-13T19:00', feelsLike: 4.9, gustKmh: 17 })
  expect(forecast.days[0]).toEqual({ date: '2026-12-13', min: 3, max: 9, rainChance: 20, code: 3 })
})

test('keeps an unknown chance of rain as null instead of 0', () => {
  expect(parseForecast(response()).hours[0]!.rainChance).toBeNull()
})

test('rejects a forecast without temperatures', () => {
  const broken = response()
  ;(broken.hourly as Record<string, unknown>).apparent_temperature = [null]
  expect(() => parseForecast(broken)).toThrow(/apparent_temperature/)
})
