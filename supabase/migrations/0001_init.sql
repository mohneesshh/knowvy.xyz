-- Community platform schema for Supabase. Run once on a new project.

create type public.org_status as enum ('pending', 'approved', 'rejected', 'suspended');

-- People: one row per Google account
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  username      text unique check (username ~ '^[a-z0-9_]{3,30}$'),
  full_name     text not null default '' check (char_length(full_name) <= 100),
  avatar_url    text check (avatar_url ~ '^https://'),
  headline      text check (char_length(headline) <= 120),
  bio           text check (char_length(bio) <= 1000),
  city          text check (char_length(city) <= 80),
  personas      text[] not null default '{}'
                check (personas <@ array['student','developer','entrepreneur','business_owner','other']),
  skills        text[] not null default '{}' check (cardinality(skills) <= 20),
  linkedin_url  text check (linkedin_url ~ '^https://'),
  github_url    text check (github_url ~ '^https://'),
  website_url   text check (website_url ~ '^https://'),
  is_adult      boolean not null default false,
  is_listed     boolean not null default false,
  suspended_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (not is_listed or (is_adult and username is not null))
);

-- Staff only. Ordinary members have no row here.
create table public.staff_roles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  role    text not null check (role in ('editor', 'admin'))
);

-- Businesses, startups, communities, colleges
create table public.organisations (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]{3,50}$'),
  name          text not null check (char_length(name) between 2 and 100),
  kind          text not null check (kind in ('business','startup','community','college','other')),
  description   text check (char_length(description) <= 2000),
  city          text check (char_length(city) <= 80),
  logo_url      text check (logo_url ~ '^https://'),
  website_url   text check (website_url ~ '^https://'),
  linkedin_url  text check (linkedin_url ~ '^https://'),
  github_url    text check (github_url ~ '^https://'),
  status        public.org_status not null default 'pending',
  created_by    uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.org_members (
  org_id   uuid not null references public.organisations (id) on delete cascade,
  user_id  uuid not null references public.profiles (id) on delete cascade,
  role     text not null check (role in ('owner', 'manager')),
  primary key (org_id, user_id)
);

-- Approval history
create table public.org_reviews (
  id           bigint generated always as identity primary key,
  org_id       uuid not null references public.organisations (id) on delete cascade,
  reviewer_id  uuid references public.profiles (id) on delete set null,
  decision     public.org_status not null,
  note         text,
  created_at   timestamptz not null default now()
);

create table public.events (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  title         text not null,
  kind          text not null check (kind in ('event', 'hackathon')),
  summary       text,
  organiser     text,
  official_url  text not null check (official_url ~ '^https://'),
  mode          text check (mode in ('online', 'in_person', 'hybrid')),
  city          text,
  starts_at     timestamptz not null,
  ends_at       timestamptz,
  register_by   timestamptz,
  cover_url     text check (cover_url ~ '^https://'),
  published     boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.posts (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique,
  title             text not null,
  excerpt           text,
  body_md           text not null default '',
  cover_url         text check (cover_url ~ '^https://'),
  meta_title        text,
  meta_description  text,
  tags              text[] not null default '{}',
  author_name       text not null,
  status            text not null default 'draft' check (status in ('draft', 'published')),
  published_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create unique index one_pending_org_per_person on public.organisations (created_by) where status = 'pending';
create index on public.organisations (status, created_at);
create index on public.org_members (user_id);
create index on public.org_reviews (org_id);
create index on public.profiles (created_at desc) where is_listed and suspended_at is null;
create index on public.profiles using gin (personas);
create index on public.profiles using gin (skills);
create index on public.events (starts_at) where published;
create index on public.posts (published_at desc) where status = 'published';

-- Permission helpers (they only ever answer about the caller)
create function public.is_staff(allowed text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff_roles
                 where user_id = (select auth.uid()) and role = any (allowed));
$$;

create function public.is_org_member(org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.org_members
                 where org_id = org and user_id = (select auth.uid()));
$$;

-- Finished onboarding (18+) and not suspended
create function public.is_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = (select auth.uid()) and suspended_at is null and is_adult);
$$;

-- Triggers
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  photo text := new.raw_user_meta_data ->> 'avatar_url';
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id,
          left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100),
          case when photo ~ '^https://' then photo end);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.handle_new_org() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.created_by is not null then
    insert into public.org_members (org_id, user_id, role) values (new.id, new.created_by, 'owner');
  end if;
  return new;
end $$;

create trigger on_org_created after insert on public.organisations
  for each row execute function public.handle_new_org();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger touch before update on public.profiles      for each row execute function public.touch_updated_at();
