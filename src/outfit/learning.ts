import type { Item } from '../wardrobe/items'

export const FELT = ['too cold', 'comfortable', 'too hot'] as const
export type Felt = (typeof FELT)[number]

export interface WornOutfit {
  id: string
  /** "2026-12-13" */
  wornOn: string
  itemIds: string[]
  /** Warmth over (+) or under (-) the usual target, at the coldest and warmest hour. */
  coldMiss: number
  warmMiss: number
  felt: Felt | null
  /** 1 (not again) to 5 (love it). */
  rating: number | null
}

export interface Preferences {
  /** Extra warmth this person wants (+), or how much less (-). */
  warmthOffset: number
  /** Added to the cost of an item: negative for favourites, positive for things worn lately. */
  itemCosts: Map<string, number>
}

export const NO_PREFERENCES: Preferences = { warmthOffset: 0, itemCosts: new Map() }

const MAX_OFFSET = 5

/**
 * Each outfit's feedback implies a range the offset should be in: someone who was cold in an
 * outfit that should have been warm enough needs more than usual. If the offset is outside
 * that range, move part of the way there, so one odd day doesn't change everything.
 */
export function learnWarmth(history: WornOutfit[]): number {
  let offset = 0
  for (const { felt, coldMiss, warmMiss } of byDate(history)) {
    let low = -Infinity
    let high = Infinity
    if (felt === 'too cold') low = coldMiss + 2.5
    else if (felt === 'too hot') high = warmMiss - 2.5
    else if (felt === 'comfortable') [low, high] = [coldMiss - 1.5, coldMiss + 1.5]
    const nearest = Math.min(high, Math.max(low, offset))
    offset += 0.4 * (nearest - offset)
  }
  return Math.min(MAX_OFFSET, Math.max(-MAX_OFFSET, offset))
}

const byDate = (history: WornOutfit[]) => [...history].sort((a, b) => a.wornOn.localeCompare(b.wornOn))

const TOPS = new Set(['t-shirt', 'shirt', 'sweatshirt', 'jumper', 'dress'])
const BOTTOMS = new Set(['trousers', 'shorts', 'skirt'])

/** Tops need a rest and a wash; trousers less so; coats and shoes can be worn every day. */
function recencyCost(category: string, daysApart: number): number {
  if (TOPS.has(category)) return daysApart <= 1 ? 3 : daysApart <= 3 ? 1.5 : daysApart <= 6 ? 0.6 : 0
  if (BOTTOMS.has(category)) return daysApart <= 1 ? 1 : daysApart <= 3 ? 0.4 : 0
  return 0
}

/** A few ratings count for more than one, up to 1.2 either way. */
function ratingCost(ratings: number[]): number {
  if (ratings.length === 0) return 0
  const average = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
  return -0.6 * (average - 3) * (ratings.length / (ratings.length + 1))
}

export const daysBetween = (a: string, b: string): number =>
  Math.abs(Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000

/** What past outfits say about dressing on `date`. */
export function learn(history: WornOutfit[], wardrobe: Item[], date: string): Preferences {
  const itemCosts = new Map<string, number>()
  for (const { id, category } of wardrobe) {
    const worn = history.filter((outfit) => outfit.itemIds.includes(id))
    if (worn.length === 0) continue
    const nearest = Math.min(...worn.map((outfit) => daysBetween(outfit.wornOn, date)))
    const ratings = worn.flatMap((outfit) => outfit.rating ?? [])
    itemCosts.set(id, recencyCost(category, nearest) + ratingCost(ratings))
  }
  return { warmthOffset: learnWarmth(history), itemCosts }
}
