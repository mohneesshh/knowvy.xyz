# Knowvy community platform: plan for the remaining features

## Context
Google sign-in, onboarding, profile editing and account deletion are built, with both Supabase projects (`knowvy-dev`, `knowvy-prod`) set up and a static site on Cloudflare. This plan covers everything you listed next. On approval, the first step is saving this document as `PLAN.md` in the repository root.

**Your decisions:** shared profile links are open to anyone (opt-in) · the profile card is a downloadable image · events use your own calendar built from the Luma feed · new pages live under the "New" menu.

## 1. Features at a glance
| Feature | Page | Today | Phase |
|---|---|---|---|
| Login / logout | `/login` | Works; menu does not show who is signed in | 2 |
| Create and edit profile | `/app/onboarding`, `/app/profile` | Works; no photo upload | 2 |
| Share profile by username | `/u/<username>` | New | 2 |
| Profile card (PNG) | `/app/profile` | New | 2 |
| Users page | `/app/members` | New | 2 |
| File storage | avatars, logos, covers | New | 2–4 |
| Request to list a business | `/app/business` | Database ready, no screen | 3 |
| Admin screen | `/admin` | Role exists, no screen | 3–5 |
| Businesses page | `/businesses`, `/businesses/<slug>` | New | 3 |
| Event calendar | `/events` | New | 4 |
| Blog | `/blog`, `/blog/<slug>` | New | 4 |

## 2. Architecture
```
 Browser ──► Cloudflare ── static pages: home, blog, events, businesses, app screens
    │             └─────── small Worker, only for /u/*  (live profile + link preview)
    │                                                        ▲ rebuild (publish, approve, daily)
    └──► Supabase: Google login · Postgres + row rules · Storage · Edge Functions ──► email
                                                             │
 Luma calendar feed ── read at build time ──► /events        └── deploy hook ──► Cloudflare
```
Unchanged rule: **the database decides who can read and write**; hidden buttons protect nothing.

## 3. Roles
| | Visitor | Member | Business owner | Editor | Admin |
|---|---|---|---|---|---|
| Blog, events, businesses, shared profiles | ✓ | ✓ | ✓ | ✓ | ✓ |
| Users page, edit own profile, request a business | – | ✓ | ✓ | ✓ | ✓ |
| Edit a business | – | – | own | – | ✓ |
| Manage external events | – | – | – | ✓ | ✓ |
| Write and manage blog posts | – | – | – | – | ✓ |
| Approve businesses, suspend members | – | – | – | – | ✓ |

## 4. Phases (I stop after each for your review)

### Before building
Turn off "Allow new users to sign up" on `knowvy-prod` until launch: hiding the button does not stop sign-ups today. Development on `localhost` is unaffected.

### Phase 2: profiles, sharing and users
**Login / logout**
- "New" menu follows sign-in state. Signed out: Sign in. Signed in: My profile, Users, My business, Admin (staff only), Sign out. Public pages stay listed for both.
- `/login?next=…` returns you to the page you wanted (same-site paths only).
- Supabase code loads in the navbar only when a sign-in token is present, so public pages stay light.

**File storage**
- Migration `0003`: public `avatars` bucket, WebP only, each person writes only to `avatars/<their id>/`.
- `lib/upload.ts`: crop and resize in the browser (400px, about 40 KB). One fixed file name per person, so no leftover files.
- `delete-account` removes the person's files first; Supabase refuses to delete a user who still owns files.

**Profile and sharing**
- Profile page gains: photo upload, a "Public profile link" switch (off by default), copy link, view page.
- Separate from "List me in the users page": one controls members, the other anyone with the link.
- `0003` adds `is_public` and a function `public_profile(username)` that returns only name, photo, headline, bio, city, roles, skills and links. Never email. Visitors get no access to the table itself.
- `worker/index.ts` serves `/u/<username>`: looks up the profile, fills in the title and preview image for WhatsApp or LinkedIn, returns 404 if private or suspended. Profiles are not indexed by Google.
- Changing a username breaks old links; the form says so.

