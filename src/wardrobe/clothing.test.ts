import { expect, test } from 'vitest'
import schema from '../../supabase/migrations/20261213000000_wardrobe.sql?raw'
import { GROUPS, MATERIALS, suggestWarmth } from './clothing'

function allowedInDatabase(column: string): string[] {
  const list = schema.match(new RegExp(`check \\(${column} in \\(([^)]+)\\)`))?.[1] ?? ''
  return [...list.matchAll(/'([^']+)'/g)].map((match) => match[1]!).sort()
}

test('offers exactly the types and materials the database accepts', () => {
  expect(GROUPS.flatMap((group) => [...group.categories]).sort()).toEqual(allowedInDatabase('category'))
  expect([...MATERIALS].sort()).toEqual(allowedInDatabase('material'))
})

test('suggests warmth from type and material, within 0 to 10', () => {
  expect(suggestWarmth('jumper', 'wool')).toBeGreaterThan(suggestWarmth('jumper', 'cotton'))
  expect(suggestWarmth('coat', 'down')).toBe(10)
  expect(suggestWarmth('sandals', 'linen')).toBe(0)
})
