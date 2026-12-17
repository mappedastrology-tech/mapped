-- Two more kinds of public post, both drafts until an admin presses Publish:
--
--   holiday  one post per witch's holiday (the eight sabbats of the Wheel of
--            the Year) per year, with rituals to try. occurs_on is the day it
--            falls on; rituals holds the step-by-step rituals.
--   lesson   chart-teaching posts ("What in a birth chart shows marriage?"),
--            shaped like a glossary page: a direct answer, sections, FAQ.
--
-- Both reuse the explainer columns (term, answer, explainer_sections, faq,
-- related). Read access is unchanged: the public sees published rows only.

alter table public.blog_posts drop constraint if exists blog_posts_kind_check;
alter table public.blog_posts add constraint blog_posts_kind_check
  check (kind in ('week-ahead', 'explainer', 'article', 'holiday', 'lesson'));

alter table public.blog_posts add column if not exists occurs_on date;
alter table public.blog_posts add column if not exists rituals jsonb not null default '[]'::jsonb;
  -- [{name, time, needs: [], steps: [], note}]

create index if not exists blog_posts_kind_published
  on public.blog_posts (kind, published_at desc) where status = 'published';
