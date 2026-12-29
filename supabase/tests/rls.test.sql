-- Permission tests. Run with: npm run test:db
begin;
-- Storage v1.112+ blocks direct SQL deletes unless this session flag is set (rolled back at end).
set local storage.allow_delete_query = 'true';
create extension if not exists pgtap with schema extensions;
select plan(87);

-- Act as a signed-in user, or as a visitor. Ends with "reset role".
create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;
create function pg_temp.visitor() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"anon"}', true);
  select set_config('role', 'anon', true);
$$;
-- Rows changed by a statement (RLS hides rows instead of raising an error).
create function pg_temp.affected(stmt text) returns bigint language plpgsql as $$
declare n bigint;
begin
  execute stmt;
  get diagnostics n = row_count;
  return n;
end $$;

-- Start empty so the counts below are exact. The rollback at the end restores everything.
delete from storage.objects where bucket_id in ('avatars', 'logos', 'media');
delete from auth.users;
delete from public.organisations;
delete from public.posts;
delete from public.events;

-- alice = ...a1, bob = ...b2, admin = ...c3
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'alice@test.local', '{"full_name":"Alice"}'),
  ('00000000-0000-0000-0000-0000000000b2', 'bob@test.local',   '{"full_name":"Bob"}'),
  ('00000000-0000-0000-0000-0000000000c3', 'admin@test.local', '{"full_name":"Admin"}');
insert into public.staff_roles values ('00000000-0000-0000-0000-0000000000c3', 'admin');

select is((select count(*) from public.profiles), 3::bigint, 'a profile is created for every new account');
select is((select is_public from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), false,
  'public profile link defaults to off');
select is((select count(*) from storage.buckets where id = 'avatars' and public = true
  and allowed_mime_types = array['image/webp', 'image/jpeg']), 1::bigint, 'avatars bucket is public and allows WebP and JPEG');
select ok(exists (
  select 1 from pg_roles
   where rolname = 'authenticator' and 'pgrst.db_max_rows=100' = any (rolconfig)
), 'authenticator caps PostgREST responses at 100 rows');

-- Before onboarding
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select throws_ok($$insert into public.organisations (slug, name, kind) values ('acme', 'Acme', 'business')$$,
  '42501', null, 'cannot register a business before confirming 18+');
select throws_ok($$update public.profiles set username = 'alice', is_public = true where id = auth.uid()$$,
  '23514', null, 'cannot enable public profile before confirming 18+');
select lives_ok($$update public.profiles set username = 'alice', is_adult = true where id = auth.uid()$$,
  'can finish own onboarding');
select throws_ok($$update public.profiles set suspended_at = null where id = auth.uid()$$,
  '42501', null, 'cannot touch own suspension');
select throws_ok($$insert into public.staff_roles values (auth.uid(), 'admin')$$,
  '42501', null, 'cannot make self admin');
select is(pg_temp.affected($$update public.profiles set full_name = 'hacked'
  where id = '00000000-0000-0000-0000-0000000000b2'$$), 0::bigint, 'cannot edit another profile');
select is((select count(*) from public.profiles), 1::bigint, 'unlisted profiles are hidden');

-- Directory & public profile link
reset role;
update public.profiles set username = 'bob', is_adult = true, is_listed = true
  where id = '00000000-0000-0000-0000-0000000000b2';
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select is((select count(*) from public.profiles), 2::bigint, 'adults see listed profiles');
select lives_ok($$update public.profiles set is_public = true where id = auth.uid()$$,
  'can turn on own public profile link');
select lives_ok($$update public.profiles set skills = array['JavaScript', 'PostgreSQL'] where id = auth.uid()$$,
  'can save mixed-case skills');
select is((select count(*) from public.profiles where id = auth.uid() and skills_search @> array['javascript']),
  1::bigint, 'lowercase skill search matches JavaScript');

select pg_temp.visitor();
select throws_ok($$select * from public.profiles$$, '42501', null, 'visitors cannot read profiles');
select is((select count(*) from public.public_profile('bob')), 0::bigint,
  'listed-but-not-public profile is hidden from public_profile()');
select is((select count(*) from public.public_profile('alice')), 1::bigint,
  'public profile is returned by public_profile()');
