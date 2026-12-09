-- 排行榜防作弊补强 (陌生人加入前, 2026-12-09). The learning numbers still come from the browser-written save; this
-- closes the holes the 1.0.26 check (0011) left open. Nothing in any save is changed.
-- 1. play_tick: at most 600 server-timed minutes a day (时长榜, and the budget every other check is measured by), and
--    two tabs reporting at the same moment can no longer both be credited (per-player lock). play_offline: same cap.
-- 2. board.bulk (confirmed in bulk, not held to the per-minute limit) was trusted up to 6000: now it counts only up to
--    40 x the words confirmed by answering (a band confirms after 8 right spot checks, a band has <= ~290 words).
-- 3. 水平榜 claims are checked: B-level n needs 95% of the words that band's 70% takes (A1 940, A2 1530, B1 1510,
--    B2 1350 confirmed words; band sizes 1419/2299/2277/2040 in 1.0.52), cefrPct 0-100 and within the words.
-- 4. 语法榜: trials at most 24 (20 stars + 4 stages), gramOk at most gramN; mastered at most 8200 (8035 words).
-- 5. board_ban: Lucas puts a user_id there (SQL Editor) and that player is off every board, the time boards included.
-- 6. review_log: a row's time can not lie in the future, at most 3000 rows per player per day (refused as 23514,
--    which the phone drops instead of retrying).
-- 7. profiles.level stays within 1-200, named >= 0.
-- A player who fails 2-4 stays off 今日 / 总 / 水平 / 语法 like 0011; the queries at the end show who and why.
create table if not exists public.board_ban (user_id uuid primary key references auth.users(id) on delete cascade, note text, created_at timestamptz not null default now());
alter table public.board_ban enable row level security;
revoke all on table public.board_ban from public, anon, authenticated;
create or replace function public.play_tick(mins integer)
returns integer
language plpgsql volatile security definer set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  d date := (now() at time zone 'Europe/Berlin')::date;
  last timestamptz;
  had integer;
  ok integer;
begin
  if me is null then return 0; end if;
  perform pg_advisory_xact_lock(hashtextextended('play:' || me::text, 0));
  select max(last_at) into last from play_time where user_id = me;
  select coalesce(sum(minutes), 0)::int into had from play_time where user_id = me and day = d;
  ok := greatest(0, least(coalesce(mins, 0), 5, 600 - had, case when last is null then 5 else floor(extract(epoch from (now() - last)) / 60.0)::int end));
  insert into play_time as p (user_id, day, minutes, last_at) values (me, d, ok, now())
  on conflict (user_id, day) do update set minutes = p.minutes + excluded.minutes, last_at = case when excluded.minutes > 0 then now() else p.last_at end;
  return ok;
end;
$function$;
revoke all on function public.play_tick(integer) from public, anon;
grant execute on function public.play_tick(integer) to authenticated;
create or replace function public.play_offline()
returns integer
language plpgsql volatile security definer set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  total integer := 0;
  r record;
  had integer;
  day_min integer;
  add integer;
begin
  if me is null then return 0; end if;
  perform pg_advisory_xact_lock(hashtextextended('play:' || me::text, 0));
  for r in
    with ins as (
      insert into play_offline_min (user_id, m)
      select distinct me, date_trunc('minute', l.at) from review_log l
      where l.user_id = me and l.result <> 'preview' and l.at <= l.created_at - interval '5 minutes' and l.at > now() - interval '7 days'
      on conflict do nothing
      returning m
    )
    select (m at time zone 'Europe/Berlin')::date as d, count(*)::int as n from ins group by 1
  loop
    select count(*)::int into had from play_offline_min where user_id = me and (m at time zone 'Europe/Berlin')::date = r.d;
    select coalesce(sum(minutes), 0)::int into day_min from play_time where user_id = me and day = r.d;
    add := least(r.n, greatest(0, 60 - (had - r.n)), greatest(0, 600 - day_min));
    if add > 0 then
      insert into play_time as p (user_id, day, minutes) values (me, r.d, add)
      on conflict (user_id, day) do update set minutes = p.minutes + excluded.minutes;
      total := total + add;
    end if;
  end loop;
  return total;
end;
$function$;
revoke all on function public.play_offline() from public, anon;
grant execute on function public.play_offline() to authenticated;
create or replace function public.review_log_guard() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
begin
  new.at := least(new.at, now());
  if (select count(*) from review_log r where r.user_id = new.user_id and r.created_at > now() - interval '1 day') >= 3000 then
    raise exception 'review_log: daily limit' using errcode = 'check_violation';
  end if;
  return new;
end;
$function$;
revoke all on function public.review_log_guard() from public, anon, authenticated;
drop trigger if exists review_log_guard on public.review_log;
create trigger review_log_guard before insert on public.review_log for each row execute function public.review_log_guard();
create or replace function public.profiles_clamp() returns trigger
language plpgsql set search_path to 'public' as $function$
begin
  new.level := greatest(1, least(coalesce(new.level, 1), 200));
  new.named := greatest(0, coalesce(new.named, 0));
  return new;
