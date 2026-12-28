-- Trilingo: komentáre a srdiečka.
-- Celý tento súbor skopíruj do Supabase → SQL Editor → New query a klikni na Run. Stačí raz.

create table if not exists public.comments (
  id bigint generated always as identity primary key,
  post_key text not null check (char_length(post_key) between 1 and 120),
  lang text check (char_length(lang) <= 5),
  name text not null check (char_length(name) between 1 and 40),
  body text not null check (char_length(body) between 1 and 2000),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_key, created_at);
alter table public.comments enable row level security;

drop policy if exists "verejne vidno len schvalene" on public.comments;
create policy "verejne vidno len schvalene" on public.comments
  for select to anon, authenticated using (approved);

drop policy if exists "ktokolvek moze poslat komentar" on public.comments;
create policy "ktokolvek moze poslat komentar" on public.comments
  for insert to anon, authenticated with check (approved = false);

grant select, insert on public.comments to anon, authenticated;

create table if not exists public.likes (
  post_key text primary key check (char_length(post_key) between 1 and 120),
  count integer not null default 0
);
alter table public.likes enable row level security;

drop policy if exists "srdiecka vidi kazdy" on public.likes;
create policy "srdiecka vidi kazdy" on public.likes
  for select to anon, authenticated using (true);

grant select on public.likes to anon, authenticated;

create or replace function public.like_post(p_key text)
returns integer
language sql
security definer
set search_path = public
as $$
  insert into public.likes (post_key, count) values (p_key, 1)
  on conflict (post_key) do update set count = public.likes.count + 1
  returning count;
$$;
revoke all on function public.like_post(text) from public;
grant execute on function public.like_post(text) to anon, authenticated;
