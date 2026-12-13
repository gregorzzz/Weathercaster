/**
 * Times are wall-clock strings in the forecast location's own timezone
 * ("2026-12-13T19:00"), not the viewer's. Compare and slice them as strings;
 * passing them to `new Date()` would reinterpret them in the viewer's timezone.
 */
export type LocalTime = string

export interface HourForecast {
  time: LocalTime
  temp: number
  feelsLike: number
  /** 0–100, or null when the weather model doesn't provide it. */
  rainChance: number | null
  precipitationMm: number
  code: number
  windKmh: number
  gustKmh: number
  uv: number | null
}

export interface DayForecast {
  /** "2026-12-13" */
  date: string
  min: number
  max: number
  rainChance: number | null
  code: number
}

export interface Forecast {
  now: { time: LocalTime; temp: number; feelsLike: number; code: number; windKmh: number }
  hours: HourForecast[]
  days: DayForecast[]
}
