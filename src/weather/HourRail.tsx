import type { CSSProperties } from 'react'
import { clock } from './summary'
import type { HourForecast } from './types'

const COLD = -5
const HOT = 30

/** 1 at -5° and below, 0 at 30° and above. */
export const chill = (feelsLike: number): number =>
  Math.min(1, Math.max(0, (HOT - feelsLike) / (HOT - COLD)))

function dye(feelsLike: number): string {
  if (feelsLike < 3) return 'var(--navy)'
  if (feelsLike < 10) return 'var(--slate)'
  if (feelsLike < 17) return 'var(--denim)'
  if (feelsLike < 24) return 'var(--mustard)'
  return 'var(--madder)'
}

/** The hours ahead as cloth on a clothes rail: the colder the hour, the longer the cloth. */
export function HourRail({ hours }: { hours: HourForecast[] }) {
  return (
    <section aria-labelledby="rail-title">
      <h2 id="rail-title">The hours ahead</h2>
      <p>Each strip is how cold it will feel. The longer the cloth, the more you’ll want on.</p>
      <div className="rail" tabIndex={0} role="group" aria-labelledby="rail-title">
        <ol>
          {hours.map((hour) => (
            <li key={hour.time}>
              <time>{clock(hour.time)}</time>
              <span
                className="cloth"
                aria-hidden="true"
                style={{ '--chill': chill(hour.feelsLike), '--dye': dye(hour.feelsLike) } as CSSProperties}
              />
              <strong>{Math.round(hour.feelsLike)}°</strong>
              {hour.rainChance !== null && hour.rainChance >= 30 && (
                <span className="rain">{hour.rainChance}% rain</span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
