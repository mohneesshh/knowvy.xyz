-- Permission tests. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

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

-- Before onboarding
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select throws_ok($$insert into public.organisations (slug, name, kind) values ('acme', 'Acme', 'business')$$,
  '42501', null, 'cannot register a business before confirming 18+');
select lives_ok($$update public.profiles set username = 'alice', is_adult = true where id = auth.uid()$$,
  'can finish own onboarding');
select throws_ok($$update public.profiles set suspended_at = null where id = auth.uid()$$,
  '42501', null, 'cannot touch own suspension');
select throws_ok($$insert into public.staff_roles values (auth.uid(), 'admin')$$,
  '42501', null, 'cannot make self admin');
select is(pg_temp.affected($$update public.profiles set full_name = 'hacked'
  where id = '00000000-0000-0000-0000-0000000000b2'$$), 0::bigint, 'cannot edit another profile');
select is((select count(*) from public.profiles), 1::bigint, 'unlisted profiles are hidden');

-- Directory
reset role;
update public.profiles set username = 'bob', is_adult = true, is_listed = true
  where id = '00000000-0000-0000-0000-0000000000b2';
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select is((select count(*) from public.profiles), 2::bigint, 'adults see listed profiles');
select pg_temp.visitor();
select throws_ok($$select * from public.profiles$$, '42501', null, 'visitors cannot read profiles');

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
  'staff can write posts');
select throws_ok($$insert into public.posts (slug, title, author_name) values ('Bad Slug/x', 'Bad', 'Admin')$$,
  '23514', null, 'slug must be URL safe');
select pg_temp.visitor();
select is((select count(*) from public.posts), 0::bigint, 'drafts are hidden');

-- Suspension
reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select throws_ok($$select public.set_member_suspended('00000000-0000-0000-0000-0000000000b2', true)$$,
  '42501', 'admins only', 'members cannot suspend');
select pg_temp.login('00000000-0000-0000-0000-0000000000c3');
select lives_ok($$select public.set_member_suspended('00000000-0000-0000-0000-0000000000b2', true)$$,
  'admin can suspend');
select pg_temp.login('00000000-0000-0000-0000-0000000000b2');
select is(pg_temp.affected($$update public.profiles set bio = 'still here' where id = auth.uid()$$), 0::bigint,
  'suspended member cannot edit');
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select is((select count(*) from public.profiles), 1::bigint, 'suspended member leaves the directory');

-- Server key and account deletion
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
