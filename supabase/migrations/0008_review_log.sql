-- 手机复习页 (Lucas 2026-11-28 选方案 1, 游戏设计 三「手机复习页」): the phone never writes saves. Each answer there is
-- one row here; the game on the computer folds rows after flags.mobileSeq into the save. Players insert and read
-- their own rows only; no update, no delete.
create table if not exists public.review_log (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  word text not null check (char_length(word) between 1 and 120),
  result text not null check (result in ('clean', 'shaky', 'wrong')),
  at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists review_log_user_id on public.review_log (user_id, id);
alter table public.review_log enable row level security;
drop policy if exists "review_log: read own" on public.review_log;
create policy "review_log: read own" on public.review_log for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "review_log: insert own" on public.review_log;
create policy "review_log: insert own" on public.review_log for insert to authenticated with check ((select auth.uid()) = user_id);
grant select, insert on public.review_log to authenticated;
