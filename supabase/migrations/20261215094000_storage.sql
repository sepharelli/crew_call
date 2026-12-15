insert into storage.buckets (id, name, public)
values ('event-files', 'event-files', false)
on conflict (id) do update set public = false;

create policy "read event files bucket" on storage.objects
  for select to authenticated
  using (bucket_id = 'event-files');

create policy "admins upload event files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'event-files' and (select public.is_admin()));

create policy "admins remove event files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'event-files' and (select public.is_admin()));