create trigger touch before update on public.organisations for each row execute function public.touch_updated_at();
create trigger touch before update on public.events        for each row execute function public.touch_updated_at();
create trigger touch before update on public.posts         for each row execute function public.touch_updated_at();

-- Admin actions
create function public.review_organisation(p_org uuid, p_decision public.org_status, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff(array['admin']) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if p_decision = 'pending' then
    raise exception 'choose approved, rejected or suspended';
  end if;
  update public.organisations set status = p_decision where id = p_org;
  if not found then
    raise exception 'organisation not found';
  end if;
  insert into public.org_reviews (org_id, reviewer_id, decision, note)
  values (p_org, (select auth.uid()), p_decision, p_note);
end $$;

create function public.set_member_suspended(p_user uuid, p_suspended boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff(array['admin']) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  update public.profiles
     set suspended_at = case when p_suspended then now() end
   where id = p_user;
end $$;

revoke execute on function public.review_organisation(uuid, public.org_status, text) from public, anon;
revoke execute on function public.set_member_suspended(uuid, boolean) from public, anon;
grant execute on function public.review_organisation(uuid, public.org_status, text) to authenticated;
grant execute on function public.set_member_suspended(uuid, boolean) to authenticated;

-- Row Level Security
alter table public.profiles      enable row level security;
alter table public.staff_roles   enable row level security;
alter table public.organisations enable row level security;
alter table public.org_members   enable row level security;
alter table public.org_reviews   enable row level security;
alter table public.events        enable row level security;
alter table public.posts         enable row level security;

-- Start from nothing, then grant only what is needed
revoke all on public.profiles, public.staff_roles, public.organisations, public.org_members,
              public.org_reviews, public.events, public.posts from anon, authenticated;

-- profiles: column grants stop anyone lifting their own suspension
grant select on public.profiles to authenticated;
grant update (username, full_name, avatar_url, headline, bio, city, personas, skills,
              linkedin_url, github_url, website_url, is_adult, is_listed)
  on public.profiles to authenticated;

create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid())
         or public.is_staff(array['admin'])
         or (is_listed and suspended_at is null and public.is_active()));

create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid()) and suspended_at is null)
  with check (id = (select auth.uid()));

grant select on public.staff_roles to authenticated;
create policy staff_read_own on public.staff_roles for select to authenticated
  using (user_id = (select auth.uid()));

-- organisations: "status" is in no grant, so only review_organisation() can change it
grant select on public.organisations to anon, authenticated;
grant insert (slug, name, kind, description, city, logo_url, website_url, linkedin_url, github_url)
  on public.organisations to authenticated;
grant update (description, city, logo_url, website_url, linkedin_url, github_url)
  on public.organisations to authenticated;

create policy orgs_read_public on public.organisations for select to anon
  using (status = 'approved');

create policy orgs_read_members on public.organisations for select to authenticated
  using (status = 'approved'
         or created_by = (select auth.uid())
         or public.is_org_member(id)
         or public.is_staff(array['admin']));

create policy orgs_register on public.organisations for insert to authenticated
  with check (status = 'pending' and created_by = (select auth.uid()) and public.is_active());

create policy orgs_edit on public.organisations for update to authenticated
  using ((public.is_org_member(id) and public.is_active()) or public.is_staff(array['admin']))
  with check ((public.is_org_member(id) and public.is_active()) or public.is_staff(array['admin']));

grant select on public.org_members to authenticated;
create policy org_members_read on public.org_members for select to authenticated
  using (user_id = (select auth.uid()) or public.is_org_member(org_id) or public.is_staff(array['admin']));

grant select on public.org_reviews to authenticated;
create policy org_reviews_read on public.org_reviews for select to authenticated
  using (public.is_org_member(org_id) or public.is_staff(array['admin']));

-- events and posts
grant select on public.events, public.posts to anon, authenticated;
grant insert, update, delete on public.events, public.posts to authenticated;

create policy events_read on public.events for select using (published);
create policy events_staff on public.events for all to authenticated
  using (public.is_staff(array['editor','admin']))
  with check (public.is_staff(array['editor','admin']));

create policy posts_read on public.posts for select using (status = 'published');
create policy posts_staff on public.posts for all to authenticated
  using (public.is_staff(array['editor','admin']))
  with check (public.is_staff(array['editor','admin']));

-- Make yourself admin AFTER signing in once (run in the SQL editor):
-- insert into public.staff_roles (user_id, role)
-- select id, 'admin' from auth.users where email = 'you@example.com';
