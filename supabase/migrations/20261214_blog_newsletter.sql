-- Blog and weekly newsletter.
--
-- blog_posts            the week-ahead posts (and any other post later). Drafts
--                       are written by the Saturday job; only an admin's
--                       Publish makes one public.
-- newsletter_subscribers people who asked for the weekly email, with their
--                       Sun, Moon and Rising. Double opt-in: a row is
--                       'pending' until they click the link in the first email.
-- newsletter_sends      one row per person per week, so a re-run of the
--                       Sunday job can never email anyone twice.
--
-- Access: the public can read PUBLISHED posts and nothing else. Every write,
-- and every read of the subscriber list, goes through the API routes with the
-- service role key. There are deliberately no insert/update policies.

create extension if not exists pgcrypto;

create table if not exists public.blog_posts (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  kind            text not null default 'week-ahead' check (kind in ('week-ahead', 'explainer', 'article')),
  week_start      date,                          -- the Monday (Central) a week-ahead post covers
  title           text not null,
  dek             text not null default '',
  intro           text not null default '',
  sections        jsonb not null default '[]'::jsonb,   -- [{at, heading, plainName, body}]
  signs           jsonb not null default '{}'::jsonb,   -- {Aries: "...", ...}
  dates_to_know   jsonb not null default '[]'::jsonb,   -- ["Wednesday night brings ..."]
  events          jsonb not null default '[]'::jsonb,   -- the computed sky the post was written from
  hero_image      text,                          -- a path under /public, e.g. /moons/full-moon.webp
  -- Explainers (the public glossary) only:
  term            text,                          -- "Rising sign"
  category        text,                          -- lib/blog/explainers CATEGORY_NAMES
  answer          text not null default '',      -- the short direct answer search and AI tools quote
  explainer_sections jsonb not null default '[]'::jsonb,  -- [{heading, body}]
  faq             jsonb not null default '[]'::jsonb,     -- [{q, a}]
  related         jsonb not null default '[]'::jsonb,     -- ["Sun sign", ...]
  status          text not null default 'draft' check (status in ('draft', 'published')),
  published_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create unique index if not exists blog_posts_week_ahead_once
  on public.blog_posts (week_start) where kind = 'week-ahead';
create index if not exists blog_posts_published
  on public.blog_posts (published_at desc) where status = 'published';

alter table public.blog_posts enable row level security;

drop policy if exists "Published posts are public" on public.blog_posts;
create policy "Published posts are public"
  on public.blog_posts for select
  to anon, authenticated
  using (status = 'published');

create table if not exists public.newsletter_subscribers (
  id               uuid primary key default gen_random_uuid(),
  email            text not null unique check (email = lower(email) and position('@' in email) > 1),
  sun              text check (sun in ('Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces')),
  moon             text check (moon in ('Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces')),
  rising           text check (rising in ('Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces')),
  first_name       text check (char_length(first_name) <= 60),
  status           text not null default 'pending' check (status in ('pending', 'active', 'unsubscribed')),
  -- One secret per person for the confirm, unsubscribe and change-my-signs links.
  token            text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  source           text check (char_length(source) <= 60),   -- which form: blog, homepage, a post
  -- Where they first came from on that visit (UTM tags, or the ad's click id):
  utm_source       text check (char_length(utm_source) <= 80),
  utm_medium       text check (char_length(utm_medium) <= 80),
  utm_campaign     text check (char_length(utm_campaign) <= 80),
  utm_content      text check (char_length(utm_content) <= 80),
  referrer         text check (char_length(referrer) <= 120),
  landing_page     text check (char_length(landing_page) <= 120),
  created_at       timestamptz not null default now(),
  confirmed_at     timestamptz,
  unsubscribed_at  timestamptz,
  confirm_sent_at  timestamptz
);

create index if not exists newsletter_active on public.newsletter_subscribers (status) where status = 'active';

alter table public.newsletter_subscribers enable row level security;
-- No policies: only the service role reads or writes this table.

create table if not exists public.newsletter_sends (
  id             uuid primary key default gen_random_uuid(),
  subscriber_id  uuid not null references public.newsletter_subscribers (id) on delete cascade,
  week_start     date not null,
  post_id        uuid references public.blog_posts (id) on delete set null,
  sent_at        timestamptz not null default now(),
  provider_id    text,
  status         text not null default 'sent' check (status in ('sent', 'failed')),
  error          text,
  unique (subscriber_id, week_start)
);

alter table public.newsletter_sends enable row level security;
-- No policies: service role only.
