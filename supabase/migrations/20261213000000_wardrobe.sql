-- Wardrobe, outfit history and photo storage.
-- Every row belongs to one user, and row level security keeps it that way.

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  -- Learned from "too cold" / "too hot" feedback. Positive means this person needs more warmth.
  warmth_offset numeric(3, 1) not null default 0 check (warmth_offset between -5 and 5)
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  category text not null check (category in (
    't-shirt', 'shirt', 'sweatshirt', 'jumper',
    'trousers', 'shorts', 'skirt', 'dress',
    'jacket', 'coat', 'shoes', 'boots', 'sandals',
    'hat', 'scarf', 'gloves'
  )),
  material text not null check (material in (
    'cotton', 'denim', 'linen', 'wool', 'fleece', 'down',
    'leather', 'silk', 'synthetic', 'other'
  )),
  warmth smallint not null check (warmth between 0 and 10),
  waterproof boolean not null default false,
  colour text,
  -- Path in the "wardrobe" bucket: <user_id>/<file name>
  photo_path text,
  -- Set when an item is put away, so old outfits still show it.
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  worn_on date not null,
  feels_like_min numeric(4, 1) not null,
  feels_like_max numeric(4, 1) not null,
  rain_chance smallint check (rain_chance between 0 and 100),
  felt text check (felt in ('too cold', 'comfortable', 'too hot')),
  rating smallint check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  check (feels_like_min <= feels_like_max),
  unique (user_id, id)
);

create index outfits_by_day on public.outfits (user_id, worn_on desc);

-- user_id is part of both foreign keys, so an outfit can only contain its owner's items.
create table public.outfit_items (
  user_id uuid not null default auth.uid(),
  outfit_id uuid not null,
  item_id uuid not null,
  primary key (outfit_id, item_id),
  foreign key (user_id, outfit_id) references public.outfits (user_id, id) on delete cascade,
  foreign key (user_id, item_id) references public.items (user_id, id) on delete cascade
);

create index outfit_items_by_item on public.outfit_items (user_id, item_id);

alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.outfits enable row level security;
alter table public.outfit_items enable row level security;

create policy "Own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own items" on public.items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own outfits" on public.outfits for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own outfit items" on public.outfit_items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.profiles, public.items, public.outfits, public.outfit_items from anon;
grant select, insert, update, delete
  on public.profiles, public.items, public.outfits, public.outfit_items to authenticated;

-- Photos: a private bucket where each user can only reach the folder named after their id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wardrobe', 'wardrobe', false, 2097152, array['image/jpeg', 'image/webp']);

create policy "Own wardrobe photos" on storage.objects for all to authenticated
  using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = (select auth.uid())::text);
