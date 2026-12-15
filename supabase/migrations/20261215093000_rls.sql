create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

alter table public.profiles enable row level security;
alter table public.position_types enable row level security;
alter table public.events enable row level security;
alter table public.event_positions enable row level security;
alter table public.assignments enable row level security;
alter table public.event_files enable row level security;

revoke all on public.profiles, public.position_types, public.events,
  public.event_positions, public.assignments, public.event_files
  from anon, authenticated;

grant all on public.profiles, public.position_types, public.events,
  public.event_positions, public.assignments, public.event_files
  to service_role;

grant select on public.profiles, public.position_types to authenticated;
grant update (full_name, phone, role) on public.profiles to authenticated;
grant select, insert, update, delete on public.events, public.event_positions,
  public.assignments, public.event_files
  to authenticated;

-- profiles
create policy "read profiles" on public.profiles
  for select to authenticated using (true);

create policy "update own profile or admin" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- auth.uid() is null in the sql editor, which is how the first admin gets made
create function public.check_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    if not public.is_admin() then
      raise exception 'Only admins can change roles';
    end if;
    if new.id = auth.uid() then
      raise exception 'You can''t change your own role';
    end if;
  end if;
  return new;
end;
$$;

create trigger check_role_change
  before update on public.profiles
  for each row execute function public.check_role_change();

-- position types
create policy "read position types" on public.position_types
  for select to authenticated using (true);

-- events
create policy "read events" on public.events
  for select to authenticated using (true);

create policy "admins insert events" on public.events
  for insert to authenticated with check ((select public.is_admin()));

create policy "admins update events" on public.events
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admins delete events" on public.events
  for delete to authenticated using ((select public.is_admin()));

-- event positions
create policy "read event positions" on public.event_positions
  for select to authenticated using (true);

create policy "admins insert event positions" on public.event_positions
  for insert to authenticated with check ((select public.is_admin()));

create policy "admins update event positions" on public.event_positions
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admins delete event positions" on public.event_positions
  for delete to authenticated using ((select public.is_admin()));

-- event files
create policy "read event files" on public.event_files
  for select to authenticated using (true);

create policy "admins insert event files" on public.event_files
  for insert to authenticated with check ((select public.is_admin()));

create policy "admins update event files" on public.event_files
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admins delete event files" on public.event_files
  for delete to authenticated using ((select public.is_admin()));

-- assignments
create policy "read assignments" on public.assignments
  for select to authenticated using (true);

create policy "request a spot or admin assigns" on public.assignments
  for insert to authenticated
  with check (
    (user_id = (select auth.uid()) and status = 'requested')
    or (select public.is_admin())
  );

create policy "admins update assignments" on public.assignments
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "cancel own request or admin removes" on public.assignments
  for delete to authenticated
  using (
    (user_id = (select auth.uid()) and status = 'requested')
    or (select public.is_admin())
  );
