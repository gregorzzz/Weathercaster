import { dayName } from './summary'
import type { Forecast } from './types'
import { describeCode } from './weatherCodes'

export function Week({ days, now }: Forecast) {
  const today = now.time.slice(0, 10)
  return (
    <section aria-labelledby="week-title">
      <h2 id="week-title">The week</h2>
      <table className="week">
        <thead className="visually-hidden">
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Conditions</th>
            <th scope="col">Chance of rain</th>
            <th scope="col">Low to high</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <th scope="row">{dayName(day.date, today)}</th>
              <td>{describeCode(day.code)}</td>
              <td className="week-rain">{day.rainChance === null ? '' : `${day.rainChance}% rain`}</td>
              <td className="week-temps">
                {Math.round(day.min)}° to {Math.round(day.max)}°
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