select is(
  (select array_agg(k order by k)
     from public.public_profile('alice') r,
          lateral jsonb_object_keys(to_jsonb(r)) k),
  array['avatar_url','bio','city','education','experience','full_name','github_url','headline','linkedin_url','personas','projects','skills','username','website_url'],
  'public_profile() exposes only allowed fields and never email or id'
);

reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select lives_ok($$update public.profiles set is_public = false where id = auth.uid()$$,
  'can turn off own public profile link');
select pg_temp.visitor();
select is((select count(*) from public.public_profile('alice')), 0::bigint,
  'turning off public link hides profile from public_profile()');

-- Avatar storage rules
reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner, metadata)
    values ('avatars', '00000000-0000-0000-0000-0000000000a1/avatar', auth.uid(), '{"mimetype":"image/webp"}')$$,
  'alice can upload her avatar file'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner, metadata)
    values ('avatars', '00000000-0000-0000-0000-0000000000a1/second.webp', auth.uid(), '{"mimetype":"image/webp"}')$$,
  '42501', null, 'alice cannot upload a second file name'
);
select throws_ok(
  $$update storage.objects set name = '00000000-0000-0000-0000-0000000000a1/renamed'
    where bucket_id = 'avatars' and name = '00000000-0000-0000-0000-0000000000a1/avatar'$$,
  '42501', null, 'alice cannot rename her avatar'
);
select is(pg_temp.affected(
  $$update storage.objects set metadata = '{"mimetype":"image/webp","v":2}'
    where bucket_id = 'avatars' and name = '00000000-0000-0000-0000-0000000000a1/avatar'$$
), 1::bigint, 'alice can replace her own avatar');
select is(pg_temp.affected(
  $$update storage.objects set metadata = '{"mimetype":"image/jpeg"}'
    where bucket_id = 'avatars' and name = '00000000-0000-0000-0000-0000000000a1/avatar'$$
), 1::bigint, 'alice can replace her avatar with JPEG');
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner, metadata)
    values ('avatars', '00000000-0000-0000-0000-0000000000b2/avatar', auth.uid(), '{"mimetype":"image/webp"}')$$,
  '42501', null, 'alice cannot upload into bob''s avatars folder'
);

select pg_temp.login('00000000-0000-0000-0000-0000000000b2');
select is((select count(*) from storage.objects where bucket_id = 'avatars'), 0::bigint,
  'bob cannot list alice''s avatar object');
select is(pg_temp.affected(
  $$update storage.objects set metadata = '{"hacked":true}'
    where bucket_id = 'avatars' and name = '00000000-0000-0000-0000-0000000000a1/avatar'$$
), 0::bigint, 'bob cannot overwrite alice''s avatar');
select is(pg_temp.affected(
  $$delete from storage.objects
    where bucket_id = 'avatars' and name = '00000000-0000-0000-0000-0000000000a1/avatar'$$
), 0::bigint, 'bob cannot delete alice''s avatar');

select pg_temp.visitor();
select is((select count(*) from storage.objects where bucket_id = 'avatars'), 0::bigint,
  'visitors cannot list avatar objects');
select throws_ok(
  $$insert into storage.objects (bucket_id, name, metadata)
    values ('avatars', '00000000-0000-0000-0000-0000000000a1/evil.webp', '{"mimetype":"image/webp"}')$$,
  '42501', null, 'visitors cannot upload avatars'
);

-- Business registration
reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select lives_ok($$insert into public.organisations (slug, name, kind) values ('acme', 'Acme', 'business')$$,
  'an adult member can register a business');
select is((select role from public.org_members where user_id = auth.uid()), 'owner', 'registrant becomes owner');
select throws_ok($$insert into public.organisations (slug, name, kind) values ('acme-two', 'Acme 2', 'business')$$,
  '23505', null, 'only one pending request per person');
select throws_ok($$update public.organisations set status = 'approved'$$,
  '42501', null, 'owner cannot approve own business');
select throws_ok($$select public.review_organisation(id, 'approved') from public.organisations$$,
  '42501', 'admins only', 'members cannot review');

