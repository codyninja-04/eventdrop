-- EventDrop initial schema
-- Micro-event discovery for Singapore.

create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";

-- ---------------------------------------------------------------------------
-- events
-- ---------------------------------------------------------------------------
create table events (
  id uuid primary key default uuid_generate_v4(),
  organizer_id uuid references auth.users(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  -- Content
  title text not null,
  description text not null,
  category text not null check (category in (
    'arts_culture', 'food_drink', 'fitness', 'community', 'education',
    'music', 'outdoor', 'family', 'tech', 'markets', 'heritage'
  )),
  tags text[] default '{}',
  -- Timing
  start_datetime timestamptz not null,
  end_datetime timestamptz,
  is_recurring boolean default false,
  recurrence_rule text,                       -- RRULE string for recurring events
  -- Location
  venue_name text not null,
  address text not null,
  lat numeric not null,
  lng numeric not null,
  postal_code text,
  district text,                              -- Singapore district D01-D28
  -- Admission
  is_free boolean default true,
  price_min numeric default 0,
  price_max numeric,
  ticket_url text,
  -- Media
  cover_image_url text,
  -- Status
  status text default 'published'
    check (status in ('draft', 'published', 'cancelled', 'past')),
  -- Stats
  views integer default 0,
  saves integer default 0,
  -- Search
  search_vector tsvector generated always as (
    to_tsvector('english',
      coalesce(title, '') || ' ' ||
      coalesce(description, '') || ' ' ||
      coalesce(venue_name, ''))
  ) stored
);

-- ---------------------------------------------------------------------------
-- user_preferences
-- ---------------------------------------------------------------------------
create table user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  updated_at timestamptz default now(),
  postal_code text,
  lat numeric,
  lng numeric,
  radius_km integer default 5,
  categories text[] default '{}',
  digest_enabled boolean default true,
  digest_day text default 'friday',
  push_enabled boolean default false,
  push_subscription jsonb
);

-- ---------------------------------------------------------------------------
-- saved_events
-- ---------------------------------------------------------------------------
create table saved_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid not null references events(id) on delete cascade,
  saved_at timestamptz default now(),
  primary key (user_id, event_id)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index idx_events_search on events using gin(search_vector);
create index idx_events_datetime on events(start_datetime) where status = 'published';
create index idx_events_location on events(lat, lng);
create index idx_events_category on events(category, start_datetime);
create index idx_events_district on events(district, start_datetime);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function touch_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger events_touch_updated_at
  before update on events
  for each row execute function touch_updated_at();

create trigger preferences_touch_updated_at
  before update on user_preferences
  for each row execute function touch_updated_at();

-- ---------------------------------------------------------------------------
-- saves counter: keep events.saves in sync with the saved_events table
-- ---------------------------------------------------------------------------
create or replace function sync_event_saves()
returns trigger as $$
begin
  if (tg_op = 'INSERT') then
    update events set saves = saves + 1 where id = new.event_id;
  elsif (tg_op = 'DELETE') then
    update events set saves = greatest(saves - 1, 0) where id = old.event_id;
  end if;
  return null;
end;
$$ language plpgsql security definer;

create trigger saved_events_sync_count
  after insert or delete on saved_events
  for each row execute function sync_event_saves();

-- ---------------------------------------------------------------------------
-- increment_views: atomic view bump, callable from the event detail page
-- ---------------------------------------------------------------------------
create or replace function increment_views(event_id uuid)
returns void as $$
  update events set views = views + 1 where id = event_id;
$$ language sql security definer;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table events enable row level security;
alter table user_preferences enable row level security;
alter table saved_events enable row level security;

create policy "public_published_events" on events
  for select using (status = 'published');
create policy "own_events" on events
  for all using (auth.uid() = organizer_id);
create policy "own_preferences" on user_preferences
  for all using (auth.uid() = user_id);
create policy "own_saves" on saved_events
  for all using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Storage: event cover images
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('event-images', 'event-images', true)
on conflict (id) do nothing;

create policy "event_images_public_read" on storage.objects
  for select using (bucket_id = 'event-images');
create policy "event_images_auth_write" on storage.objects
  for insert with check (bucket_id = 'event-images' and auth.role() = 'authenticated');
create policy "event_images_owner_delete" on storage.objects
  for delete using (bucket_id = 'event-images' and auth.uid() = owner);
