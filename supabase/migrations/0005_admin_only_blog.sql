-- Keep posts_read (published posts for everyone) and public image URLs unchanged.
alter policy posts_staff on public.posts
  using (public.is_staff(array['admin']))
  with check (public.is_staff(array['admin']));

alter policy media_staff on storage.objects
  using (bucket_id = 'media' and public.is_staff(array['admin']))
  with check (bucket_id = 'media' and public.is_staff(array['admin']));