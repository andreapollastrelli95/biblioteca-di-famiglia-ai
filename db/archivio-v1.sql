-- Specifica PostgreSQL 1 per un progetto Supabase vuoto e dedicato.
-- Applicare solo dopo la scelta esplicita di migrare. Gli inviti sono amministrativi.
begin;
create table public.families(id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now());
create table public.members(
 user_id uuid primary key references auth.users(id) on delete cascade,
 family_id uuid not null references public.families(id),
 name text not null,
 unique(family_id,user_id)
);
create table public.books(
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.families(id),
 created_by uuid not null default auth.uid(),
 edition jsonb not null check(jsonb_typeof(edition)='object'),
 created_at timestamptz not null default now(),
 foreign key(family_id,created_by) references public.members(family_id,user_id),
 unique(family_id,id)
);
create unique index edition_isbn on public.books(family_id,(edition->>'isbn')) where coalesce(edition->>'isbn','')<>'';
create table public.book_versions(
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null, book_id uuid not null,
 content jsonb not null,
 created_at timestamptz not null default now(),
 foreign key(family_id,book_id) references public.books(family_id,id)
);
create table public.reading_profiles(
 user_id uuid primary key default auth.uid() references public.members(user_id) on delete cascade,
 preferences jsonb not null default '{}'::jsonb,
 progress jsonb not null default '{}'::jsonb,
 notes jsonb not null default '{}'::jsonb,
 searches jsonb not null default '[]'::jsonb
);
create table public.jobs(
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null, book_id uuid not null, fingerprint text not null,
 phase text not null, state text not null default 'waiting' check(state in ('waiting','running','done','quota','retry','review')),
 attempts integer not null default 0, run_at timestamptz not null default now(),
 unique(book_id,phase,fingerprint), foreign key(family_id,book_id) references public.books(family_id,id)
);
alter table public.families enable row level security;
alter table public.members enable row level security;
alter table public.books enable row level security;
alter table public.book_versions enable row level security;
alter table public.reading_profiles enable row level security;
alter table public.jobs enable row level security;
revoke all on public.families,public.members,public.books,public.book_versions,public.reading_profiles,public.jobs from public,anon,authenticated;
grant select on public.members,public.families,public.books,public.book_versions,public.reading_profiles,public.jobs to authenticated;
grant insert on public.books, public.book_versions,public.reading_profiles to authenticated;
grant update(edition) on public.books to authenticated;
grant update(preferences,progress,notes,searches) on public.reading_profiles to authenticated;
create policy mine on public.members for select to authenticated using (user_id=(select auth.uid()));
create policy family on public.families for select to authenticated using (id in(select family_id from public.members));
create policy family_books on public.books for select to authenticated using (family_id in(select family_id from public.members));
create policy insert_books on public.books for insert to authenticated with check (family_id in(select family_id from public.members) and created_by=(select auth.uid()));
create policy edit_books on public.books for update to authenticated using (family_id in(select family_id from public.members)) with check (family_id in(select family_id from public.members));
create policy revisions on public.book_versions for select to authenticated using(family_id in(select family_id from public.members));
create policy new_revision on public.book_versions for insert to authenticated with check(family_id in(select family_id from public.members));
create policy profile on public.reading_profiles for all to authenticated using (user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy queue_status on public.jobs for select to authenticated using (family_id in(select family_id from public.members));
insert into storage.buckets(id,name,public) values ('biblioteca','biblioteca',false);
create policy library_read on storage.objects for select to authenticated using(bucket_id='biblioteca' and split_part(name,'/',1) in (select family_id::text from public.members));
create policy library_upload on storage.objects for insert to authenticated with check(bucket_id='biblioteca' and split_part(name,'/',1) in (select family_id::text from public.members));
commit;
