/** Categories, materials and colours. The first two must match the checks in supabase/migrations. */

export const GROUPS = [
  { name: 'Tops', categories: ['t-shirt', 'shirt', 'sweatshirt', 'jumper'] },
  { name: 'Bottoms', categories: ['trousers', 'shorts', 'skirt'] },
  { name: 'Dresses', categories: ['dress'] },
  { name: 'Jackets and coats', categories: ['jacket', 'coat'] },
  { name: 'Shoes', categories: ['shoes', 'boots', 'sandals'] },
  { name: 'Accessories', categories: ['hat', 'scarf', 'gloves'] },
] as const

export type Category = (typeof GROUPS)[number]['categories'][number]

const CATEGORY_WARMTH: Record<Category, number> = {
  't-shirt': 2,
  shirt: 3,
  sweatshirt: 5,
  jumper: 6,
  trousers: 5,
  shorts: 1,
  skirt: 2,
  dress: 3,
  jacket: 6,
  coat: 7,
  shoes: 4,
  boots: 6,
  sandals: 0,
  hat: 5,
  scarf: 6,
  gloves: 6,
}

const MATERIAL_WARMTH = {
  cotton: 0,
  denim: 0,
  linen: -1,
  wool: 2,
  fleece: 2,
  down: 3,
  leather: 1,
  silk: 0,
  synthetic: 0,
  other: 0,
}

export type Material = keyof typeof MATERIAL_WARMTH
export const MATERIALS = Object.keys(MATERIAL_WARMTH) as Material[]

/** A starting point from 0 (barely there) to 10 (deep winter); people can override it per item. */
export const suggestWarmth = (category: Category, material: Material): number =>
  Math.min(10, Math.max(0, CATEGORY_WARMTH[category] + MATERIAL_WARMTH[material]))

export const COLOURS: Record<string, string> = {
  black: '#24262b',
  grey: '#8a9097',
  white: '#ffffff',
  beige: '#d3c3a3',
  brown: '#704d37',
  navy: '#22335c',
  blue: '#3f74b5',
  green: '#4a7350',
  yellow: '#e3b93c',
  orange: '#d9772f',
  red: '#b8433a',
  pink: '#dc94a8',
  purple: '#71518f',
  multicolour: 'linear-gradient(135deg, #b8433a 33%, #e3b93c 33% 66%, #3f74b5 66%)',
}

export const capitalise = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)
