/** Matches supabase/migrations. Update both together. */
interface Table<Row, Optional extends keyof Row, Relationships = []> {
  Row: Row
  Insert: Omit<Row, Optional> & Partial<Pick<Row, Optional>>
  Update: Partial<Row>
  Relationships: Relationships
}

type ItemRow = {
  id: string
  user_id: string
  name: string
  category: string
  material: string
  warmth: number
  waterproof: boolean
  colour: string | null
  photo_path: string | null
  archived_at: string | null
  created_at: string
}

type OutfitRow = {
  id: string
  user_id: string
  worn_on: string
  feels_like_min: number
  feels_like_max: number
  rain_chance: number | null
  felt: string | null
  rating: number | null
  cold_miss: number
  warm_miss: number
  created_at: string
}

export type Database = {
  public: {
    Tables: {
      profiles: Table<{ user_id: string; warmth_offset: number }, 'user_id' | 'warmth_offset'>
      items: Table<
        ItemRow,
        'id' | 'user_id' | 'waterproof' | 'colour' | 'photo_path' | 'archived_at' | 'created_at'
      >
      outfits: Table<OutfitRow, 'id' | 'user_id' | 'rain_chance' | 'felt' | 'rating' | 'created_at'>
      outfit_items: Table<
        { user_id: string; outfit_id: string; item_id: string },
        'user_id',
        [
          {
            foreignKeyName: 'outfit_items_user_id_outfit_id_fkey'
            columns: ['user_id', 'outfit_id']
            isOneToOne: false
            referencedRelation: 'outfits'
            referencedColumns: ['user_id', 'id']
          },
        ]
      >
    }
    Views: Record<never, never>
    Functions: Record<never, never>
  }
}