select pg_temp.login('00000000-0000-0000-0000-0000000000b2');
select is((select count(*) from public.organisations), 0::bigint, 'pending business hidden from other members');
select is(pg_temp.affected($$update public.organisations set description = 'hacked'$$), 0::bigint,
  'others cannot edit the business');
select is((select count(*) from public.org_members), 0::bigint, 'team list is private');
select pg_temp.visitor();
select is((select count(*) from public.organisations), 0::bigint, 'pending business hidden from visitors');

-- Approval
reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000c3');
select lives_ok($$select public.review_organisation(id, 'approved', 'welcome') from public.organisations$$,
  'admin can approve');
select pg_temp.visitor();
select is((select count(*) from public.organisations), 1::bigint, 'approved business is public');
reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000b2');
select is((select count(*) from public.org_reviews), 0::bigint, 'review notes are private');

-- Content
select throws_ok($$insert into public.posts (slug, title, author_name) values ('hi', 'Hi', 'Bob')$$,
  '42501', null, 'members cannot write posts');
reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000c3');
select lives_ok($$insert into public.posts (slug, title, author_name) values ('first-post', 'First', 'Admin')$$,
  'admins can write posts');
select throws_ok($$insert into public.posts (slug, title, author_name) values ('Bad Slug/x', 'Bad', 'Admin')$$,
  '23514', null, 'slug must be URL safe');
select pg_temp.visitor();
select is((select count(*) from public.posts), 0::bigint, 'drafts are hidden');
select throws_ok($$insert into public.posts (slug, title, author_name) values ('visit', 'Visit', 'Visitor')$$,
  '42501', null, 'visitors cannot write posts');

reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d4', 'editor@test.local');
insert into public.staff_roles values ('00000000-0000-0000-0000-0000000000d4', 'editor');
select pg_temp.login('00000000-0000-0000-0000-0000000000d4');
select is((select count(*) from public.posts), 0::bigint, 'editors cannot read drafts');
select throws_ok($$insert into public.posts (slug, title, author_name) values ('edit', 'Edit', 'Editor')$$,
  '42501', null, 'editors cannot write posts');
select is(pg_temp.affected($$update public.posts set status = 'published'$$), 0::bigint, 'editors cannot publish drafts');
select throws_ok($$insert into storage.objects (bucket_id, name, owner, metadata)
  values ('media', 'editor-cover', auth.uid(), '{}')$$, '42501', null, 'editors cannot upload blog images');

-- Profile lists
reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select lives_ok($$update public.profiles set education = '[{"school":"MANIT"}]', experience = '[{"title":"Intern"}]',
  projects = '[{"name":"Knowvy"}]' where id = auth.uid()$$, 'can save own lists');
select throws_ok($$update public.profiles set projects = '{}' where id = auth.uid()$$, null, null, 'lists must be arrays');
select throws_ok($$update public.profiles set education = (select jsonb_agg('{}'::jsonb) from generate_series(1, 11))
  where id = auth.uid()$$, '23514', null, 'ten entries at most');
select lives_ok($$update public.profiles set is_public = true where id = auth.uid()$$, 'can publish the profile');
select pg_temp.visitor();
select is((select education->0->>'school' from public.public_profile('alice')), 'MANIT', 'the public page gets the lists');

-- Rejected businesses can be sent again
reset role;
select set_config('test.org', (select id::text from public.organisations where slug = 'acme'), true);
select pg_temp.login('00000000-0000-0000-0000-0000000000c3');
select lives_ok($$select public.review_organisation(current_setting('test.org')::uuid, 'rejected', 'add details')$$,
  'admin can reject');
select pg_temp.login('00000000-0000-0000-0000-0000000000b2');
select throws_ok($$select public.resubmit_organisation(current_setting('test.org')::uuid, 'Mine', 'business')$$,
  '42501', 'not allowed', 'others cannot resubmit it');
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select lives_ok($$select public.resubmit_organisation(current_setting('test.org')::uuid, 'Acme Labs', 'startup')$$,
  'the owner can resubmit');
select is((select status::text from public.organisations where slug = 'acme'), 'pending', 'and it waits for approval again');
select throws_ok($$select public.resubmit_organisation(current_setting('test.org')::uuid, 'Again', 'startup')$$,
  null, 'only a rejected request can be resubmitted', 'only rejected requests can be resubmitted');

