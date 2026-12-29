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
| `npm run preview` | Builds and serves `out/` and the `/u/*` Worker as Cloudflare would (the closest thing to the live site) |
| `npm run deploy` | Builds and publishes to Cloudflare |
| `npm run test:db` | Permission tests (needs Docker and `npx supabase db start`) |

## Pages

| Address | What it is | Who can use it |
|---|---|---|
| `/app/profile`, `/app/members` | Profile and members list | Signed-in members |
| `/app/business` | Ask to list a business, edit it, upload a logo | Signed-in members |
| `/app/admin` | Manage events, businesses, blog posts and members | Admins; editors can manage events only |
| `/u/<username>` | Opt-in public profile (not indexed by Google) | Anyone with the link |
| `/blog`, `/blog/<slug>` | Read published posts; admins can select **Write a post** on `/blog` | Anyone can read; only admins can write or see drafts |
| `/events` | The Knowvy Luma calendar plus events added in the admin area | Anyone |
| `/business`, `/business/<slug>` | Approved businesses | Anyone |
| `/sitemap.xml`, `/robots.txt` | For search engines | Anyone |

The last five rows are built by the Worker (`worker/`) on each request, so a published post or an approved business
appears at once, with no redeploy. They borrow the built site's stylesheet. Under `npm run dev` the `*.dev.ts` routes
run the same code. Set `SITE_URL` in `wrangler.jsonc` `vars` to your own domain once it points here, so search
engines see one address.

**Before deploying new code, apply new database migrations to `knowvy-prod`** (step 1 below), or the new pages fail.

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

The Worker does not use `NEXT_PUBLIC_*` variables; it reads `SUPABASE_URL` and
`SUPABASE_PUBLISHABLE_KEY` at runtime:

- `wrangler.jsonc` `vars` holds the **production** (`knowvy-prod`) values (both are public and already shipped in the site's scripts).
- `.dev.vars` (ignored by git) holds the **development** (`knowvy-dev`) values for local Worker preview:

  ```
  SUPABASE_URL=https://<dev-ref>.supabase.co
  SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
  ```

Under `npm run dev` the Worker pages use the values from `.env.local`. Note that `npm run preview` builds static pages using `.env.production.local` while the Worker reads `.dev.vars`.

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
components/profile/   profile page, form, photo and card
components/admin/     the admin tabs
lib/supabase.ts       the one browser client
worker/               server-built pages (blog, events, businesses, public profiles)
supabase/migrations/  database schema; add new files, never edit applied ones
supabase/functions/   server code that needs the secret key
supabase/tests/       who can read and change what
```
