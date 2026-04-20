-- ============================================
-- ODOGWU — Supabase Schema
-- Run this in your Supabase SQL Editor
-- ============================================

-- Profiles table (extends auth.users)
create table if not exists profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  first_name text,
  last_name text,
  phone text,
  anchor_account_id text,
  created_at timestamptz default now()
);

-- Enable RLS
alter table profiles enable row level security;

create policy "Users can view own profile" on profiles
  for select using (auth.uid() = id);

create policy "Users can update own profile" on profiles
  for update using (auth.uid() = id);

create policy "Users can insert own profile" on profiles
  for insert with check (auth.uid() = id);


-- Events table
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  celebrant_anchor_id text,
  name text not null,
  type text default 'other',
  event_date date,
  location text,
  description text,
  total_received bigint default 0,
  spray_count integer default 0,
  is_active boolean default true,
  created_at timestamptz default now()
);

alter table events enable row level security;

-- Owners can do everything
create policy "Owners can manage events" on events
  for all using (auth.uid() = owner_id);

-- Anyone can read events (for spray page)
create policy "Anyone can view events" on events
  for select using (true);


-- Sprays table
create table if not exists sprays (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events(id) on delete cascade,
  celebrant_id uuid references auth.users(id),
  guest_id uuid references auth.users(id) null,
  guest_name text,
  shoutout text,
  amount bigint not null,
  anchor_reference text,
  status text default 'completed',
  created_at timestamptz default now()
);

alter table sprays enable row level security;

-- Celebrant can view all sprays on their events
create policy "Celebrants can view their sprays" on sprays
  for select using (auth.uid() = celebrant_id);

-- Anyone can insert sprays (guests spraying)
create policy "Anyone can spray" on sprays
  for insert with check (true);

-- Also allow select for realtime (public events)
create policy "Public spray feed" on sprays
  for select using (true);


-- Enable realtime for sprays
alter publication supabase_realtime add table sprays;
alter publication supabase_realtime add table events;
