# Crew Call

Scheduling for crew on live production events. Admins post events and the positions they need, crew request open spots. The full plan is in [docs/design-doc.pdf](docs/design-doc.pdf).

React + Vite + TypeScript, Supabase, Netlify.

## Database setup

1. Create a Supabase project.
2. In the SQL editor, run each file in `supabase/migrations/` in filename order. Or with the CLI:

   ```
   npx supabase login
   npx supabase link --project-ref <project ref>
   npx supabase db push
   ```

3. Turn off public signups in the Auth settings. Signup is invite only.

## First admin

Add yourself under Authentication > Users, then run this in the SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

After that, admins can promote other users. Nobody can change their own role.

## Files

Event files go in the private `event-files` bucket under `<event id>/<file>`. `event_files` rejects any path that doesn't start with the event id.

## Retention

A nightly cron job deletes events that ended over a year ago, along with their positions, assignments and file records. It doesn't remove the files in storage yet, that needs an edge function.
