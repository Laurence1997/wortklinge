create table if not exists public.play_time (user_id uuid not null references auth.users(id) on delete cascade, day date not null, minutes integer not null default 0, last_at timestamptz not null default '2000-01-01', primary key (user_id, day));
alter table public.play_time enable row level security;
revoke all on table public.play_time from public, anon, authenticated;
insert into public.play_time (user_id, day, minutes) select s.user_id, e.key::date, (e.value->>'minutes')::int from saves s, jsonb_each(case when jsonb_typeof(s.data->'log') = 'object' then s.data->'log' else '{}'::jsonb end) e where e.key ~ '^\d{4}-\d{2}-\d{2}$' and coalesce((e.value->>'minutes')::int, 0) > 0 on conflict do nothing;
create or replace function public.play_tick(mins integer)
returns integer
language plpgsql volatile security definer set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  d date := (now() at time zone 'Europe/Berlin')::date;
  last timestamptz;
  ok integer;
begin
  if me is null then return 0; end if;
  select max(last_at) into last from play_time where user_id = me;
  ok := greatest(0, least(coalesce(mins, 0), 5, case when last is null then 5 else floor(extract(epoch from (now() - last)) / 60.0)::int end));
  insert into play_time as p (user_id, day, minutes, last_at) values (me, d, ok, now())
  on conflict (user_id, day) do update set minutes = p.minutes + excluded.minutes, last_at = case when excluded.minutes > 0 then now() else p.last_at end;
  return ok;
end;
$function$;
revoke all on function public.play_tick(integer) from public, anon;
grant execute on function public.play_tick(integer) to authenticated;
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
      coalesce((bd->>'gramN')::int, 0) as gram_n
    from b
  )
  select (row_number() over (order by score desc, extra desc, level desc))::int as pos, nickname, level, score, extra, user_id = auth.uid() as me, cefr
  from scored
  where (score > 0 or (kind = 'cefr' and extra > 0)) and (kind <> 'gram' or gram_n >= 50)
  order by score desc, extra desc, level desc
  limit greatest(1, least(lim, 100));
$function$;
revoke all on function public.leaderboard(text, integer) from public, anon;
grant execute on function public.leaderboard(text, integer) to authenticated;
