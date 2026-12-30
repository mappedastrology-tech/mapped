-- One row per Dolly chat.
--
-- dolly_conversations allows one row per person per day, so a second chat on
-- the same day replaced the first. That table stays as it is, with its rows:
-- the site still reads it, and phone builds already installed still save to it
-- with ON CONFLICT (user_id, day), which needs its rule to stay.
--
-- The id comes from the app, so a chat keeps one id from its first message.

create table if not exists public.dolly_chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_dolly_chats_user_day
  on public.dolly_chats (user_id, day desc, updated_at desc);

alter table public.dolly_chats enable row level security;

revoke all on public.dolly_chats from anon;
grant select, insert, update, delete on public.dolly_chats to authenticated;
grant all on public.dolly_chats to service_role;

drop policy if exists "Users can read own chats" on public.dolly_chats;
create policy "Users can read own chats" on public.dolly_chats
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own chats" on public.dolly_chats;
create policy "Users can insert own chats" on public.dolly_chats
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own chats" on public.dolly_chats;
create policy "Users can update own chats" on public.dolly_chats
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own chats" on public.dolly_chats;
create policy "Users can delete own chats" on public.dolly_chats
  for delete to authenticated using ((select auth.uid()) = user_id);
