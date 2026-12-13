import type { Item } from '../wardrobe/items'
import { clock } from '../weather/summary'
import type { Conditions } from './conditions'
import { NO_PREFERENCES, type Preferences } from './learning'

/**
 * Scores outfits by cost: 0 is ideal, and each mismatch with the weather adds to it.
 * Unsuitable clothes get a high cost rather than being banned, so a small wardrobe still
 * gets the best outfit it can make, along with a warning about what's wrong with it.
 */

export interface Outfit {
  /** In the order you'd put them on. */
  items: Item[]
  cost: number
  /** Warmth over (+) or under (-) what most people would want, before personal adjustments. */
  coldMiss: number
  warmMiss: number
  reasons: string[]
  warnings: string[]
}

export type Picks =
  | { status: 'incomplete'; missing: string[] }
  | { status: 'ready'; outfits: Outfit[]; gaps: string[] }

type Curve = [feelsLike: number, warmth: number][]

/** How much warmth each part of the body wants as it gets warmer, on the items' 0–10 scale. */
const TORSO: Curve = [[-10, 23], [0, 18], [5, 15], [10, 12], [14, 9], [18, 5], [22, 3], [28, 2]]
const LEGS: Curve = [[-5, 7], [5, 6], [15, 4.5], [20, 3], [26, 1]]
const FEET: Curve = [[0, 7], [10, 4], [20, 4], [26, 1]]

function wanted(curve: Curve, feelsLike: number): number {
  const after = curve.findIndex(([temp]) => temp >= feelsLike)
  if (after === 0) return curve[0]![1]
  if (after < 0) return curve[curve.length - 1]![1]
  const [lowTemp, lowWarmth] = curve[after - 1]!
  const [highTemp, highWarmth] = curve[after]!
  return lowWarmth + ((feelsLike - lowTemp) / (highTemp - lowTemp)) * (highWarmth - lowWarmth)
}

/** One point either way goes unnoticed, and being cold is a little worse than being warm. */
const discomfort = (miss: number): number => (miss < 0 ? 1.2 * Math.max(0, -miss - 1) : Math.max(0, miss - 1))

/** Past this many points off, it's worth warning about. */
const NOTICEABLE = 3

interface Fit {
  /** How many layers to keep on, counting from the skin. */
  worn: number
  /** Warmth over (+) or under (-) what's wanted. */
  miss: number
  cost: number
}

function bestFit(layers: Item[], feelsLike: number, { warmthOffset }: Preferences): Fit {
  const target = wanted(TORSO, feelsLike) + warmthOffset
  let warmth = 0
  let best: Fit | null = null
  for (const [i, layer] of layers.entries()) {
    warmth += layer.warmth
    const miss = warmth - target
    const cost = discomfort(miss)
    if (!best || cost < best.cost || (cost === best.cost && Math.abs(miss) < Math.abs(best.miss))) {
      best = { worn: i + 1, miss, cost }
    }
  }
  return best!
}

interface Torso {
  layers: Item[]
  outer: Item | null
  cold: Fit
  warm: Fit
  cost: number
}

const itemCost = (item: Item, { itemCosts }: Preferences): number => itemCosts.get(item.id) ?? 0

function scoreTorso(inner: Item[], outer: Item | null, weather: Conditions, person: Preferences): Torso {
  const layers = outer ? [...inner, outer] : inner
  const cold = bestFit(layers, weather.coldest.feelsLike, person)
  const warm = bestFit(layers, weather.warmest.feelsLike, person)
  let cost = cold.cost + 0.7 * warm.cost + 0.2 * layers.length
  for (const layer of layers) cost += itemCost(layer, person)

  // Layers you'd carry around all day, unless it's a coat that's there for the rain.
  for (const layer of layers.slice(cold.worn)) {
    const forRain = layer === outer && layer.waterproof && weather.rain !== 'unlikely'
    cost += forRain ? 0.5 + 0.15 * layer.warmth : 1.5
  }
  // A full coat looks out of place on a mild day, even when the numbers add up.
  if (outer?.category === 'coat' && weather.coldest.feelsLike > 8) cost += 0.8
  if (!outer?.waterproof) {
    if (weather.rain === 'likely') cost += outer ? 4 : 6
    if (weather.rain === 'possible') cost += outer ? 1 : 2
  }
  return { layers, outer, cold, warm, cost }
}

const midpoint = ({ coldest, warmest }: Conditions) => (coldest.feelsLike + warmest.feelsLike) / 2

const legsMiss = (item: Item, weather: Conditions) => item.warmth - wanted(LEGS, midpoint(weather))