-- Logos and blog images
select lives_ok($$insert into storage.objects (bucket_id, name, owner, metadata)
  values ('logos', current_setting('test.org') || '/logo', auth.uid(), '{}')$$, 'the owner can upload a logo');
select throws_ok($$insert into storage.objects (bucket_id, name, owner, metadata)
  values ('logos', current_setting('test.org') || '/other', auth.uid(), '{}')$$, '42501', null, 'one logo file only');
select throws_ok($$insert into storage.objects (bucket_id, name, owner, metadata)
  values ('media', 'x', auth.uid(), '{}')$$, '42501', null, 'members cannot upload blog images');
select pg_temp.login('00000000-0000-0000-0000-0000000000b2');
select is(pg_temp.affected($$delete from storage.objects where bucket_id = 'logos'$$), 0::bigint,
  'others cannot delete the logo');
select throws_ok($$insert into storage.objects (bucket_id, name, owner, metadata)
  values ('logos', current_setting('test.org') || '/logo', auth.uid(), '{}')$$, '42501', null, 'others cannot upload it');
select pg_temp.login('00000000-0000-0000-0000-0000000000c3');
select lives_ok($$insert into storage.objects (bucket_id, name, owner, metadata)
  values ('media', 'cover', auth.uid(), '{}')$$, 'admins can upload blog images');

-- Publishing
select lives_ok($$update public.posts set status = 'published' where slug = 'first-post'$$, 'admins can publish');
select pg_temp.visitor();
select is((select count(*) from public.posts where published_at is not null), 1::bigint,
  'a published post is public and dated');
select pg_temp.login('00000000-0000-0000-0000-0000000000d4');
select is((select count(*) from public.posts), 1::bigint, 'editors can read published posts');
select is(pg_temp.affected($$update public.posts set title = 'changed'$$), 0::bigint, 'editors cannot edit published posts');
select is(pg_temp.affected($$delete from public.posts$$), 0::bigint, 'editors cannot delete published posts');
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select is(pg_temp.affected($$update public.posts set title = 'hacked'$$), 0::bigint, 'members cannot edit posts');

-- Suspension (also verify public_profile and avatar uploads stop working)
reset role;
update public.profiles set is_public = true where id = '00000000-0000-0000-0000-0000000000b2';
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select throws_ok($$select public.set_member_suspended('00000000-0000-0000-0000-0000000000b2', true)$$,
  '42501', 'admins only', 'members cannot suspend');
select pg_temp.login('00000000-0000-0000-0000-0000000000c3');
select lives_ok($$select public.set_member_suspended('00000000-0000-0000-0000-0000000000b2', true)$$,
  'admin can suspend');
select pg_temp.login('00000000-0000-0000-0000-0000000000b2');
select is(pg_temp.affected($$update public.profiles set bio = 'still here' where id = auth.uid()$$), 0::bigint,
  'suspended member cannot edit');
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner, metadata)
    values ('avatars', '00000000-0000-0000-0000-0000000000b2/avatar', auth.uid(), '{"mimetype":"image/webp"}')$$,
  '42501', null, 'suspended member cannot upload avatar'
);
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select is((select count(*) from public.profiles), 1::bigint, 'suspended member leaves the directory');
select is((select count(*) from public.public_profile('bob')), 0::bigint,
  'suspended member leaves public_profile() for members');
select pg_temp.visitor();
select is((select count(*) from public.public_profile('bob')), 0::bigint,
  'suspended member leaves public_profile() for visitors');

-- Server key and account deletion
reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select is(pg_temp.affected(
  $$delete from storage.objects
    where bucket_id = 'avatars' and name = '00000000-0000-0000-0000-0000000000a1/avatar'$$
), 1::bigint, 'alice can delete her own avatar');
reset role;
set local role service_role;
select lives_ok($$select * from public.profiles, public.org_members, public.organisations$$,
  'server functions can read tables');
reset role;
select lives_ok($$delete from auth.users where id = '00000000-0000-0000-0000-0000000000a1'$$,
  'an account can be deleted');
select is((select count(*) from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 0::bigint,
  'its profile goes with it');
select is((select count(*) from public.org_members), 0::bigint, 'and its memberships');

select * from finish();
rollback;
