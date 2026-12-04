-- 1.0.49 (Lucas 2026-12-04 按推荐): minutes studied on the phone without network are credited after it reconnects,
-- from the answer times in review_log. Only rows answered 5+ minutes before they reached the server count (the page
-- was offline); each minute with an answer = 1 minute, at most 60 a day, only the last 7 days, a minute never twice.
-- Credited minutes go into play_time (时长榜, 连续天数) without touching last_at, so play_tick's real-time cap stays.
create table if not exists public.play_offline_min (user_id uuid not null references auth.users(id) on delete cascade, m timestamptz not null, primary key (user_id, m));
alter table public.play_offline_min enable row level security;
revoke all on table public.play_offline_min from public, anon, authenticated;
create or replace function public.play_offline()
returns integer
language plpgsql volatile security definer set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  total integer := 0;
  r record;
  had integer;
  add integer;
begin
  if me is null then return 0; end if;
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
    add := least(r.n, greatest(0, 60 - (had - r.n)));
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
