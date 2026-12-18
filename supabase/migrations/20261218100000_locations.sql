-- Saved venues for filling in the event form. Events keep their own copy of the
-- name and address, so changing one of these doesn't touch existing events.
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  address text
);

alter table public.locations enable row level security;

revoke all on public.locations from anon, authenticated;
grant all on public.locations to service_role;
grant select, insert, update, delete on public.locations to authenticated;

create policy "read locations" on public.locations
  for select to authenticated using (true);

create policy "admins insert locations" on public.locations
  for insert to authenticated with check ((select public.is_admin()));

create policy "admins update locations" on public.locations
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admins delete locations" on public.locations
  for delete to authenticated using ((select public.is_admin()));
