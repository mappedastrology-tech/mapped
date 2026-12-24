-- The Free plan's one tarot card a day, counted by the server.
--
-- Before this, the count lived in the browser, so clearing it, switching
-- between phone and computer, or moving the device clock gave another pull.
--
-- One row per person per day. The day is the person's own date, worked out
-- here from the server clock and profiles.timezone, never from the device.
-- The app can read its own rows but can't write, change or delete them except
-- through claim_tarot_daily_pull, which records the first pull of the day and
-- hands back the stored one after that. Two taps, two tabs or two devices all
-- get the same card. Deleting a saved reading doesn't touch this table.
--
-- Additive only: a new table and three functions. Nothing existing changes.
-- To undo:
--   drop function if exists public.claim_tarot_daily_pull(text, text, boolean);
--   drop function if exists public.get_tarot_daily_pull();
--   drop function if exists public.tarot_pull_day(uuid);
--   drop table if exists public.tarot_daily_pulls;
-- The app falls back to its old browser count when these are missing.

create table if not exists public.tarot_daily_pulls (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  deck_id text not null,
  card_id text not null,
  reversed boolean,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.tarot_daily_pulls enable row level security;

drop policy if exists tarot_daily_pulls_select_own on public.tarot_daily_pulls;
create policy tarot_daily_pulls_select_own on public.tarot_daily_pulls
  for select to authenticated using (auth.uid() = user_id);

-- No insert, update or delete policy, and no grants for them either: the
-- only way in is the claim function below.
revoke insert, update, delete, truncate on public.tarot_daily_pulls from anon, authenticated;

-- The person's own date right now. An unknown or missing time zone counts as
-- UTC rather than failing.
create or replace function public.tarot_pull_day(p_user uuid)
returns date
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
declare
  tz text;
begin
  select p.timezone into tz from public.profiles p where p.id = p_user;
  if tz is null or not exists (select 1 from pg_catalog.pg_timezone_names n where n.name = tz) then
    tz := 'UTC';
  end if;
  return (now() at time zone tz)::date;
end;
$$;

revoke all on function public.tarot_pull_day(uuid) from public, anon, authenticated;

create or replace function public.get_tarot_daily_pull()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
declare
  uid uuid := auth.uid();
  d date;
  r public.tarot_daily_pulls%rowtype;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  d := public.tarot_pull_day(uid);
  select * into r from public.tarot_daily_pulls t where t.user_id = uid and t.day = d;
  return jsonb_build_object('day', d, 'deck', r.deck_id, 'card', r.card_id, 'reversed', r.reversed);
end;
$$;

create or replace function public.claim_tarot_daily_pull(p_deck text, p_card text, p_reversed boolean default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_catalog
as $$
declare
  uid uuid := auth.uid();
  d date;
  won boolean;
  r public.tarot_daily_pulls%rowtype;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if p_deck is null or p_card is null or length(p_deck) not between 1 and 64 or length(p_card) not between 1 and 128 then
    raise exception 'bad pull' using errcode = '22023';
  end if;
  d := public.tarot_pull_day(uid);
  insert into public.tarot_daily_pulls (user_id, day, deck_id, card_id, reversed)
    values (uid, d, p_deck, p_card, p_reversed)
    on conflict (user_id, day) do nothing;
  won := found;
  select * into r from public.tarot_daily_pulls t where t.user_id = uid and t.day = d;
  return jsonb_build_object('day', d, 'deck', r.deck_id, 'card', r.card_id, 'reversed', r.reversed, 'claimed', won);
end;
$$;

revoke all on function public.get_tarot_daily_pull() from public, anon;
revoke all on function public.claim_tarot_daily_pull(text, text, boolean) from public, anon;
grant execute on function public.get_tarot_daily_pull() to authenticated;
grant execute on function public.claim_tarot_daily_pull(text, text, boolean) to authenticated;
