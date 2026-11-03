-- Align the existing Biblioteca feed tables with the Carametade app schema.
-- This migration preserves existing feed data while normalizing legacy schema values.

alter table public.feed_posts alter column post_type drop default;
alter table public.feed_posts alter column post_type type text using post_type::text;
update public.feed_posts set post_type = 'normal' where post_type = 'partilha';
update public.feed_posts set post_type = 'relacao' where post_type = 'relacionamento';
alter table public.feed_posts alter column post_type set default 'normal';
alter table public.feed_posts drop constraint if exists feed_posts_post_type_check;
alter table public.feed_posts add constraint feed_posts_post_type_check check (post_type in ('normal','disponivel','conversar','relacao','amizade'));

alter table public.feed_posts rename column content to body;
alter table public.feed_comments rename column content to body;
alter table public.feed_comments add column if not exists updated_at timestamptz not null default now();

alter table public.feed_likes add column if not exists id uuid default gen_random_uuid();
update public.feed_likes set id = gen_random_uuid() where id is null;
alter table public.feed_likes alter column id set not null;

notify pgrst, 'reload schema';
