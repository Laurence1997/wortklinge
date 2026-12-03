-- 1.0.26 (Lucas 2026-12-03 选 1): 排行榜合理性检查. Level, words, CEFR and grammar come from the browser-written save and
-- can be edited; the minutes are timed by the server (play_tick). A player whose mastered words, today's score or
-- grammar answers go past what their minutes allow (6 words a minute + 50, not counting up to 6000 words confirmed in
-- bulk by the placement test or the screening (board.bulk); 12 answers a minute + 30 today;
-- 12 grammar answers a minute + 50) stays off 今日 / 总 / 水平 / 语法 (the two time boards are unchanged).
-- Nothing in the save is changed. To see who is held back, run the query at the end of this file.
drop function if exists public.leaderboard(text, integer);
create function public.leaderboard(kind text, lim integer default 20)
returns table(pos integer, nickname text, level integer, score integer, extra integer, me boolean, cefr integer)
language sql stable security definer set search_path to 'public'
as $function$
  with b as (
    select s.user_id, p.nickname, p.level, s.data->'board' as bd,
           (s.data->'board'->>'day') = to_char((now() at time zone 'Europe/Berlin')::date, 'YYYY-MM-DD') as today,
           coalesce((select sum(t.minutes) from play_time t where t.user_id = s.user_id and t.day = (now() at time zone 'Europe/Berlin')::date), 0)::int as day_min,
           coalesce((select sum(t.minutes) from play_time t where t.user_id = s.user_id), 0)::int as total_min
    from saves s join profiles p on p.id = s.user_id
    where coalesce((s.data->'board'->>'hidden')::boolean, false) = false
  ), scored as (
    select user_id, nickname, level, (bd->>'cefr')::int as cefr,
      case kind
        when 'daily' then case when today then coalesce((bd->>'daily')::int, 0) else 0 end
        when 'total' then coalesce((bd->>'mastered')::int, 0)
        when 'gram' then coalesce((bd->>'trials')::int, 0)
        when 'dmin' then day_min
        when 'tmin' then total_min
        when 'cefr' then coalesce((bd->>'cefr')::int, 0)
      end as score,
      case kind
        when 'total' then level
        when 'gram' then case when coalesce((bd->>'gramN')::int, 0) > 0 then round(100.0 * coalesce((bd->>'gramOk')::int, 0) / (bd->>'gramN')::int)::int else 0 end
        when 'cefr' then coalesce((bd->>'cefrPct')::int, 0)
        else 0
      end as extra,
      coalesce((bd->>'gramN')::int, 0) as gram_n,
      -- 1.0.26 合理性检查: results the server-timed minutes cannot carry stay off the four learning boards.
      (coalesce((bd->>'mastered')::int, 0) - least(coalesce((bd->>'bulk')::int, 0), 6000) <= 6 * total_min + 50
        and (not today or coalesce((bd->>'daily')::int, 0) <= 12 * day_min + 30)
        and coalesce((bd->>'gramN')::int, 0) <= 12 * total_min + 50) as plausible
    from b
  )
  select (row_number() over (order by score desc, extra desc, level desc))::int as pos, nickname, level, score, extra, user_id = auth.uid() as me, cefr
  from scored
  where (score > 0 or (kind = 'cefr' and extra > 0)) and (kind <> 'gram' or gram_n >= 50) and (plausible or kind in ('dmin', 'tmin'))
  order by score desc, extra desc, level desc
  limit greatest(1, least(lim, 100));
$function$;
revoke all on function public.leaderboard(text, integer) from public, anon;
grant execute on function public.leaderboard(text, integer) to authenticated;

-- Who is held back (run by hand in the SQL Editor; not part of the migration's effect):
-- select p.nickname, (s.data->'board'->>'mastered')::int as mastered, (s.data->'board'->>'gramN')::int as gram_n, coalesce((select sum(minutes) from play_time t where t.user_id = s.user_id), 0) as total_min from saves s join profiles p on p.id = s.user_id where coalesce((s.data->'board'->>'mastered')::int, 0) - least(coalesce((s.data->'board'->>'bulk')::int, 0), 6000) > 6 * coalesce((select sum(minutes) from play_time t where t.user_id = s.user_id), 0) + 50 or coalesce((s.data->'board'->>'gramN')::int, 0) > 12 * coalesce((select sum(minutes) from play_time t where t.user_id = s.user_id), 0) + 50;
