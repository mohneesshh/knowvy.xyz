-- Server functions use the secret key (service_role). New Supabase projects no
-- longer give it table access automatically.
grant select, insert, update, delete on
  public.profiles, public.staff_roles, public.organisations, public.org_members,
  public.org_reviews, public.events, public.posts
  to service_role;

-- Slugs become URLs: lowercase words joined by single hyphens.
alter table public.events add constraint events_slug_format
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80);
alter table public.posts add constraint posts_slug_format
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80);
