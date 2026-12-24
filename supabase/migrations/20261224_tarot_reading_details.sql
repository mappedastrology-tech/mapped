-- Saved tarot readings: names, tags, notes, mood, the question and which pull
-- it was (Dec 2026 Readings and calendar). One added column with a default;
-- nothing existing is changed or removed, and readings without details read
-- as an empty object. The app works without this column (the extras then stay
-- on the device), so it can be applied at any time.
alter table public.tarot_readings
  add column if not exists details jsonb not null default '{}'::jsonb;
