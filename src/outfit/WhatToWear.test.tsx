import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { listItems } from '../wardrobe/items'
import type { Forecast } from '../weather/types'
import { hour, item, WARDROBE } from './fixtures'
import { listWorn, removeWorn, saveFeedback, wearOutfit } from './history'
import type { WornOutfit } from './learning'
import { WhatToWear } from './WhatToWear'

vi.mock('../wardrobe/items')
vi.mock('./history')

// Today is cold and dry; tomorrow is hot.
const forecast: Forecast = {
  now: { time: '2026-12-13T09:10', temp: 3, feelsLike: 1, code: 3, windKmh: 10 },
  hours: ['2026-12-13', '2026-12-14', '2026-12-15'].flatMap((date, day) =>
    Array.from({ length: 24 }, (_, h) => {
      const time = `${String(h).padStart(2, '0')}:00`
      return { ...hour(time, day === 0 ? 1 : 30), time: `${date}T${time}` }
    }),
  ),
  days: ['2026-12-13', '2026-12-14', '2026-12-15'].map((date) => ({ date, min: 1, max: 30, rainChance: 0, code: 3 })),
}

const past: WornOutfit = {
  id: 'outfit-1',
  wornOn: '2026-12-12',
  itemIds: ['White tee', 'Jeans'],
  coldMiss: 0,
  warmMiss: 0,
  felt: null,
  rating: null,
}

beforeEach(() => {
  vi.mocked(listWorn).mockResolvedValue([])
  vi.mocked(saveFeedback).mockResolvedValue()
  vi.mocked(removeWorn).mockResolvedValue()
})
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

test('suggests outfits, and changes them when the day changes', async () => {
  vi.mocked(listItems).mockResolvedValue(WARDROBE)
  render(<WhatToWear forecast={forecast} onOpenWardrobe={() => {}} />)
  await screen.findByRole('heading', { name: 'Best match' })
  expect(screen.queryByText('Shorts')).toBeNull()

  await userEvent.selectOptions(screen.getByLabelText('Day'), 'Monday')
  expect(screen.getAllByText('Shorts').length).toBeGreaterThan(0)
})

test('changing the start keeps the end time', async () => {
  vi.mocked(listItems).mockResolvedValue(WARDROBE)
  render(<WhatToWear forecast={forecast} onOpenWardrobe={() => {}} />)
  const end = () => screen.getByLabelText<HTMLSelectElement>('Until').selectedOptions[0]!.textContent
  await screen.findByRole('heading', { name: 'Best match' })
  expect(end()).toBe('18:00')
  await userEvent.selectOptions(screen.getByLabelText('Out from'), '12:00')
  expect(end()).toBe('18:00')
})

test('with too few clothes, says what is missing and leads to the wardrobe', async () => {
  vi.mocked(listItems).mockResolvedValue([item('Tee', 't-shirt')])
  const open = vi.fn<() => void>()
  render(<WhatToWear forecast={forecast} onOpenWardrobe={open} />)
  await screen.findByText(/still needs something for your legs and shoes/)
  await userEvent.click(screen.getByRole('button', { name: 'Add clothes' }))
  expect(open).toHaveBeenCalled()
})

test('wearing an outfit saves it, asks how it felt, and can be undone until then', async () => {
  vi.mocked(listItems).mockResolvedValue(WARDROBE)
  vi.mocked(wearOutfit).mockImplementation(async (outfit, date) => ({
    ...past,
    id: 'new',
    wornOn: date,
    itemIds: outfit.items.map((i) => i.id),
  }))
  render(<WhatToWear forecast={forecast} onOpenWardrobe={() => {}} />)
  await userEvent.click((await screen.findAllByRole('button', { name: 'Wear this' }))[0]!)
  await screen.findByRole('heading', { name: 'You’re wearing' })
  expect(vi.mocked(wearOutfit).mock.calls[0]![1]).toBe('2026-12-13')
  expect(screen.queryByRole('heading', { name: 'Best match' })).toBeNull()

  screen.getByRole('button', { name: 'Choose something else' })
  await userEvent.click(screen.getByRole('button', { name: 'Too cold' }))
  expect(saveFeedback).toHaveBeenCalledWith('new', { felt: 'too cold' })
  expect(screen.getByRole('button', { name: 'Too cold' }).getAttribute('aria-pressed')).toBe('true')
  expect(screen.queryByRole('button', { name: 'Choose something else' })).toBeNull()
})

test('asks about an earlier outfit, and leaves time for both answers', async () => {
  vi.mocked(listItems).mockResolvedValue(WARDROBE)
  vi.mocked(listWorn).mockResolvedValue([past])
  render(<WhatToWear forecast={forecast} onOpenWardrobe={() => {}} />)
  await screen.findByRole('heading', { name: 'How was Saturday’s outfit?' })
  await userEvent.click(screen.getByRole('button', { name: 'Comfortable' }))
  await userEvent.click(screen.getByRole('button', { name: 'Love it' }))
  expect(saveFeedback).toHaveBeenLastCalledWith('outfit-1', { rating: 5 })
})

test('shows a problem, and keeps the picks, when saving fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.mocked(listItems).mockResolvedValue(WARDROBE)
  vi.mocked(wearOutfit).mockRejectedValue(new Error('offline'))
  render(<WhatToWear forecast={forecast} onOpenWardrobe={() => {}} />)
  await userEvent.click((await screen.findAllByRole('button', { name: 'Wear this' }))[0]!)
  await screen.findByText(/wasn’t saved/)
  screen.getByRole('heading', { name: 'Best match' })
})
