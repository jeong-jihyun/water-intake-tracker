-- 물한잔(PRJ-0483) 마시기 알림. 알림 주소와 보낼 시각만 둔다. 마신 기록은 저장하지 않는다.
create table public.mul_push (
  endpoint text primary key check (length(endpoint) between 20 and 1000),
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  times timestamptz[] not null default '{}' check (coalesce(array_length(times, 1), 0) <= 200),
  next_at timestamptz,
  updated_at timestamptz not null default now()
);
create index mul_push_next on public.mul_push (next_at) where next_at is not null;

-- 서버만 읽는 값: 알림 열쇠(함수가 처음 불릴 때 스스로 만든다)와 1분 확인용 암호
create table public.mul_config (
  only_one boolean primary key default true check (only_one),
  cron_secret text not null default (gen_random_uuid()::text || gen_random_uuid()::text),
  vapid jsonb
);
insert into public.mul_config default values;

alter table public.mul_push enable row level security;
alter table public.mul_config enable row level security;
revoke all on public.mul_push, public.mul_config from anon, authenticated;

-- 보낼 때가 된 것을 꺼내면서 다음 시각으로 넘긴다. 30분 넘게 밀린 것은 보내지 않고 넘기기만 한다
create function public.mul_claim()
returns table (endpoint text, p256dh text, auth text)
language sql security definer set search_path = ''
as $$
  with due as (
    select p.endpoint, p.next_at as was from public.mul_push p
    where p.next_at <= now() order by p.next_at limit 200 for update skip locked
  ), moved as (
    update public.mul_push p
    set times = array(select t from unnest(p.times) t where t > now() order by t),
        next_at = (select min(t) from unnest(p.times) t where t > now())
    from due where p.endpoint = due.endpoint
    returning p.endpoint, p.p256dh, p.auth, due.was
  )
  select m.endpoint, m.p256dh, m.auth from moved m where m.was > now() - interval '30 minutes'
$$;

-- 보낼 것이 있을 때만 함수를 부른다 (무료 호출 수를 아낀다)
create function public.mul_tick()
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.mul_push where next_at <= now()) then
    perform net.http_post(
      url := 'https://vvnbwfkmjaxgwjfrrbvk.supabase.co/functions/v1/mul-push',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select cron_secret from public.mul_config)),
      body := '{"op":"send"}'::jsonb);
  end if;
end $$;

revoke all on function public.mul_claim(), public.mul_tick() from public, anon, authenticated;
grant execute on function public.mul_claim() to service_role;

select cron.schedule('mul-hanjan-push', '* * * * *', 'select public.mul_tick()');
select cron.schedule('mul-hanjan-clean', '17 18 * * *', $$delete from public.mul_push where next_at is null and updated_at < now() - interval '30 days'$$);
