-- Phase 2: public profile links (opt-in), case-insensitive skill search,
-- single-file WebP/JPEG avatars bucket, and PostgREST row limit.

alter table public.profiles
  add column is_public boolean not null default false;

alter table public.profiles
  add constraint profiles_public_requires_onboarded
  check (not is_public or (is_adult and username is not null));

-- Separate column grant so suspended_at and other protected columns stay untouched.
grant update (is_public) on public.profiles to authenticated;

-- Lowercased mirror of skills for case-insensitive GIN-indexed search (e.g. "javascript" matches "JavaScript").
create function public.lowercase_array(items text[])
returns text[]
language sql immutable strict parallel safe set search_path = '' as $$
  select coalesce(array_agg(lower(item)), '{}'::text[])
    from unnest(items) as item;
$$;

revoke execute on function public.lowercase_array(text[]) from public;
grant execute on function public.lowercase_array(text[]) to authenticated, service_role;

alter table public.profiles
  add column skills_search text[]
  generated always as (public.lowercase_array(skills)) stored;

create index profiles_skills_search_idx on public.profiles using gin (skills_search);

-- Safe public projection for /u/<username>. Returns 0 rows for private,
-- unfinished, suspended or missing profiles. Never exposes id or email.
create function public.public_profile(p_username text)
returns table (
  username     text,
  full_name    text,
  avatar_url   text,
  headline     text,
  bio          text,
  city         text,
  personas     text[],
  skills       text[],
  linkedin_url text,
  github_url   text,
  website_url  text
)
language sql stable security definer set search_path = '' as $$
  select p.username,
         p.full_name,
         p.avatar_url,
         p.headline,
         p.bio,
         p.city,
         p.personas,
         p.skills,
         p.linkedin_url,
         p.github_url,
         p.website_url
    from public.profiles p
   where p.username = lower(p_username)
     and p.is_public = true
     and p.is_adult = true
     and p.suspended_at is null;
$$;

revoke execute on function public.public_profile(text) from public;
grant execute on function public.public_profile(text) to anon, authenticated;

-- Avatars bucket: public reads by exact URL, WebP or JPEG (Safari fallback), max 512 KB.
-- One fixed file name per member (<user id>/avatar), enforced on insert and update.
-- No blanket anon SELECT policy on storage.objects, so visitors cannot list files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy avatars_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy avatars_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and name = (select auth.uid())::text || '/avatar'
    and exists (
      select 1 from public.profiles
       where id = (select auth.uid()) and suspended_at is null
    )
  );

create policy avatars_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and name = (select auth.uid())::text || '/avatar'
    and exists (
      select 1 from public.profiles
       where id = (select auth.uid()) and suspended_at is null
    )
  )
  with check (
    bucket_id = 'avatars'
    and name = (select auth.uid())::text || '/avatar'
  );

create policy avatars_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles
       where id = (select auth.uid()) and suspended_at is null
    )
  );

-- Cap API responses at 100 rows on hosted projects too (config.jsonc only applies locally).
alter role authenticator set pgrst.db_max_rows = '100';
notify pgrst, 'reload config';
