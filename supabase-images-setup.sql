-- Nursing study cards: one-time setup for pictures in card sections.
-- Paste this whole file into Supabase > SQL Editor > New query, then click Run.
-- It is safe to run again; it never deletes pictures.
--
-- What it does: makes a PRIVATE storage bucket called "card-images". Each person's
-- pictures go in a folder named after their user id, and the rules below let a
-- signed-in person see, add and delete only the files in their own folder.
-- Visitors who aren't signed in get no access. Pictures are compressed in the
-- browser first (usually 50-250 KB each), so the free plan's 1 GB holds thousands.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('card-images', 'card-images', false, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users read their own card images"   on storage.objects;
drop policy if exists "Users add their own card images"    on storage.objects;
drop policy if exists "Users change their own card images" on storage.objects;
drop policy if exists "Users delete their own card images" on storage.objects;

create policy "Users read their own card images" on storage.objects
  for select to authenticated
  using (bucket_id = 'card-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users add their own card images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'card-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users change their own card images" on storage.objects
  for update to authenticated
  using (bucket_id = 'card-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'card-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users delete their own card images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'card-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Quick check: this should list 4 policies.
select policyname, cmd from pg_policies
where schemaname = 'storage' and tablename = 'objects' and policyname like '%card images%'
order by policyname;
