import type { DayForecast, Forecast, HourForecast } from './types'

const CURRENT = ['temperature_2m', 'apparent_temperature', 'weather_code', 'wind_speed_10m']
const HOURLY = [
  'temperature_2m',
  'apparent_temperature',
  'precipitation_probability',
  'precipitation',
  'weather_code',
  'wind_speed_10m',
  'wind_gusts_10m',
  'uv_index',
]
const DAILY = [
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_probability_max',
  'weather_code',
]

type Series = Record<string, (number | null)[]> & { time: string[] }
interface ApiForecast {
  current: {
    time: string
    temperature_2m: number
    apparent_temperature: number
    weather_code: number
    wind_speed_10m: number
  }
  hourly: Series
  daily: Series
}

export async function fetchForecast(
  place: { latitude: number; longitude: number },
  signal?: AbortSignal,
): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: CURRENT.join(','),
    hourly: HOURLY.join(','),
    daily: DAILY.join(','),
    timezone: 'auto',
    forecast_days: '7',
  })
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal })
  if (!response.ok) throw new Error(`Forecast request failed with status ${response.status}`)
  return parseForecast((await response.json()) as ApiForecast)
}

export function parseForecast(data: ApiForecast): Forecast {
  const { current, hourly, daily } = data

  const optional = (series: Series, key: string, i: number) => series[key]?.[i] ?? null
  const required = (series: Series, key: string, i: number) => {
    const value = optional(series, key, i)
    if (value === null) throw new Error(`Forecast is missing ${key} for ${series.time[i]}`)
    return value
  }

  const hours = hourly.time.map(
    (time, i): HourForecast => ({
      time,
      temp: required(hourly, 'temperature_2m', i),
      feelsLike: required(hourly, 'apparent_temperature', i),
      rainChance: optional(hourly, 'precipitation_probability', i),
      precipitationMm: required(hourly, 'precipitation', i),
      code: required(hourly, 'weather_code', i),
      windKmh: required(hourly, 'wind_speed_10m', i),
      gustKmh: required(hourly, 'wind_gusts_10m', i),
      uv: optional(hourly, 'uv_index', i),
    }),
  )

  const days = daily.time.map(
    (date, i): DayForecast => ({
      date,
      min: required(daily, 'temperature_2m_min', i),
      max: required(daily, 'temperature_2m_max', i),
      rainChance: optional(daily, 'precipitation_probability_max', i),
      code: required(daily, 'weather_code', i),
    }),
  )

  return {
    now: {
      time: current.time,
      temp: current.temperature_2m,
      feelsLike: current.apparent_temperature,
      code: current.weather_code,
      windKmh: current.wind_speed_10m,
    },
    hours,
    days,
  }
}
