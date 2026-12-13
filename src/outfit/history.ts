import { supabase } from '../supabase'
import type { Conditions } from './conditions'
import type { Felt, WornOutfit } from './learning'
import type { Outfit } from './pickOutfits'

/** Newest first. A few months is plenty to learn from. */
export async function listWorn(): Promise<WornOutfit[]> {
  const { data, error } = await supabase
    .from('outfits')
    .select('id, worn_on, cold_miss, warm_miss, felt, rating, outfit_items(item_id)')
    .order('worn_on', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(120)
  if (error) throw error
  return data.map((row) => ({
    id: row.id,
    wornOn: row.worn_on,
    itemIds: row.outfit_items.map(({ item_id }) => item_id),
    coldMiss: row.cold_miss,
    warmMiss: row.warm_miss,
    felt: row.felt as Felt | null,
    rating: row.rating,
  }))
}

const oneDecimal = (value: number) => Math.round(value * 10) / 10

export async function wearOutfit(outfit: Outfit, date: string, weather: Conditions): Promise<WornOutfit> {
  const coldMiss = oneDecimal(outfit.coldMiss)
  const warmMiss = oneDecimal(outfit.warmMiss)
  const { data, error } = await supabase
    .from('outfits')
    .insert({
      worn_on: date,
      feels_like_min: oneDecimal(weather.coldest.feelsLike),
      feels_like_max: oneDecimal(weather.warmest.feelsLike),
      rain_chance: Math.round(weather.rainChance),
      cold_miss: coldMiss,
      warm_miss: warmMiss,
    })
    .select('id')
    .single()
  if (error) throw error

  const itemIds = outfit.items.map((item) => item.id)
  const { error: itemsError } = await supabase
    .from('outfit_items')
    .insert(itemIds.map((item_id) => ({ outfit_id: data.id, item_id })))
  if (itemsError) {
    // An outfit without its clothes is useless, so don't leave it behind.
    await removeWorn(data.id).catch(console.error)
    throw itemsError
  }
  return { id: data.id, wornOn: date, itemIds, coldMiss, warmMiss, felt: null, rating: null }
}

export async function saveFeedback(
  id: string,
  feedback: Partial<Pick<WornOutfit, 'felt' | 'rating'>>,
): Promise<void> {
  const { error } = await supabase.from('outfits').update(feedback).eq('id', id).select('id').single()
  if (error) throw error
}

export async function removeWorn(id: string): Promise<void> {
  const { error } = await supabase.from('outfits').delete().eq('id', id)
  if (error) throw error
}