function scoreShoes(item: Item, weather: Conditions): number {
  let cost = 0.6 * discomfort(item.warmth - wanted(FEET, midpoint(weather)))
  if (!item.waterproof) {
    if (weather.rain === 'likely') cost += weather.snow ? 2.5 : 1.5
    if (weather.rain === 'possible') cost += 0.5
  }
  if (item.category === 'sandals' && (weather.rain === 'likely' || weather.coldest.feelsLike < 14)) cost += 4
  return cost
}

const NEUTRAL = new Set(['black', 'grey', 'white', 'beige', 'brown', 'navy'])

/** Neutrals and denim go with anything. One strong colour is fine, two compete, three clash. */
function scoreColours(items: Item[]): number {
  const strong = items.filter(
    ({ colour, material }) => colour && !NEUTRAL.has(colour) && !(colour === 'blue' && material === 'denim'),
  )
  const patterned = strong.filter(({ colour }) => colour === 'multicolour').length
  const distinct = new Set(strong.map(({ colour }) => colour)).size
  if (patterned > 1 || distinct > 2) return 2.5
  return distinct === 2 ? 1 : 0
}

function chooseAccessories(items: Item[], weather: Conditions): Item[] {
  const cold = weather.coldest.feelsLike
  const warmest = (category: string) =>
    items
      .filter((item) => item.category === category && item.warmth >= 5)
      .sort((a, b) => b.warmth - a.warmth)[0]
  const sunHat = items.find((item) => item.category === 'hat' && item.warmth < 5)
  return [
    cold <= 6 && warmest('scarf'),
    cold <= 4 ? warmest('hat') : weather.uv >= 6 && sunHat,
    cold <= 3 && warmest('gloves'),
  ].filter((item) => !!item)
}

const cheapest = <T extends { cost: number }>(options: T[], count: number): T[] =>
  [...options].sort((a, b) => a.cost - b.cost).slice(0, count)

interface Candidate {
  torso: Torso
  bottom: Item | null
  shoes: Item | null
  cost: number
}

export function pickOutfits(
  wardrobe: Item[],
  weather: Conditions,
  person: Preferences = NO_PREFERENCES,
  count = 3,
): Picks {
  const of = (...categories: string[]) => wardrobe.filter((item) => categories.includes(item.category))
  const bases = of('t-shirt', 'shirt')
  const mids = of('sweatshirt', 'jumper')
  const bottoms = of('trousers', 'shorts', 'skirt')
  const dresses = of('dress')
  const outers = of('jacket', 'coat')
  const shoes = of('shoes', 'boots', 'sandals')

  if (dresses.length === 0 && (bottoms.length === 0 || bases.length + mids.length === 0)) {
    return {
      status: 'incomplete',
      missing: [
        ...(bases.length + mids.length === 0 ? ['a top'] : []),
        ...(bottoms.length === 0 ? ['something for your legs'] : []),
        ...(shoes.length === 0 ? ['shoes'] : []),
      ],
    }
  }

  const dress = (inner: Item[][]) =>
    inner.flatMap((layers) => [null, ...outers].map((outer) => scoreTorso(layers, outer, weather, person)))

  // Every combination would run to millions in a big wardrobe, so only good parts get combined.
  const tops = cheapest(
    dress([...bases.map((b) => [b]), ...mids.map((m) => [m]), ...bases.flatMap((b) => mids.map((m) => [b, m]))]),
    40,
  )
  const dressed = cheapest(dress(dresses.flatMap((d) => [[d], ...mids.map((m) => [d, m])])), 15)
  const legs = cheapest(
    bottoms.map((item) => ({ item, cost: 0.8 * discomfort(legsMiss(item, weather)) + itemCost(item, person) })),
    12,
  )
  const feet: { item: Item | null; cost: number }[] = cheapest(
    shoes.map((item) => ({ item, cost: scoreShoes(item, weather) + itemCost(item, person) })),
    6,
  )
  if (feet.length === 0) feet.push({ item: null, cost: 0 })

  const candidates: Candidate[] = []
  const add = (torso: Torso, bottom: Item | null, legsCost: number) => {
    for (const { item: pair, cost } of feet) {
      const visible = [...torso.layers, bottom, pair].filter((item) => item !== null)
      candidates.push({
        torso,
        bottom,
        shoes: pair,
        cost: torso.cost + legsCost + cost + scoreColours(visible),
      })
    }
  }
  for (const torso of tops) for (const { item, cost } of legs) add(torso, item, cost)
  for (const torso of dressed) add(torso, null, 0.8 * discomfort(legsMiss(torso.layers[0]!, weather)))

  const chosen = chooseVaried(candidates, count)
  const accessories = chooseAccessories(wardrobe, weather)
  return {
    status: 'ready',
    outfits: chosen.map((candidate) => describe(candidate, accessories, weather, person)),
    gaps: findGaps(chosen[0]!, shoes, outers, weather),
  }
}

