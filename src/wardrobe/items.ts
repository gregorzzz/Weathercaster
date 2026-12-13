import type { Database } from '../database.types'
import { supabase } from '../supabase'
import type { Category, Material } from './clothing'

type Row = Database['public']['Tables']['items']['Row']
/** `photoUrl` is a private link that stops working after an hour. */
export type Item = Row & { photoUrl: string | null }

export interface ItemDraft {
  name: string
  category: Category
  material: Material
  warmth: number
  waterproof: boolean
  colour: string | null
}

const photos = () => supabase.storage.from('wardrobe')

export async function listItems(): Promise<Item[]> {
  const { data: rows, error } = await supabase
    .from('items')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error

  const paths = rows.flatMap((row) => row.photo_path ?? [])
  const urls = new Map<string, string>()
  if (paths.length > 0) {
    const { data: links, error: linkError } = await photos().createSignedUrls(paths, 3600)
    // Clothes without pictures are still useful, so don't fail the whole wardrobe.
    if (linkError) console.error(linkError)
    for (const link of links ?? []) if (link.path && link.signedUrl) urls.set(link.path, link.signedUrl)
  }
  return rows.map((row) => ({ ...row, photoUrl: urls.get(row.photo_path ?? '') ?? null }))
}

/** Adds an item, or updates `existing`. Pass a photo only when it's new. */
export async function saveItem(
  userId: string,
  draft: ItemDraft,
  photo: Blob | null,
  existing?: Item,
): Promise<void> {
  let photoPath = existing?.photo_path ?? null
  if (photo) {
    const extension = photo.type === 'image/webp' ? 'webp' : 'jpg'
    photoPath = `${userId}/${crypto.randomUUID()}.${extension}`
    const { error } = await photos().upload(photoPath, photo, { contentType: photo.type })
    if (error) throw error
  }

  const values = { ...draft, photo_path: photoPath }
  const { error } = existing
    ? await supabase.from('items').update(values).eq('id', existing.id).select('id').single()
    : await supabase.from('items').insert(values)

  if (error) {
    if (photo && photoPath) await removePhoto(photoPath)
    throw error
  }
  if (photo && existing?.photo_path) await removePhoto(existing.photo_path)
}

export async function deleteItem(item: Item): Promise<void> {
  const { error } = await supabase.from('items').delete().eq('id', item.id)
  if (error) throw error
  if (item.photo_path) await removePhoto(item.photo_path)
}

/** The item itself is already dealt with by now, so a leftover file isn't worth failing over. */
async function removePhoto(path: string): Promise<void> {
  const { error } = await photos().remove([path])
  if (error) console.error(error)
}
