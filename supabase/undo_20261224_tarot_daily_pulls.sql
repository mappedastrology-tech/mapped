-- Undoes supabase/migrations/20261224_tarot_daily_pulls.sql.
-- Removes the Free daily-card record and its lookups. The app then goes back
-- to counting the daily card in the browser, as it did before.
drop function if exists public.claim_tarot_daily_pull(text, text, boolean);
drop function if exists public.get_tarot_daily_pull();
drop function if exists public.tarot_pull_day(uuid);
drop table if exists public.tarot_daily_pulls;
