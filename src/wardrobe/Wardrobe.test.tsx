import type { User } from '@supabase/supabase-js'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { deleteItem, listItems, saveItem, type Item } from './items'
import { Wardrobe } from './Wardrobe'

vi.mock('../supabase', () => ({ supabase: {} }))
vi.mock('./items')

const user = { id: 'user-1', email: 'me@example.test' } as User
const coat: Item = {
  id: 'coat-1',
  user_id: 'user-1',
  name: 'Navy coat',
  category: 'coat',
  material: 'wool',
  warmth: 7,
  waterproof: false,
  colour: 'navy',
  photo_path: null,
  archived_at: null,
  created_at: '2026-12-13T10:00:00Z',
  photoUrl: null,
}

beforeEach(() => {
  window.scrollTo = vi.fn<() => void>()
  vi.mocked(saveItem).mockResolvedValue()
  vi.mocked(deleteItem).mockResolvedValue()
})
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

test('adds an item, suggesting warmth until it is set by hand', async () => {
  vi.mocked(listItems).mockResolvedValue([])
  render(<Wardrobe user={user} />)
  await userEvent.click(await screen.findByRole('button', { name: 'Add clothes' }))
  await userEvent.type(screen.getByLabelText('Name'), '  Grey jumper ')
  await userEvent.selectOptions(screen.getByLabelText('Type'), 'jumper')
  await userEvent.selectOptions(screen.getByLabelText('Material'), 'wool')
  await userEvent.click(screen.getByRole('button', { name: 'Add to wardrobe' }))

  await screen.findByRole('heading', { name: 'Your wardrobe' })
  expect(saveItem).toHaveBeenCalledWith(
    'user-1',
    { name: 'Grey jumper', category: 'jumper', material: 'wool', warmth: 8, waterproof: false, colour: null },
    null,
    undefined,
  )
})

test('keeps a hand-set warmth when the material changes', async () => {
  vi.mocked(listItems).mockResolvedValue([coat])
  render(<Wardrobe user={user} />)
  await userEvent.click(await screen.findByRole('button', { name: /Navy coat/ }))
  await userEvent.selectOptions(screen.getByLabelText('Material'), 'down')
  screen.getByText('Warmth: 7 out of 10')
})

test('asks before deleting', async () => {
  vi.mocked(listItems).mockResolvedValue([coat])
  render(<Wardrobe user={user} />)
  await userEvent.click(await screen.findByRole('button', { name: /Navy coat/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
  expect(deleteItem).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Delete item' }))
  expect(deleteItem).toHaveBeenCalledWith(coat)
})

test('keeps what was typed when saving fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.mocked(listItems).mockResolvedValue([])
  vi.mocked(saveItem).mockRejectedValue(new Error('offline'))
  render(<Wardrobe user={user} />)
  await userEvent.click(await screen.findByRole('button', { name: 'Add clothes' }))
  await userEvent.type(screen.getByLabelText('Name'), 'Boots')
  await userEvent.click(screen.getByRole('button', { name: 'Add to wardrobe' }))
  await screen.findByText(/wasn’t saved/)
  expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Boots')
})
