import { useCallback, useEffect, useState } from 'react'
import type { Place } from '../location/places'
import { fetchForecast } from './openMeteo'
import type { Forecast } from './types'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; forecast: Forecast }

export function useForecast({ latitude, longitude }: Place): State & { retry: () => void } {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setState({ status: 'loading' })
    fetchForecast({ latitude, longitude }, controller.signal).then(
      (forecast) => {
        if (!controller.signal.aborted) setState({ status: 'ready', forecast })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        console.error(error)
        setState({ status: 'error' })
      },
    )
    return () => controller.abort()
  }, [latitude, longitude, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { ...state, retry }
}
