import { suggestWarmth, type Category, type Material } from '../wardrobe/clothing'
import type { Item } from '../wardrobe/items'
import type { HourForecast } from '../weather/types'

/** Test helpers. */

export const item = (
  name: string,
  category: Category,
  material: Material = 'cotton',
  changes: Partial<Item> = {},
): Item => ({
  id: name,
  user_id: 'user-1',
  name,
  category,
  material,
  warmth: suggestWarmth(category, material),
  waterproof: false,
  colour: null,
  photo_path: null,
  archived_at: null,
  created_at: '2026-12-13T10:00:00Z',
  photoUrl: null,
  ...changes,
})

export const hour = (time: string, feelsLike: number, changes: Partial<HourForecast> = {}): HourForecast => ({
  time: `2026-12-13T${time}`,
  temp: feelsLike,
  feelsLike,
  rainChance: 0,
  precipitationMm: 0,
  code: 3,
  windKmh: 10,
  gustKmh: 20,
  uv: 0,
  ...changes,
})

export const WARDROBE: Item[] = [
  item('White tee', 't-shirt', 'cotton', { colour: 'white' }),
  item('Black tee', 't-shirt', 'cotton', { colour: 'black' }),
  item('Linen shirt', 'shirt', 'linen', { colour: 'blue' }),
  item('Oxford shirt', 'shirt', 'cotton', { colour: 'white' }),
  item('Grey sweatshirt', 'sweatshirt', 'cotton', { colour: 'grey' }),
  item('Wool jumper', 'jumper', 'wool', { colour: 'green' }),
  item('Jeans', 'trousers', 'denim', { colour: 'blue' }),
  item('Chinos', 'trousers', 'cotton', { colour: 'beige' }),
  item('Wool trousers', 'trousers', 'wool', { colour: 'grey' }),
  item('Shorts', 'shorts', 'cotton', { colour: 'navy' }),
  item('Denim jacket', 'jacket', 'denim', { colour: 'blue' }),
  item('Rain jacket', 'jacket', 'synthetic', { colour: 'yellow', waterproof: true }),
  item('Wool coat', 'coat', 'wool', { colour: 'navy' }),
  item('Parka', 'coat', 'down', { colour: 'black', waterproof: true }),
  item('Trainers', 'shoes', 'synthetic', { colour: 'white' }),
  item('Leather boots', 'boots', 'leather', { colour: 'brown', waterproof: true }),
  item('Sandals', 'sandals', 'leather', { colour: 'brown' }),
  item('Beanie', 'hat', 'wool', { colour: 'grey' }),
  item('Straw hat', 'hat', 'linen', { colour: 'beige' }),
  item('Scarf', 'scarf', 'wool', { colour: 'red' }),
  item('Gloves', 'gloves', 'leather', { colour: 'black' }),
]
