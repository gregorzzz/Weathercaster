import { useMemo, useState } from 'react'
import { GROUPS } from '../wardrobe/clothing'
import type { Item } from '../wardrobe/items'
import { Picture } from '../wardrobe/Picture'
import { useItems } from '../wardrobe/useItems'
import { dayName } from '../weather/summary'
import type { Forecast } from '../weather/types'
import { defaultOuting, outingHours, readConditions, type Outing } from './conditions'
import { Feedback } from './Feedback'
import { daysBetween, learn, type WornOutfit } from './learning'
import { pickOutfits, type Outfit } from './pickOutfits'
import { useWorn } from './useWorn'

interface Props {
  forecast: Forecast
  onOpenWardrobe: () => void
}

const RANKS = ['Best match', 'Second choice', 'Third choice']

/** Top to toe, then accessories. */
const ORDER: string[] = GROUPS.flatMap((group) => [...group.categories])

const list = (things: string[]) => new Intl.ListFormat('en-GB').format(things)

export function WhatToWear({ forecast, onOpenWardrobe }: Props) {
  const { items, failed: itemsFailed, load: loadItems } = useItems()
  const { worn, loadFailed, load: loadWorn, busy, problem, wear, rate, undo } = useWorn()
  const [outing, setOuting] = useState(() => defaultOuting(forecast))
  const today = forecast.now.time.slice(0, 10)
  const failed = itemsFailed || loadFailed

  const weather = useMemo(() => readConditions(outingHours(forecast, outing)), [forecast, outing])
  const person = useMemo(() => items && worn && learn(worn, items, outing.date), [items, worn, outing.date])
  const picks = useMemo(
    () => (items && weather && person ? pickOutfits(items, weather, person) : null),
    [items, weather, person],
  )

  const chosen = worn?.find((outfit) => outfit.wornOn === outing.date)
  const earlier = useEarlierOutfit(worn, today)
  const itemsIn = (outfit: WornOutfit) =>
    (items ?? [])
      .filter((item) => outfit.itemIds.includes(item.id))
      .sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category))

  const addClothes = (
    <button type="button" className="primary spaced" onClick={onOpenWardrobe}>
      Add clothes
    </button>
  )

  return (
    <section aria-labelledby="wear-title">
      <h2 id="wear-title">What to wear</h2>
      {earlier && items && (
        <article className="outfit earlier">
          <h3>How was {dayName(earlier.wornOn, today)}’s outfit?</h3>
          <Garments items={itemsIn(earlier)} />
          <Feedback outfit={earlier} disabled={busy} onRate={(feedback) => void rate(earlier.id, feedback)} />
        </article>
      )}
      <OutingPicker forecast={forecast} outing={outing} onChange={setOuting} />
      <p role="status">{problem}</p>

      {failed && (
        <div role="alert">
          <p>Your wardrobe didn’t load. Check your connection, then try again.</p>
          <button type="button" className="primary" onClick={() => void Promise.all([loadItems(), loadWorn()])}>
            Try again
          </button>
        </div>
      )}
      {!picks && !failed && <p role="status">Looking through your wardrobe…</p>}

      {chosen && items && (
        <article className="outfit">
          <h3>{outing.date === today ? 'You’re wearing' : `Planned for ${dayName(outing.date, today)}`}</h3>
          <Garments items={itemsIn(chosen)} />
          {outing.date === today && (
            <Feedback outfit={chosen} disabled={busy} onRate={(feedback) => void rate(chosen.id, feedback)} />
          )}
          {chosen.felt === null && chosen.rating === null && (
            <button type="button" className="quiet" disabled={busy} onClick={() => void undo(chosen.id)}>
              Choose something else
            </button>
          )}
        </article>
      )}

      {!chosen && picks?.status === 'incomplete' && (
        <>
          <p>To put an outfit together, your wardrobe still needs {list(picks.missing)}.</p>
          {addClothes}
        </>
      )}
      {!chosen && picks?.status === 'ready' && (
        <>
          {person && Math.abs(person.warmthOffset) >= 0.75 && (
            <p>
              Picking {person.warmthOffset > 0 ? 'warmer' : 'lighter'} clothes than usual, going by how past
              outfits felt.
            </p>
          )}
          {picks.outfits.map((outfit, i) => (
            <OutfitView
              key={outfit.items.map((item) => item.id).join()}
              title={RANKS[i]!}
              outfit={outfit}
              disabled={busy}
              onWear={() => weather && void wear(outfit, outing.date, weather)}
            />
          ))}
          {picks.gaps.length > 0 && (
            <>
              <p>For weather like this, your wardrobe could use {list(picks.gaps)}.</p>
              {addClothes}
            </>
          )}
        </>
      )}
    </section>
  )
}

