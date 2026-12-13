import { COLOURS } from './clothing'
import type { Item } from './items'

/** The item's photo, or a piece of cloth in its colour. The name is always shown beside it. */
export function Picture({ item }: { item: Item }) {
  if (item.photoUrl) return <img className="garment" src={item.photoUrl} alt="" loading="lazy" />
  return <span className="garment" style={{ background: COLOURS[item.colour ?? ''] ?? 'var(--line)' }} />
}
