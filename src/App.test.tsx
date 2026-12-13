import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, test, vi } from 'vitest'
import { App } from './App'

vi.mock('./supabase', () => ({
  supabase: {
    auth: {
      onAuthStateChange: (listen: (event: string, session: null) => void) => {
        listen('INITIAL_SESSION', null)
        return { data: { subscription: { unsubscribe: () => {} } } }
      },
    },
  },
}))

const forecast = {
  current: {
    time: '2026-12-13T08:15',
    temperature_2m: 7.5,
    apparent_temperature: 4.6,
    weather_code: 3,
    wind_speed_10m: 8,
  },
  hourly: {
    time: ['2026-12-13T08:00', '2026-12-13T09:00'],
    temperature_2m: [7, 9],
    apparent_temperature: [4, 7],
    precipitation_probability: [10, 60],
    precipitation: [0, 1],
    weather_code: [3, 61],
    wind_speed_10m: [8, 8],
    wind_gusts_10m: [17, 17],
    uv_index: [0, 0],
  },
  daily: {
    time: ['2026-12-13'],
    temperature_2m_max: [9],
    temperature_2m_min: [3],
    precipitation_probability_max: [60],
    weather_code: [61],
  },
}
const leeds = { name: 'Leeds', admin1: 'England', country: 'United Kingdom', latitude: 53.8, longitude: -1.55 }

const fetchMock = vi.fn<(url: string) => Promise<Response>>()

beforeEach(() => {
  window.scrollTo = vi.fn<() => void>()
  window.history.replaceState(null, '', '/')
  localStorage.clear()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  cleanup()
  fetchMock.mockReset()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function search(name: string) {
  await userEvent.type(screen.getByLabelText('Town or city'), name)
  await userEvent.click(screen.getByRole('button', { name: 'Search' }))
}

test('search for a place, see its weather, and have it remembered', async () => {
  fetchMock.mockImplementation(async (url) =>
    Response.json(url.includes('geocoding') ? { results: [leeds] } : forecast),
  )
  render(<App />)
  await search('Leeds')
  await userEvent.click(await screen.findByRole('button', { name: /Leeds England/ }))

  await screen.findByRole('heading', { name: 'Leeds feels like 5°' })
  screen.getByText(/Rain likely from 09:00/)

  cleanup()
  render(<App />)
  await screen.findByRole('heading', { name: 'Leeds feels like 5°' })
})

test('says so when no place matches', async () => {
  fetchMock.mockImplementation(async () => Response.json({ generationtime_ms: 0.1 }))
  render(<App />)
  await search('zzzz')
  await screen.findByText(/No places found for “zzzz”/)
})

test('a failed forecast can be retried', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  localStorage.setItem('weathercaster.place', JSON.stringify({ ...leeds, detail: '' }))
  fetchMock.mockResolvedValueOnce(new Response('', { status: 503 }))
  fetchMock.mockImplementation(async () => Response.json(forecast))
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))
  await screen.findByRole('heading', { name: 'Leeds feels like 5°' })
})

test('the wardrobe asks signed-out visitors to sign in', async () => {
  render(<App />)
  await userEvent.click(screen.getByRole('link', { name: 'Wardrobe' }))
  screen.getByRole('heading', { name: 'Sign in to your wardrobe' })
})
