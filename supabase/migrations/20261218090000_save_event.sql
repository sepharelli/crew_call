-- Saves an event and its position counts in one go. Runs as the caller, so the
-- admin only policies still apply. Leave target null to create a new event.
create function public.save_event(fields jsonb, quantities jsonb, target uuid default null)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  saved uuid;
begin
  if target is null then
    insert into public.events
      (name, organizer, venue_name, address, call_time, start_time, end_time, needs, details)
    values (
      fields ->> 'name',
      fields ->> 'organizer',
      fields ->> 'venue_name',
      fields ->> 'address',
      (fields ->> 'call_time')::timestamptz,
      (fields ->> 'start_time')::timestamptz,
      (fields ->> 'end_time')::timestamptz,
      fields ->> 'needs',
      fields ->> 'details'
    )
    returning id into saved;
  else
    update public.events set
      name = fields ->> 'name',
      organizer = fields ->> 'organizer',
      venue_name = fields ->> 'venue_name',
      address = fields ->> 'address',
      call_time = (fields ->> 'call_time')::timestamptz,
      start_time = (fields ->> 'start_time')::timestamptz,
      end_time = (fields ->> 'end_time')::timestamptz,
      needs = fields ->> 'needs',
      details = fields ->> 'details'
    where id = target
    returning id into saved;

    if saved is null then
      raise exception 'This event no longer exists';
    end if;
  end if;

  -- quantities looks like {"1": 1, "3": 2}, keyed by position type id
  insert into public.event_positions (event_id, position_type_id, quantity_needed)
  select saved, key::smallint, value::integer
  from jsonb_each_text(quantities)
  on conflict (event_id, position_type_id)
    do update set quantity_needed = excluded.quantity_needed;

  return saved;
end;
$$;

revoke execute on function public.save_event(jsonb, jsonb, uuid) from public, anon;
grant execute on function public.save_event(jsonb, jsonb, uuid) to authenticated;
