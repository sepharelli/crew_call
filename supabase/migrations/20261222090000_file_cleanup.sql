-- Files in storage whose event is gone, a batch at a time. Rows in
-- storage.objects can't be deleted from SQL without leaving the actual file
-- behind, so the cleanup-files function removes them through the storage API.
create function public.leftover_event_files()
returns setof text
language sql
stable
set search_path = ''
as $$
  select o.name
  from storage.objects o
  where o.bucket_id = 'event-files'
    and o.name ~ '^[0-9a-f-]{36}/'
    and not exists (
      select 1 from public.events e
      where e.id::text = split_part(o.name, '/', 1)
    )
  order by o.name
  limit 500;
$$;

revoke execute on function public.leftover_event_files() from public, anon, authenticated;
grant execute on function public.leftover_event_files() to service_role;

create extension if not exists pg_net with schema extensions;

-- Half an hour after delete-old-events. The url and secret come from vault,
-- see the readme. Until they're added this just fails and nothing gets removed.
select cron.schedule(
  'remove-old-files',
  '30 8 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'cleanup_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    timeout_milliseconds := 60000
  )
  $$
);