/**
 * The latest outfit from the past week still waiting for an answer. It stays put after the
 * first answer, so there's time to give the second.
 */
function useEarlierOutfit(worn: WornOutfit[] | null, today: string): WornOutfit | undefined {
  const [id, setId] = useState<string | null>()
  if (worn && id === undefined) {
    const waiting = worn.find(
      ({ wornOn, felt }) => wornOn < today && daysBetween(wornOn, today) <= 6 && felt === null,
    )
    setId(waiting?.id ?? null)
  }
  return worn?.find((outfit) => outfit.id === id)
}

interface OutfitViewProps {
  title: string
  outfit: Outfit
  disabled: boolean
  onWear: () => void
}

function OutfitView({ title, outfit, disabled, onWear }: OutfitViewProps) {
  return (
    <article className="outfit">
      <h3>{title}</h3>
      {outfit.reasons.length > 0 && <p>{outfit.reasons.join(' ')}</p>}
      {outfit.warnings.length > 0 && (
        <p className="warning">
          <strong>Watch out:</strong> {outfit.warnings.join(' ')}
        </p>
      )}
      <Garments items={outfit.items} />
      <button type="button" className="primary" disabled={disabled} onClick={onWear}>
        Wear this
      </button>
    </article>
  )
}

function Garments({ items }: { items: Item[] }) {
  return (
    <ul className="hangers">
      {items.map((item) => (
        <li key={item.id}>
          <div className="hanger">
            <Picture item={item} />
            <strong>{item.name}</strong>
          </div>
        </li>
      ))}
    </ul>
  )
}

const hourLabel = (hour: number) => `${String(hour % 24).padStart(2, '0')}:00`
const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i)

function OutingPicker({
  forecast: { now, days },
  outing,
  onChange,
}: {
  forecast: Forecast
  outing: Outing
  onChange: (outing: Outing) => void
}) {
  const today = now.time.slice(0, 10)
  const earliest = (date: string) => (date === today ? Number(now.time.slice(11, 13)) : 0)

  return (
    <div className="outing">
      <div>
        <label htmlFor="out-day">Day</label>
        <select
          id="out-day"
          value={outing.date}
          onChange={({ target }) =>
            onChange({ ...outing, date: target.value, from: Math.max(outing.from, earliest(target.value)) })
          }
        >
          {/* The last day is left out because a night out could run past the end of the forecast. */}
          {days.slice(0, -1).map(({ date }) => (
            <option key={date} value={date}>
              {dayName(date, today)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="out-from">Out from</label>
        <select
          id="out-from"
          value={outing.from}
          onChange={({ target }) => {
            const from = Number(target.value)
            // Keep the same end time where possible.
            const length = outing.from + outing.length - from
            onChange({ ...outing, from, length: length >= 1 && length <= 16 ? length : 4 })
          }}
        >
          {range(earliest(outing.date), 23).map((hour) => (
            <option key={hour} value={hour}>
              {hourLabel(hour)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="out-to">Until</label>
        <select
          id="out-to"
          value={outing.length}
          onChange={({ target }) => onChange({ ...outing, length: Number(target.value) })}
        >
          {range(1, 16).map((length) => (
            <option key={length} value={length}>
              {hourLabel(outing.from + length)}
              {outing.from + length >= 24 && ' next day'}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
