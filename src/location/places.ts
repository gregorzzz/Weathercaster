export interface Place {
  name: string
  /** Region and country, to tell apart places that share a name. */
  detail: string
  latitude: number
  longitude: number
}

interface ApiPlace {
  name: string
  admin1?: string
  country?: string
  latitude: number
  longitude: number
}

export async function searchPlaces(query: string): Promise<Place[]> {
  const params = new URLSearchParams({ name: query, count: '6', language: 'en' })
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`)
  if (!response.ok) throw new Error(`Place search failed with status ${response.status}`)
  // `results` is left out entirely when nothing matches.
  const { results = [] } = (await response.json()) as { results?: ApiPlace[] }
  return results.map(({ name, admin1, country, latitude, longitude }) => ({
    name,
    detail: [admin1, country].filter(Boolean).join(', '),
    latitude,
    longitude,
  }))
}

/** Rounded to about 1 km: plenty for a forecast, without sharing an exact address. */
export function currentPlace(): Promise<Place> {
  const round = (degrees: number) => Math.round(degrees * 100) / 100
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation is not available'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          name: 'Your location',
          detail: '',
          latitude: round(coords.latitude),
          longitude: round(coords.longitude),
        }),
      reject,
      { timeout: 10_000, maximumAge: 600_000 },
    )
  })
}

const KEY = 'weathercaster.place'

export function loadPlace(): Place | null {
  try {
    const place = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Place | null
    return place && Number.isFinite(place.latitude) && Number.isFinite(place.longitude) ? place : null
  } catch {
    return null
  }
}

export function savePlace(place: Place): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(place))
  } catch {
    // Storage can be blocked or full. The app still works; it just won't remember the place.
  }
}
