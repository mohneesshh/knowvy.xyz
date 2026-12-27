-- Profile sections, business resubmission and logos, blog publishing and images.

-- Education, experience and projects: short lists a member types in.
alter table public.profiles
  add column education  jsonb not null default '[]',
  add column experience jsonb not null default '[]',
  add column projects   jsonb not null default '[]';

alter table public.profiles add constraint profiles_sections_shape check (
  jsonb_typeof(education) = 'array' and jsonb_typeof(experience) = 'array' and jsonb_typeof(projects) = 'array'
  and jsonb_array_length(education) <= 10
  and jsonb_array_length(experience) <= 10
  and jsonb_array_length(projects) <= 10
  and octet_length(education::text) + octet_length(experience::text) + octet_length(projects::text) <= 20000
);

grant update (education, experience, projects) on public.profiles to authenticated;

-- The return type changes, so the function has to be recreated.
drop function public.public_profile(text);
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
  website_url  text,
  education    jsonb,
  experience   jsonb,
  projects     jsonb
)
language sql stable security definer set search_path = '' as $$
  select p.username, p.full_name, p.avatar_url, p.headline, p.bio, p.city, p.personas, p.skills,
         p.linkedin_url, p.github_url, p.website_url, p.education, p.experience, p.projects
    from public.profiles p
   where p.username = lower(p_username)
     and p.is_public = true
     and p.is_adult = true
     and p.suspended_at is null;
$$;
revoke execute on function public.public_profile(text) from public;
grant execute on function public.public_profile(text) to anon, authenticated;

-- A post gets its date the first time it is published.
create function public.set_published_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;
create trigger publish before insert or update on public.posts
  for each row execute function public.set_published_at();

-- A rejected business can be corrected and sent for approval again.
create function public.resubmit_organisation(p_org uuid, p_name text, p_kind text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not (public.is_org_member(p_org) and public.is_active()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.organisations set name = p_name, kind = p_kind, status = 'pending'
   where id = p_org and status = 'rejected';
  if not found then
    raise exception 'only a rejected request can be resubmitted';
  end if;
end $$;
revoke execute on function public.resubmit_organisation(uuid, text, text) from public, anon;
grant execute on function public.resubmit_organisation(uuid, text, text) to authenticated;

-- Images. Both buckets are readable by exact URL; only the right people can write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('logos', 'logos', true, 524288,  array['image/webp', 'image/jpeg']),
  ('media', 'media', true, 1048576, array['image/webp', 'image/jpeg']);

-- One logo per business, at <organisation id>/logo.
create function public.can_edit_logo(object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_staff(array['admin'])
      or (public.is_active() and exists (
            select 1 from public.org_members m
             where m.user_id = (select auth.uid()) and object_name = m.org_id::text || '/logo'));
$$;

create policy logos_write on storage.objects for all to authenticated
  using (bucket_id = 'logos' and public.can_edit_logo(name))
  with check (bucket_id = 'logos' and public.can_edit_logo(name));

-- Blog images: staff only.
create policy media_staff on storage.objects for all to authenticated
  using (bucket_id = 'media' and public.is_staff(array['editor', 'admin']))
  with check (bucket_id = 'media' and public.is_staff(array['editor', 'admin']));
