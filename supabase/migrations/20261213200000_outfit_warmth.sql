-- How far over (+) or under (-) the usual warmth an outfit was, at the coldest and warmest hour.
-- Saved when it's worn, so what was learned from it survives its items being edited or deleted.
alter table public.outfits
  add column cold_miss numeric(4, 1) not null,
  add column warm_miss numeric(4, 1) not null;
