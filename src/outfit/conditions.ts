import { temperatureRange } from '../weather/summary'
import type { Forecast, HourForecast, LocalTime } from '../weather/types'
import { isSnow } from '../weather/weatherCodes'

/** What the weather asks of an outfit over the hours someone is out. */
export interface Conditions {
  coldest: HourForecast
  warmest: HourForecast
  rain: 'unlikely' | 'possible' | 'likely'
  /** The highest chance over the outing, 0 to 100. */
  rainChance: number
  /** When rain or snow first becomes likely (or possible, if it never gets likely). */
  rainFrom: LocalTime | null
  snow: boolean
  uv: number
}

export interface Outing {
  /** "2026-12-13" */
  date: string
  /** Hour of the day, 0 to 23. */
  from: number
  /** How many hours; can run past midnight. */
  length: number
}

const LIKELY = 50
const POSSIBLE = 30

/** Falls back to the expected amount when the forecast has no percentage. */
const chance = (hour: HourForecast): number => hour.rainChance ?? (hour.precipitationMm > 0.1 ? 100 : 0)

export function readConditions(hours: HourForecast[]): Conditions | null {
  const range = temperatureRange(hours)
  if (!range) return null
  const likely = hours.find((hour) => chance(hour) >= LIKELY)
  const wet = likely ?? hours.find((hour) => chance(hour) >= POSSIBLE)
  return {
    ...range,
    rain: likely ? 'likely' : wet ? 'possible' : 'unlikely',
    rainChance: Math.max(...hours.map(chance)),
    rainFrom: wet?.time ?? null,
    snow: hours.some((hour) => isSnow(hour.code) && chance(hour) >= LIKELY),
    uv: Math.max(...hours.map((hour) => hour.uv ?? 0)),
  }
}

export function outingHours({ hours }: Forecast, { date, from, length }: Outing): HourForecast[] {
  const start = hours.findIndex((hour) => hour.time === `${date}T${String(from).padStart(2, '0')}:00`)
  return start < 0 ? [] : hours.slice(start, start + length + 1)
}

/** The rest of today until 18:00, a few hours if it's already evening, or tomorrow if it's late. */
export function defaultOuting({ now, days }: Forecast): Outing {
  const hour = Number(now.time.slice(11, 13))
  const today = now.time.slice(0, 10)
  if (hour >= 20) return { date: days[1]?.date ?? today, from: 8, length: 10 }
  const from = Math.max(hour, 8)
  return { date: today, from, length: from < 16 ? 18 - from : 4 }
}