/** The best outfit, then others that are nearly as good without being the same clothes again. */
function chooseVaried(candidates: Candidate[], count: number): Candidate[] {
  const sorted = [...candidates].sort((a, b) => a.cost - b.cost)
  const best = sorted[0]!
  const chosen = [best]
  const main = ({ torso, bottom }: Candidate) =>
    [...torso.layers.filter((layer) => layer !== torso.outer), bottom].filter((item) => item !== null)

  while (chosen.length < count) {
    let next: Candidate | null = null
    let nextCost = best.cost + 5
    for (const candidate of sorted) {
      if (candidate.cost >= nextCost) break
      const items = main(candidate)
      const repeats = chosen.map((other) => items.filter((item) => main(other).includes(item)).length)
      const isNew = chosen.every((other, i) => repeats[i]! < Math.max(items.length, main(other).length))
      const cost = candidate.cost + 1.2 * Math.max(...repeats)
      if (isNew && cost < nextCost) {
        next = candidate
        nextCost = cost
      }
    }
    if (!next) break
    chosen.push(next)
  }
  return chosen
}

const degrees = (feelsLike: number) => `${Math.round(feelsLike)}°`
const names = (items: Item[]) => items.map((item) => item.name).join(' and ')

function describe(
  { torso, bottom, shoes, cost }: Candidate,
  accessories: Item[],
  weather: Conditions,
  { warmthOffset }: Preferences,
): Outfit {
  const { layers, outer, cold, warm } = torso
  const { coldest, warmest } = weather
  const reasons: string[] = []
  const warnings: string[] = []
  const wet = weather.snow ? 'snow' : 'rain'
  const rainTime = weather.rainFrom ? clock(weather.rainFrom) : ''

  const rainCoat = weather.rain !== 'unlikely' && outer?.waterproof ? outer : null
  // A coat that's there for the rain stays on, however warm it gets.
  const takeOff = layers.slice(warm.worn, cold.worn).filter((layer) => layer !== rainCoat)
  if (takeOff.length > 0) {
    reasons.push(
      `Wear ${names(takeOff)} for ${degrees(coldest.feelsLike)} at ${clock(coldest.time)}, and take ${takeOff.length > 1 ? 'them' : 'it'} off by ${clock(warmest.time)}, when it feels like ${degrees(warmest.feelsLike)}.`,
    )
  } else if (warm.worn >= cold.worn && cold.miss >= -NOTICEABLE && warm.miss <= NOTICEABLE) {
    const low = degrees(coldest.feelsLike)
    const high = degrees(warmest.feelsLike)
    reasons.push(low === high ? `Right for ${low}.` : `Right for ${low} to ${high}, with nothing to take off.`)
  }

  if (cold.miss < -NOTICEABLE) {
    warnings.push(`You may be cold at ${clock(coldest.time)}, when it feels like ${degrees(coldest.feelsLike)}.`)
  }
  if (warm.miss > NOTICEABLE) {
    warnings.push(`You may be too warm at ${clock(warmest.time)}, when it feels like ${degrees(warmest.feelsLike)}.`)
  }
  const legItem = bottom ?? layers[0]!
  if (legsMiss(legItem, weather) < -NOTICEABLE) warnings.push(`Your legs may be cold in ${legItem.name}.`)

  if (weather.rain !== 'unlikely') {
    if (rainCoat) {
      const timing = `${wet} is ${weather.rain} from ${rainTime}`
      reasons.push(
        cold.worn < layers.length
          ? `Carry ${rainCoat.name}: ${timing}.`
          : `${rainCoat.name} will keep you dry: ${timing}.`,
      )
      if (warm.worn < layers.length && cold.worn === layers.length) {
        reasons.push(`By ${clock(warmest.time)} you’ll only need it for the ${wet}, not for warmth.`)
      }
    } else {
      warnings.push(`Not waterproof, and ${wet} is ${weather.rain} from ${rainTime}. Take an umbrella.`)
    }
  }

  return {
    items: [...layers, bottom, shoes, ...accessories].filter((item) => item !== null),
    cost,
    coldMiss: cold.miss + warmthOffset,
    warmMiss: warm.miss + warmthOffset,
    reasons,
    warnings,
  }
}

/** What to add to the wardrobe for weather like this, judged by its best outfit. */
function findGaps({ torso, bottom }: Candidate, shoes: Item[], outers: Item[], weather: Conditions): string[] {
  const gaps: string[] = []
  if (shoes.length === 0) gaps.push('shoes')
  if (weather.rain === 'likely' && !outers.some((item) => item.waterproof)) gaps.push('a waterproof jacket or coat')
  if (torso.cold.miss < -NOTICEABLE) gaps.push('a warmer layer, such as a jumper or coat')
  if (torso.warm.miss > NOTICEABLE) gaps.push('a lighter top')
  if (bottom && legsMiss(bottom, weather) < -NOTICEABLE) gaps.push('warmer trousers')
  return gaps
}
