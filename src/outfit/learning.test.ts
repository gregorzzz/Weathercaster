import { describe, expect, test } from 'vitest'
import { readConditions } from './conditions'
import { hour, WARDROBE } from './fixtures'
import { learn, learnWarmth, type Felt, type WornOutfit } from './learning'
import { pickOutfits } from './pickOutfits'

const worn = (wornOn: string, changes: Partial<WornOutfit> = {}): WornOutfit => ({
  id: wornOn,
  wornOn,
  itemIds: [],
  coldMiss: 0,
  warmMiss: 0,
  felt: null,
  rating: null,
  ...changes,
})

describe('personal warmth', () => {
  const after = (...days: [Felt, number][]) =>
    learnWarmth(days.map(([felt, miss], i) => worn(`2026-12-0${i + 1}`, { felt, coldMiss: miss, warmMiss: miss })))

  test('moves towards what was felt, and further when it keeps happening', () => {
    expect(after()).toBe(0)
    expect(after(['too cold', 0])).toBeGreaterThan(0)
    expect(after(['too cold', 0], ['too cold', 1])).toBeGreaterThan(after(['too cold', 0]))
    expect(after(['too hot', 0])).toBeLessThan(0)
  })

  test('learns nothing from being cold in clothes that were too thin for anyone', () => {
    expect(after(['too cold', -5])).toBe(0)
  })

  test('being comfortable in thin clothes means wanting less', () => {
    expect(after(['comfortable', -5])).toBeLessThan(0)
  })

  test('stays put once outfits feel right', () => {
    const cold = after(['too cold', 0], ['too cold', 1])
    expect(after(['too cold', 0], ['too cold', 1], ['comfortable', cold])).toBe(cold)
  })

  test('never runs away', () => {
    expect(after(...Array.from({ length: 9 }, (): [Felt, number] => ['too cold', 20]))).toBe(5)
  })

  test('reads outfits in date order, whatever order they arrive in', () => {
    const days = [worn('2026-12-01', { felt: 'too cold' }), worn('2026-12-02', { felt: 'too hot' })]
    expect(learnWarmth(days)).toBe(learnWarmth([...days].reverse()))
  })
})

describe('picks change with experience', () => {
  const cool = readConditions([hour('08:00', 8), hour('14:00', 10)])!
  const pick = (history: WornOutfit[]) => {
    const picks = pickOutfits(WARDROBE, cool, learn(history, WARDROBE, '2026-12-13'))
    if (picks.status !== 'ready') throw new Error('incomplete')
    return picks.outfits[0]!
  }
  const ids = (history: WornOutfit[]) => pick(history).items.map((item) => item.id)
  const isTop = (id: string) => ['White tee', 'Black tee', 'Linen shirt', 'Oxford shirt', 'Grey sweatshirt', 'Wool jumper'].includes(id)

  test('someone who keeps feeling cold gets warmer outfits', () => {
    const cold = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04'].map((date, i) =>
      worn(date, { felt: 'too cold', coldMiss: i, warmMiss: i }),
    )
    expect(pick(cold).coldMiss).toBeGreaterThan(pick([]).coldMiss + 1)
  })

  test('yesterday’s tops get a rest', () => {
    const first = ids([])
    const next = ids([worn('2026-12-12', { itemIds: first })])
    expect(next.filter(isTop).some((id) => first.includes(id))).toBe(false)
  })

  test('disliked clothes drop out, and come back once rated well', () => {
    const top = ids([]).find(isTop)!
    const rated = (rating: number) => ids(['2026-11-01', '2026-11-08'].map((d) => worn(d, { itemIds: [top], rating })))
    expect(rated(1)).not.toContain(top)
    expect(rated(5)).toContain(top)
  })

  test('a tiny wardrobe still gets an outfit the day after', () => {
    const small = WARDROBE.filter((item) => ['White tee', 'Jeans', 'Trainers'].includes(item.id))
    const history = [worn('2026-12-12', { itemIds: small.map((item) => item.id), rating: 1 })]
    expect(pickOutfits(small, cool, learn(history, small, '2026-12-13')).status).toBe('ready')
  })
})
