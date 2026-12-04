-- 1.0.45 (排行榜改版, Lucas 2026-12-04): the leaderboard also returns `streak`, days in a row with server-timed minutes
-- (play_time) ending today or yesterday (Berlin). Ranking, limits and the 1.0.26 plausibility check are unchanged.
-- Clients before 1.0.45 ignore the extra column; 1.0.45 hides the 🔥 badge until this has run.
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
           coalesce((select count(*) from (select t.day, (row_number() over (order by t.day desc) - 1)::int as rn, max(t.day) over () as top from play_time t where t.user_id = s.user_id and t.minutes > 0) q where q.top >= (now() at time zone 'Europe/Berlin')::date - 1 and q.day = q.top - q.rn), 0)::int as streak
    from saves s join profiles p on p.id = s.user_id
    where coalesce((s.data->'board'->>'hidden')::boolean, false) = false
  ), scored as (
    select user_id, nickname, level, (bd->>'cefr')::int as cefr, streak,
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
  select (row_number() over (order by score desc, extra desc, level desc))::int as pos, nickname, level, score, extra, user_id = auth.uid() as me, cefr, streak
  from scored
  where (score > 0 or (kind = 'cefr' and extra > 0)) and (kind <> 'gram' or gram_n >= 50) and (plausible or kind in ('dmin', 'tmin'))
  order by score desc, extra desc, level desc
  limit greatest(1, least(lim, 100));
$function$;
revoke all on function public.leaderboard(text, integer) from public, anon;
grant execute on function public.leaderboard(text, integer) to authenticated;
