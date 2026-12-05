-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run.

create table recipients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table postcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  recipient_id uuid not null references recipients on delete restrict,
  written_on date,
  sent_on date,
  received_on date,
  note text,
  front_path text,
  back_path text,
  received_path text,
  created_at timestamptz not null default now(),
  constraint received_after_sent check (received_on is null or sent_on is null or received_on >= sent_on)
);

-- Newer Supabase projects don't expose new tables to the API by default; allow logged-in users only.
grant select, insert, update, delete on recipients, postcards to authenticated;

-- Row level security: the anon key in config.js is public, so every row is locked to its owner.
alter table recipients enable row level security;
alter table postcards enable row level security;

create policy "own recipients" on recipients for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own postcards" on postcards for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Private photo bucket; each user may only touch files under their own <user id>/ folder.
insert into storage.buckets (id, name, public) values ('photos', 'photos', false);

create policy "own photos read" on storage.objects for select
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos write" on storage.objects for insert
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos delete" on storage.objects for delete
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
