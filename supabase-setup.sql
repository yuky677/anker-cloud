-- ANKER Cloud: run this entire script in Supabase SQL Editor.
-- Private bucket: files are never publicly readable.
insert into storage.buckets (id, name, public, file_size_limit)
values ('anker-files', 'anker-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

create table if not exists public.user_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  object_path text not null unique,
  mime_type text,
  size_bytes bigint not null default 0,
  created_at timestamptz not null default now()
);

alter table public.user_files enable row level security;

drop policy if exists "Users can read own file records" on public.user_files;
create policy "Users can read own file records" on public.user_files
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can add own file records" on public.user_files;
create policy "Users can add own file records" on public.user_files
for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can delete own file records" on public.user_files;
create policy "Users can delete own file records" on public.user_files
for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Upload into own ANKER folder" on storage.objects;
create policy "Upload into own ANKER folder" on storage.objects
for insert to authenticated with check (
  bucket_id = 'anker-files' and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Read own ANKER files" on storage.objects;
create policy "Read own ANKER files" on storage.objects
for select to authenticated using (
  bucket_id = 'anker-files' and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Delete own ANKER files" on storage.objects;
create policy "Delete own ANKER files" on storage.objects
for delete to authenticated using (
  bucket_id = 'anker-files' and (storage.foldername(name))[1] = auth.uid()::text
);
