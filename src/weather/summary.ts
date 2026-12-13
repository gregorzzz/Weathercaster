import type { Forecast, HourForecast, LocalTime } from './types'
import { isSnow } from './weatherCodes'

const LIKELY = 50
const POSSIBLE = 30

export const clock = (time: LocalTime): string => time.slice(11, 16)

/** The next `count` hours, starting with the hour in progress at the location. */
export function upcomingHours({ now, hours }: Forecast, count: number): HourForecast[] {
  const currentHour = `${now.time.slice(0, 13)}:00`
  return hours.filter((hour) => hour.time >= currentHour).slice(0, count)
}

export function temperatureRange(hours: HourForecast[]) {
  const [first, ...rest] = hours
  if (!first) return null
  let coldest = first
  let warmest = first
  for (const hour of rest) {
    if (hour.feelsLike < coldest.feelsLike) coldest = hour
    if (hour.feelsLike > warmest.feelsLike) warmest = hour
  }
  return { coldest, warmest }
}

/** One plain sentence about rain or snow, or null if there's no data on it. */
export function describeRain(hours: HourForecast[]): string | null {
  const known = hours.filter((hour) => hour.rainChance !== null)
  if (known.length === 0) return null

  const likely = known.find((hour) => hour.rainChance! >= LIKELY)
  if (likely) {
    const kind = isSnow(likely.code) ? 'Snow' : 'Rain'
    return likely === hours[0] ? `${kind} likely now.` : `${kind} likely from ${clock(likely.time)}.`
  }

  const highest = Math.max(...known.map((hour) => hour.rainChance!))
  return highest >= POSSIBLE ? `Up to a ${highest}% chance of rain.` : 'Rain is unlikely.'
}

export function dayName(date: string, today: string): string {
  if (date === today) return 'Today'
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' }).format(
    new Date(`${date}T12:00:00Z`),
  )
}
