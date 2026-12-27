# Knowvy community platform

Next.js, exported as static files and hosted on Cloudflare. Supabase provides sign-in, the database and server functions.
There is no Node server: **the database's Row Level Security is what protects data.**

Needs Node 22 or newer (Wrangler does not run on Node 23.0 to 23.7).

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run dev                  # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run build` | Writes the site to `out/` |
| `npm run preview` | Builds and serves `out/` as Cloudflare would |
| `npm run deploy` | Builds and publishes to Cloudflare |
| `npm run test:db` | Permission tests (needs Docker and `npx supabase db start`) |

## Environment variables

| Name | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project settings → API keys |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google Cloud → APIs & Services → Credentials |

Locally, two ignored files keep the environments apart:

| File | Project | Used by |
|---|---|---|
| `.env.local` | `knowvy-dev` | `npm run dev` |
| `.env.production.local` | `knowvy-prod` | `build`, `preview`, `deploy` (it overrides `.env.local`) |

The live site is <https://knowvy.tech-workshop.workers.dev>. On a new machine, create `.env.production.local` before
deploying, or the development project's values get published.

All three are public and are built into the site, so rebuild after changing them. Leaving the Google client ID empty
hides sign-in, which is how to keep production closed until launch.

## First-time setup

Create two Supabase projects, one for development and one for production, and do steps 1 to 3 on each.

1. **Database and function** (`<ref>` is the project's ID, shown by `npx supabase projects list`)

   ```bash
   npx supabase login
   npx supabase db push --remote=<ref>                                 # without --remote it only updates the local database
   npx supabase functions deploy delete-account --project-ref <ref>
   ```

   Do not run `supabase config push`: `supabase/config.jsonc` is for local development and would overwrite the
   project's sign-in settings.

2. **Google**: create an OAuth client of type *Web application*. Under *Authorised JavaScript origins* add
   `http://localhost:3000`, `http://localhost` and your live domain. On the consent screen, link `/privacy` and `/terms`.
3. **Supabase**: Authentication → Sign In / Providers → Google: enable it and paste the client ID. Keep
   "Skip nonce check" off. Turn the Email provider off, so Google is the only way in.
4. **Make yourself admin** after signing in once, in the Supabase SQL editor:

   ```sql
   insert into public.staff_roles (user_id, role)
   select id, 'admin' from auth.users where email = 'you@example.com';
   ```

5. **Cloudflare**: create a Worker from this repository. Build command `npm run build`, deploy command
   `npx wrangler deploy`, and add the three variables under the build settings.

## Layout

```
app/                  pages (/login, /app/*, /privacy, /terms)
components/auth/      Google sign-in and the signed-in guard
lib/supabase.ts       the one browser client
supabase/migrations/  database schema; add new files, never edit applied ones
supabase/functions/   server code that needs the secret key
supabase/tests/       who can read and change what
```
