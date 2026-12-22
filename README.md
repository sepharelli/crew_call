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

## Emails

Crew get an email when a request is approved or denied. It's sent by the `notify-decision` function, which works with Resend, Postmark or SendGrid:

```
npx supabase secrets set EMAIL_PROVIDER=resend EMAIL_API_KEY=<key> EMAIL_FROM=crew@example.com SITE_URL=https://example.netlify.app
npx supabase functions deploy notify-decision
```

`EMAIL_PROVIDER` is `resend`, `postmark` or `sendgrid`, and `EMAIL_FROM` has to be an address that provider has verified. If an email can't be sent the decision is still saved and the admin sees a message about it.

Invites and password resets come from Supabase Auth instead. Its built in mailer only sends to people on your Supabase team, so set up custom SMTP in the Auth settings before inviting crew.

## Files

Event files go in the private `event-files` bucket under `<event id>/<file>`. `event_files` rejects any path that doesn't start with the event id.

## Retention

Two nightly cron jobs keep a rolling year of events:

- `delete-old-events` (08:00 UTC) deletes events that ended over a year ago, along with their positions, assignments and file records.
- `remove-old-files` (08:30 UTC) calls the `cleanup-files` function, which removes anything in the bucket that belongs to an event that's gone.

The second one needs a shared secret. Make one up (`openssl rand -hex 32` works), then:

```
npx supabase secrets set CRON_SECRET=<secret>
npx supabase functions deploy cleanup-files
```

and give the database the same secret and the function's address in the SQL editor:

```sql
select vault.create_secret('https://<project ref>.supabase.co/functions/v1/cleanup-files', 'cleanup_url');
select vault.create_secret('<secret>', 'cron_secret');
```

`select * from cron.job_run_details order by start_time desc limit 10;` shows whether the jobs ran. What the function sent back is in `net._http_response` for a few hours, and in the function logs.

## Deploying

The site is on Netlify, `netlify.toml` has the build settings.

1. In Netlify, add a new site from the GitHub repo.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables before the first build. They get baked in at build time, so redeploy if they change.
3. In the Supabase Auth URL settings, change the Site URL to the Netlify address and add `<netlify url>/setup` to the redirect URLs. Keep the localhost one if you still develop against the same project.
4. Set `SITE_URL` to the same address so links in emails work (see Emails).

After that every push to `main` deploys.
