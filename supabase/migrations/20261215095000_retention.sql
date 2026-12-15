create extension if not exists pg_cron with schema pg_catalog;

-- every night at 08:00 UTC
select cron.schedule(
  'delete-old-events',
  '0 8 * * *',
  $$delete from public.events where end_time < now() - interval '1 year'$$
);
