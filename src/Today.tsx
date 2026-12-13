import type { User } from '@supabase/supabase-js'
import { useState } from 'react'
import { PlacePicker } from './location/PlacePicker'
import { loadPlace, savePlace, type Place } from './location/places'
import { WhatToWear } from './outfit/WhatToWear'
import { HourRail } from './weather/HourRail'
import { clock, describeRain, temperatureRange, upcomingHours } from './weather/summary'
import type { Forecast } from './weather/types'
import { useForecast } from './weather/useForecast'
import { Week } from './weather/Week'
import { describeCode } from './weather/weatherCodes'

const HOURS_AHEAD = 12

interface Props {
  /** undefined until we know whether someone is signed in. */
  user: User | null | undefined
  onOpenWardrobe: () => void
}

export function Today({ user, onOpenWardrobe }: Props) {
  const [place, setPlace] = useState(loadPlace)
  const [choosing, setChoosing] = useState(false)

  function pick(next: Place) {
    savePlace(next)
    setPlace(next)
    setChoosing(false)
  }

  return (
    <>
      {!place && <h1>Where are you getting dressed?</h1>}
      {(!place || choosing) && (
        <PlacePicker onPick={pick} onCancel={place ? () => setChoosing(false) : undefined} />
      )}
      {place && (
        <Weather
          key={`${place.latitude},${place.longitude}`}
          place={place}
          user={user}
          onOpenWardrobe={onOpenWardrobe}
          onChangePlace={choosing ? undefined : () => setChoosing(true)}
        />
      )}
    </>
  )
}

interface WeatherProps extends Props {
  place: Place
  onChangePlace?: () => void
}

function Weather({ place, user, onOpenWardrobe, onChangePlace }: WeatherProps) {
  const result = useForecast(place)

  const changePlace = onChangePlace && (
    <button type="button" className="quiet" onClick={onChangePlace}>
      Change place
    </button>
  )

  if (result.status === 'loading') return <p role="status">Getting the forecast for {place.name}…</p>
  if (result.status === 'error') {
    return (
      <div role="alert">
        <p>The forecast didn’t load. Check your connection, then try again.</p>
        <button type="button" className="primary" onClick={result.retry}>
          Try again
        </button>
        {changePlace}
      </div>
    )
  }

  const { forecast } = result
  const hours = upcomingHours(forecast, HOURS_AHEAD)
  return (
    <>
      <div>
        <Now place={place} forecast={forecast} hours={hours} />
        {changePlace}
      </div>
      {user === null && (
        <section>
          <h2>What to wear</h2>
          <p>Sign in and add your clothes to get outfits picked from your own wardrobe.</p>
          <button type="button" className="primary spaced" onClick={onOpenWardrobe}>
            Sign in
          </button>
        </section>
      )}
      {user && <WhatToWear key={user.id} forecast={forecast} onOpenWardrobe={onOpenWardrobe} />}
      <HourRail hours={hours} />
      <Week {...forecast} />
    </>
  )
}

function Now({ place, forecast: { now }, hours }: { place: Place; forecast: Forecast; hours: Forecast['hours'] }) {
  const range = temperatureRange(hours)
  const rain = describeRain(hours)
  return (
    <section>
      <h1>
        {place.name} feels like {Math.round(now.feelsLike)}°
      </h1>
      <p className="lead">
        {describeCode(now.code)}, {Math.round(now.temp)}° on the thermometer.{' '}
        {range &&
          `It will feel coldest at ${clock(range.coldest.time)} (${Math.round(range.coldest.feelsLike)}°) and warmest at ${clock(range.warmest.time)} (${Math.round(range.warmest.feelsLike)}°). `}
        {rain}
      </p>
    </section>
  )
}
