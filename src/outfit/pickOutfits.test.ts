import { describe, expect, test } from 'vitest'
import type { Item } from '../wardrobe/items'
import type { HourForecast } from '../weather/types'
import { readConditions } from './conditions'
import { hour, item, WARDROBE } from './fixtures'
import { pickOutfits } from './pickOutfits'

const RAIN = { rainChance: 80, precipitationMm: 2, code: 63 }

function pick(hours: HourForecast[], wardrobe: Item[] = WARDROBE) {
  const picks = pickOutfits(wardrobe, readConditions(hours)!)
  if (picks.status !== 'ready') throw new Error(`Incomplete: ${picks.missing.join(', ')}`)
  const best = picks.outfits[0]!
  return { ...picks, best, categories: best.items.map((i) => i.category), names: best.items.map((i) => i.name) }
}

describe('dresses for the weather', () => {
  test('freezing: layers, a coat, boots and every warm accessory', () => {
    const { categories, best } = pick([hour('08:00', -8), hour('14:00', -2)])
    expect(categories).toEqual(expect.arrayContaining(['jumper', 'coat', 'trousers', 'boots', 'scarf', 'hat', 'gloves']))
    expect(best.warnings).toEqual([])
  })

  test('heatwave: one light layer, shorts and a sun hat instead of a beanie', () => {
    const { categories, names } = pick([hour('10:00', 29), hour('14:00', 35, { uv: 8 })])
    expect(categories).toEqual(['t-shirt', 'shorts', 'sandals', 'hat'])
    expect(names).toContain('Straw hat')
  })

  test('cold morning, mild afternoon: says what to take off and when', () => {
    const { best } = pick([hour('07:00', 4), hour('14:00', 14)])
    expect(best.reasons[0]).toMatch(/^Wear .+ for 4° at 07:00, and take it off by 14:00, when it feels like 14°\.$/)
  })

  test('mild and dry: no full coat', () => {
    expect(pick([hour('08:00', 10), hour('14:00', 14)]).categories).not.toContain('coat')
  })
})

describe('rain', () => {
  test.each([
    ['cold', 5, 8],
    ['warm', 18, 22],
  ])('%s: every suggestion has a waterproof layer', (_name, low, high) => {
    const { outfits } = pick([hour('08:00', low), hour('12:00', high, RAIN)])
    for (const outfit of outfits) {
      expect(outfit.items.some((i) => ['jacket', 'coat'].includes(i.category) && i.waterproof)).toBe(true)
      expect(outfit.reasons.join(' ')).toMatch(/rain is likely from 12:00/)
    }
  })

  test('never says to take off a raincoat while it rains', () => {
    const { best } = pick([hour('08:00', 14), hour('12:00', 22, RAIN)])
    const rainCoat = best.items.find((i) => i.waterproof && i.category === 'jacket')!
    expect(best.reasons.join(' ')).not.toMatch(new RegExp(`Wear [^.]*${rainCoat.name}[^.]*take`))
    expect(best.reasons.join(' ')).not.toContain('nothing to take off')
  })

  test('nothing waterproof: still suggests an outfit, warns, and names the gap', () => {
    const { best, gaps } = pick(
      [hour('08:00', 8), hour('12:00', 10, RAIN)],
      WARDROBE.filter((i) => !i.waterproof),
    )
    expect(best.warnings.join(' ')).toMatch(/Not waterproof.*umbrella/)
    expect(gaps).toContain('a waterproof jacket or coat')
  })
})

describe('small wardrobes', () => {
  const mild = [hour('08:00', 18), hour('14:00', 21)]
  const tee = item('Tee', 't-shirt')
  const jeans = item('Jeans', 'trousers', 'denim')

  test('empty, or just one T-shirt: lists what is missing', () => {
    const weather = readConditions(mild)!
    expect(pickOutfits([], weather)).toEqual({
      status: 'incomplete',
      missing: ['a top', 'something for your legs', 'shoes'],
    })
    expect(pickOutfits([tee], weather)).toEqual({
      status: 'incomplete',
      missing: ['something for your legs', 'shoes'],
    })
  })

  test('no shoes yet: suggests the rest and asks for shoes', () => {
    const { names, outfits, gaps } = pick(mild, [tee, jeans])
    expect(names).toEqual(['Tee', 'Jeans'])
    expect(outfits).toHaveLength(1)
    expect(gaps).toEqual(['shoes'])
  })

  test('a dress counts as a whole outfit', () => {
    expect(pick(mild, [item('Dress', 'dress'), item('Shoes', 'shoes')]).names).toEqual(['Dress', 'Shoes'])
  })

  test('too thin for the cold: warns instead of pretending', () => {
    const { best, gaps } = pick([hour('08:00', 0), hour('14:00', 3)], [tee, jeans, item('Shoes', 'shoes')])
    expect(best.warnings.join(' ')).toMatch(/You may be cold at 08:00/)
    expect(best.reasons).toEqual([])
    expect(gaps).toContain('a warmer layer, such as a jumper or coat')
  })
})

test('alternatives are different clothes, not just different shoes', () => {
  const { outfits } = pick([hour('08:00', 12), hour('14:00', 17)])
  expect(outfits).toHaveLength(3)
  const clothes = outfits.map((outfit) =>
    outfit.items
      .filter((i) => ['t-shirt', 'shirt', 'sweatshirt', 'jumper', 'trousers', 'shorts'].includes(i.category))
      .map((i) => i.id)
      .sort()
      .join(),
  )
  expect(new Set(clothes).size).toBe(3)
})

test('avoids clashing colours when the warmth is the same', () => {
  const { names } = pick(
    [hour('08:00', 20), hour('14:00', 23)],
    [
      item('Orange tee', 't-shirt', 'cotton', { colour: 'orange' }),
      item('White tee', 't-shirt', 'cotton', { colour: 'white' }),
      item('Green trousers', 'trousers', 'cotton', { colour: 'green' }),
      item('Pink shoes', 'shoes', 'cotton', { colour: 'pink' }),
    ],
  )
  expect(names).toContain('White tee')
})

test('handles a very large wardrobe quickly', () => {
  const big = Array.from({ length: 15 }, (_, i) => WARDROBE.map((w) => ({ ...w, id: `${w.id}-${i}` }))).flat()
  const start = performance.now()
  expect(pick([hour('07:00', 4), hour('14:00', 14)], big).outfits).toHaveLength(3)
  expect(performance.now() - start).toBeLessThan(2000)
})
