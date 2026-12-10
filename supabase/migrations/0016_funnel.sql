-- 三角度体检 2 (1.0.88): the 漏斗页 (/stats/). Only accounts listed in admins may call funnel_stats(); it reads the
-- milestones (ms_*) every save already carries, plus play_time days and review_log rows. Nothing new is recorded.
create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admins enable row level security;
revoke all on table public.admins from public, anon, authenticated;
create or replace function public.funnel_stats()
returns table (nick text, joined timestamptz, last_seen timestamptz, lvl int, play_min int, no_german boolean, placed_to int, first_q numeric, lv2 numeric, lv3 numeric, lv10 numeric, boss1 boolean, days int, phone_rows int)
language plpgsql stable security definer set search_path to 'public'
as $function$
begin
  if not exists (select 1 from admins a where a.user_id = auth.uid()) then raise exception 'not admin'; end if;
  return query
  select p.nickname::text, u.created_at, s.updated_at, coalesce((s.data->>'level')::int, 0),
    round(coalesce((s.data->'flags'->>'playSec')::numeric, 0) / 60)::int,
    coalesce((s.data->'flags'->>'noGerman')::boolean, false),
    (select max(substring(k from 9)::int) from jsonb_object_keys(coalesce(s.data->'flags', '{}'::jsonb)) k where k ~ '^ms_place[0-9]+$'),
    (select min(v.value::text::numeric) from jsonb_each(coalesce(s.data->'flags', '{}'::jsonb)) v where v.key like 'ms\_q\_%' and jsonb_typeof(v.value) = 'number'),
    (s.data->'flags'->>'ms_lv2')::numeric, (s.data->'flags'->>'ms_lv3')::numeric, (s.data->'flags'->>'ms_lv10')::numeric,
    coalesce((s.data->'flags'->>'bossKills')::numeric, 0) > 0,
    (select count(*)::int from play_time t where t.user_id = u.id),
    (select count(*)::int from review_log r where r.user_id = u.id)
  from auth.users u
  left join profiles p on p.id = u.id
  left join saves s on s.user_id = u.id
  order by u.created_at desc;
end;
$function$;
revoke all on function public.funnel_stats() from public, anon;
grant execute on function public.funnel_stats() to authenticated;
