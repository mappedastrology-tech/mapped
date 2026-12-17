-- Saved rituals follow the account.
--
-- The heart on a ritual used to write only to the device's own storage, so a
-- ritual saved on the website never reached the phone app. One row per saved
-- ritual per person. ritual_id is the app library's id for its own rituals,
-- or "web:<post>:<ritual>" for one saved from a holiday post, which carries
-- its words in content because the app's library does not have it.

create table if not exists public.saved_rituals (
  user_id uuid not null references auth.users (id) on delete cascade,
  ritual_id text not null,
  content jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, ritual_id)
);

alter table public.saved_rituals enable row level security;

drop policy if exists "Users read own saved rituals" on public.saved_rituals;
create policy "Users read own saved rituals" on public.saved_rituals
  for select using ((select auth.uid()) = user_id);
drop policy if exists "Users insert own saved rituals" on public.saved_rituals;
create policy "Users insert own saved rituals" on public.saved_rituals
  for insert with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own saved rituals" on public.saved_rituals;
create policy "Users update own saved rituals" on public.saved_rituals
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users delete own saved rituals" on public.saved_rituals;
create policy "Users delete own saved rituals" on public.saved_rituals
  for delete using ((select auth.uid()) = user_id);
