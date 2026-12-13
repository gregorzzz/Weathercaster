import { useState, type FormEvent } from 'react'
import { currentPlace, searchPlaces, type Place } from './places'

interface Props {
  onPick: (place: Place) => void
  onCancel?: () => void
}

export function PlacePicker({ onPick, onCancel }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Place[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function search(event: FormEvent) {
    event.preventDefault()
    const name = query.trim()
    if (!name) return
    setBusy(true)
    setMessage('')
    try {
      const found = await searchPlaces(name)
      setResults(found)
      if (found.length === 0) setMessage(`No places found for “${name}”. Check the spelling or try a nearby town.`)
    } catch {
      setResults([])
      setMessage('Place search isn’t responding. Check your connection and search again.')
    } finally {
      setBusy(false)
    }
  }

  async function locate() {
    setBusy(true)
    setMessage('')
    try {
      onPick(await currentPlace())
    } catch {
      setMessage('Your browser didn’t share a location. Search for your town instead.')
      setBusy(false)
    }
  }

  return (
    <section className="picker" aria-label="Choose a place">
      <form onSubmit={search} role="search">
        <label htmlFor="place">Town or city</label>
        <div className="picker-row">
          <input
            id="place"
            type="search"
            autoComplete="address-level2"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button type="submit" className="primary" disabled={busy}>
            Search
          </button>
        </div>
      </form>

      <p role="status" className="picker-message">
        {message}
      </p>

      {results.length > 0 && (
        <ul className="picker-results">
          {results.map((place) => (
            <li key={`${place.latitude},${place.longitude}`}>
              <button type="button" onClick={() => onPick(place)}>
                <strong>{place.name}</strong> {place.detail}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="picker-row">
        <button type="button" className="quiet" onClick={locate} disabled={busy}>
          Use my location
        </button>
        {onCancel && (
          <button type="button" className="quiet" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </section>
  )
}