**Profile card**
- "Download my card": 1080×1350 PNG with photo, name, username, headline, skills and a QR code to `/u/<username>`. Needs the public link on.
- Move the canvas helpers (`rr`, `textFit`, `wrap`) from `components/pages/CardMakerPage.tsx` to `lib/canvas.ts` and share them. Reuse its QR script with the same integrity hash.
- If a Google photo cannot be drawn, the card shows initials.

**Users page**
- `/app/members`, signed-in only: search by name, filter by role, skill and city, 20 per page. Each entry links to the public page if there is one, otherwise shows the links in place.
- Cap API responses at 100 rows to slow bulk copying.
- Update `/privacy` for public profiles.

### Phase 3: businesses and admin
**Request to list a business**
- `/app/business`: name, type, description, city, links, logo. Shows status and the admin's note; rejected requests can be fixed and resubmitted. One pending request per person.
- Migration `0004`: `resubmit_organisation()`, `logos` bucket writable only by that business's team.

**Admin screen** (`/admin`, staff only)
- Requests: approve or reject with a note (`review_organisation()`).
- Members: search, suspend, restore (`set_member_suspended()`).
- Businesses: view and suspend.

**Email alert**: Edge Function `notify-admin`, called by the database with a shared secret kept in Supabase Vault. Resend's test sender can email your own Resend account address without a domain; other admins need your domain verified.

**Businesses page**
- `/businesses` (filter by type and city) and `/businesses/<slug>`, pre-built for Google.

**Automatic republishing** (needs you)
- Approving or publishing must rebuild the site. That needs Cloudflare connected to your GitHub repository, so the code has to be pushed. You push, or tell me to; `main` is currently behind `cline`.
- I set the production values in Cloudflare's build settings, create a deploy hook, and store it in Vault for database triggers.
- Until then, changes appear only after a manual deploy.

### Phase 4: event calendar and blog
**Event calendar**
- `lib/luma.ts` reads your calendar feed (`luma.com/knowvy`, id `cal-n2K2hERMa5pfLHU`, free, no key) at build time.
- `/events`: upcoming list, month calendar, past events. Times shown in India time. Each event links to its Luma page to register.
- External hackathons, added in `/admin/events`, appear on the same calendar with their own page and official link.
- Daily rebuild. Does not depend on Phases 2–3, so it can be moved earlier.

**Blog**
- `/admin/posts`: Markdown editor with preview, cover image, draft and publish.
- `/blog`, `/blog/<slug>`: `react-markdown`, unique titles and descriptions, share images, structured data, `sitemap.xml`, `robots.txt`.
- Migration `0005`: `covers` bucket (staff only), rebuild triggers, daily schedule.

**Build rules**
- A `[slug]` page with no rows needs a placeholder, or the build fails.
- If Supabase or Luma cannot be reached, fail the build rather than publish empty pages.
- Content pages avoid `Reveal` / `SectionHead`, which are invisible without JavaScript.

### Phase 5: launch
- Admin two-step login (authenticator app); migration `0006` requires it for admin actions.
- Weekly encrypted database backup to a private location; test one restore. Files are backed up too.
- Compress `public/gallery` (110 MB; the main image is 7 MB).
- Add the Google sign-in client ID to production, re-enable sign-ups, add the live address to Google's allowed origins, publish the consent screen.
- Point your domain at Cloudflare and submit the sitemap to Google.

## 5. Limits to know
- Free tiers: 1 GB files, 500 MB database, 100,000 Worker requests a day (only `/u/*` counts).
- Free Supabase pauses after a week without use and has no backups of its own.
- Both Supabase projects are managed through Vercel. Uninstalling that integration deletes them.
- Not included: chat, co-managers for a business, the footer newsletter form (it saves nothing today).

## 6. Verification
- Every phase: `npm run lint`, `npm run build`, `npm run preview`, `npm run test:db`.
- New permission tests in `supabase/tests/rls.test.sql`: private and suspended profiles never returned; public lookup exposes no extra fields; nobody writes into another person's or business's folder.
- Phase 2: share a link while signed out, check the preview tags; upload, replace and delete a photo; download a card and scan its QR.
- Phase 3: request, receive the email, reject, resubmit, approve, see the public page.
- Phase 4: compare event count and times with Luma; read a blog with JavaScript off; Lighthouse SEO 95+.
- Phase 5: admin action fails without two-step; restore a backup into `knowvy-dev`.
