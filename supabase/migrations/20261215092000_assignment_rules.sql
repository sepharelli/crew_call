create function public.check_assignment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  needed integer;
  filled integer;
begin
  if new.status = 'requested' then
    new.decided_by := null;
    new.decided_at := null;
  elsif tg_op = 'INSERT' or new.status is distinct from old.status then
    new.decided_by := auth.uid();
    new.decided_at := now();
  end if;

  if new.status = 'approved' then
    -- lock the position so two admins can't both fill the last spot
    select quantity_needed into needed
    from public.event_positions
    where id = new.event_position_id
    for update;

    select count(*) into filled
    from public.assignments
    where event_position_id = new.event_position_id
      and status = 'approved'
      and id <> new.id;

    if filled >= needed then
      raise exception 'This position is already fully staffed';
    end if;
  end if;

  return new;
end;
$$;

create trigger check_assignment
  before insert or update on public.assignments
  for each row execute function public.check_assignment();

create function public.check_quantity_needed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  filled integer;
begin
  select count(*) into filled
  from public.assignments
  where event_position_id = new.id
    and status = 'approved';

  if new.quantity_needed < filled then
    raise exception 'Already % approved for this position', filled;
  end if;

  return new;
end;
$$;

create trigger check_quantity_needed
  before update of quantity_needed on public.event_positions
  for each row execute function public.check_quantity_needed();
