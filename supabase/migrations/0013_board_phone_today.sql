-- 1.0.48 (Lucas 2026-12-04 按推荐): 今日答对 also counts the phone's answers of today (Berlin) that the computer has not
-- folded into the save yet: review_log rows after the save's flags.mobileSeq with result clean / shaky. Once the game
-- folds them they are in board.daily and past mobileSeq, so nothing counts twice. Same for the plausibility check.
-- Everything else is unchanged from 0012.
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
  ), scored as (
    select user_id, nickname, level, (bd->>'cefr')::int as cefr, streak,
      case kind
        when 'daily' then (case when today then coalesce((bd->>'daily')::int, 0) else 0 end) + phone_today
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
        and (case when today then coalesce((bd->>'daily')::int, 0) else 0 end) + phone_today <= 12 * day_min + 30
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
