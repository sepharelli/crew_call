create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text not null,
  phone text,
  role text not null default 'crew' check (role in ('admin', 'crew'))
);

create table public.position_types (
  id smallint primary key,
  name text not null unique,
  sort_order smallint not null
);

insert into public.position_types (id, name, sort_order) values
  (1, 'PM', 1),
  (2, 'Video', 2),
  (3, 'Audio', 3),
  (4, 'Lighting', 4);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  organizer text,
  venue_name text,
  address text,
  call_time timestamptz not null,
  start_time timestamptz not null,
  end_time timestamptz not null,
  needs text,
  details text,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (call_time <= start_time),
  check (start_time < end_time)
);

create index on public.events (call_time);
create index on public.events (end_time);

create table public.event_positions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  position_type_id smallint not null references public.position_types (id),
  quantity_needed integer not null default 1 check (quantity_needed >= 0),
  unique (event_id, position_type_id)
);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  event_position_id uuid not null references public.event_positions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'requested' check (status in ('requested', 'approved', 'denied')),
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  unique (event_position_id, user_id)
);

create index on public.assignments (user_id);
create index on public.assignments (status);

-- files are stored under <event id>/ so cleanup can match them to events
create table public.event_files (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  uploaded_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (starts_with(storage_path, event_id::text || '/'))
);

create index on public.event_files (event_id);
