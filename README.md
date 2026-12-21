# Crew Call

Scheduling for crew on live production events. Admins post events and the positions they need, crew request open spots. The full plan is in [docs/design-doc.pdf](docs/design-doc.pdf).

React + Vite + TypeScript, Supabase, Netlify.

## Running it locally

Set up the database first, then:

```
cp .env.example .env
npm install
npm run dev
```

Fill in `.env` with the project URL and anon key from the Supabase API settings. Don't put the service role key in there, anything starting with `VITE_` ends up in the browser.

`npm run build` type checks and builds, `npm run lint` runs the linter.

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

## Invites and passwords

Admins invite people by email from the Users page. The link signs them in and asks for their name, phone and a password.

Sending invites needs the service role key, so it goes through the `invite-user` edge function. Deploy it once with:

```
npx supabase functions deploy invite-user
```

Supabase sets the keys it needs on its own. Until it's deployed you can still invite from Authentication > Users > Invite user.

In the Supabase Auth URL settings:

- set the Site URL to wherever the app is running (`http://localhost:5173` for local dev)
- add `<site url>/setup` to the redirect URLs, password reset links go there

## Calendar

Admins get a month and week calendar at `/admin/calendar`. Events run from call time to end time and are colored by staffing: slate when every position is filled, amber when some are, red when nobody is approved yet.

## Files

Event files go in the private `event-files` bucket under `<event id>/<file>`. `event_files` rejects any path that doesn't start with the event id.

## Retention

A nightly cron job deletes events that ended over a year ago, along with their positions, assignments and file records. It doesn't remove the files in storage yet, that needs an edge function.