end;
$function$;
revoke all on function public.profiles_clamp() from public, anon, authenticated;
drop trigger if exists profiles_clamp on public.profiles;
create trigger profiles_clamp before insert or update on public.profiles for each row execute function public.profiles_clamp();
drop function if exists public.leaderboard(text, integer);
create function public.leaderboard(kind text, lim integer default 20)
returns table(pos integer, nickname text, level integer, score integer, extra integer, me boolean, cefr integer, streak integer)
language sql stable security definer set search_path to 'public'
as $function$
  with b as (
    select s.user_id, p.nickname, p.level, s.data->'board' as bd,
           (s.data->'board'->>'day') = to_char((now() at time zone 'Europe/Berlin')::date, 'YYYY-MM-DD') as today,
           coalesce((select sum(t.minutes) from play_time t where t.user_id = s.user_id and t.day = (now() at time zone 'Europe/Berlin')::date), 0)::int as day_min,
           coalesce((select sum(t.minutes) from play_time t where t.user_id = s.user_id), 0)::int as total_min,
           coalesce((select count(*) from review_log r where r.user_id = s.user_id and r.id > coalesce((s.data->'flags'->>'mobileSeq')::bigint, 0) and r.result in ('clean', 'shaky') and (r.at at time zone 'Europe/Berlin')::date = (now() at time zone 'Europe/Berlin')::date), 0)::int as phone_today,
           coalesce((select count(*) from (select t.day, (row_number() over (order by t.day desc) - 1)::int as rn, max(t.day) over () as top from play_time t where t.user_id = s.user_id and t.minutes > 0) q where q.top >= (now() at time zone 'Europe/Berlin')::date - 1 and q.day = q.top - q.rn), 0)::int as streak
    from saves s join profiles p on p.id = s.user_id
    where coalesce((s.data->'board'->>'hidden')::boolean, false) = false
      and not exists (select 1 from board_ban x where x.user_id = s.user_id)
  ), n as (
    select b.*,
      greatest(0, coalesce((bd->>'mastered')::int, 0)) as m,
      greatest(0, coalesce((bd->>'bulk')::int, 0)) as bulk_raw,
      greatest(0, coalesce((bd->>'gramN')::int, 0)) as gram_n,
      greatest(0, coalesce((bd->>'gramOk')::int, 0)) as gram_ok,
      greatest(0, coalesce((bd->>'trials')::int, 0)) as trials,
      coalesce((bd->>'cefr')::int, 0) as cefr_raw,
      coalesce((bd->>'cefrPct')::int, 0) as cefr_pct
    from b
  ), g as (
    select n.*,
      least(bulk_raw, m, 40 * least(greatest(0, m - bulk_raw), 6 * total_min)) as bulk_ok,
      case cefr_raw when 1 then 940 when 2 then 1530 when 3 then 1510 when 4 then 1350 else 0 end as cefr_need,
      case cefr_raw when 0 then 1419 when 1 then 2299 when 2 then 2277 when 3 then 2040 else 0 end as next_band
    from n
  ), scored as (
    select user_id, nickname, level, cefr_raw as cefr, streak,
      case kind
        when 'daily' then (case when today then coalesce((bd->>'daily')::int, 0) else 0 end) + phone_today
        when 'total' then m
        when 'gram' then trials
        when 'dmin' then day_min
        when 'tmin' then total_min
        when 'cefr' then cefr_raw
      end as score,
      case kind
        when 'total' then level
        when 'gram' then case when gram_n > 0 then round(100.0 * gram_ok / gram_n)::int else 0 end
        when 'cefr' then cefr_pct
        else 0
      end as extra,
      gram_n,
      (m - bulk_ok <= 6 * total_min + 50
        and (case when today then coalesce((bd->>'daily')::int, 0) else 0 end) + phone_today <= 12 * day_min + 30
        and gram_n <= 12 * total_min + 50
        and gram_ok <= gram_n
        and trials <= 24
        and m <= 8200
        and cefr_raw between 0 and 4 and m >= cefr_need
        and cefr_pct between 0 and 100 and cefr_pct * next_band <= 100 * m) as plausible
    from g
  )
  select (row_number() over (order by score desc, extra desc, level desc))::int as pos, nickname, level, score, extra, user_id = auth.uid() as me, cefr, streak
  from scored
  where (score > 0 or (kind = 'cefr' and extra > 0)) and (kind <> 'gram' or gram_n >= 50) and (plausible or kind in ('dmin', 'tmin'))
  order by score desc, extra desc, level desc
  limit greatest(1, least(lim, 100));
$function$;
revoke all on function public.leaderboard(text, integer) from public, anon;
grant execute on function public.leaderboard(text, integer) to authenticated;

-- Hand-run in the SQL Editor (not part of the migration's effect):
-- Ban / unban:  insert into board_ban (user_id, note) select id, 'why' from profiles where nickname = 'NAME';
--               delete from board_ban where user_id = (select id from profiles where nickname = 'NAME');
-- Who is held back and why: see wortklinge-docs/排行榜防作弊/排行榜防作弊-2026-12-09.md (project files) (query 「谁被挡下」).
