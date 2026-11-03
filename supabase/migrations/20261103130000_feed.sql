-- Feed social do Carametade
create table if not exists public.feed_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  post_type text not null default 'normal' check (post_type in ('normal', 'disponivel', 'conversar', 'relacao', 'amizade')),
  created_at timestamptz not null default now()
);

create table if not exists public.feed_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.feed_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create table if not exists public.feed_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.feed_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists feed_posts_created_at_idx on public.feed_posts (created_at desc);
create index if not exists feed_posts_author_id_idx on public.feed_posts (author_id);
create index if not exists feed_likes_post_id_idx on public.feed_likes (post_id);
create index if not exists feed_comments_post_id_created_at_idx on public.feed_comments (post_id, created_at asc);

alter table public.feed_posts enable row level security;
alter table public.feed_likes enable row level security;
alter table public.feed_comments enable row level security;

-- Feed visible apenas para utilizadores autenticados.
drop policy if exists "Authenticated users can read feed posts" on public.feed_posts;
create policy "Authenticated users can read feed posts"
on public.feed_posts for select
to authenticated
using (true);

drop policy if exists "Users can publish their own feed posts" on public.feed_posts;
create policy "Users can publish their own feed posts"
on public.feed_posts for insert
to authenticated
with check ((select auth.uid()) = author_id);

drop policy if exists "Users can delete their own feed posts" on public.feed_posts;
create policy "Users can delete their own feed posts"
on public.feed_posts for delete
to authenticated
using ((select auth.uid()) = author_id);

-- Gostos
drop policy if exists "Authenticated users can read feed likes" on public.feed_likes;
create policy "Authenticated users can read feed likes"
on public.feed_likes for select
to authenticated
using (true);

drop policy if exists "Users can like as themselves" on public.feed_likes;
create policy "Users can like as themselves"
on public.feed_likes for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can remove their own likes" on public.feed_likes;
create policy "Users can remove their own likes"
on public.feed_likes for delete
to authenticated
using ((select auth.uid()) = user_id);

-- Comentários
drop policy if exists "Authenticated users can read feed comments" on public.feed_comments;
create policy "Authenticated users can read feed comments"
on public.feed_comments for select
to authenticated
using (true);

drop policy if exists "Users can comment as themselves" on public.feed_comments;
create policy "Users can comment as themselves"
on public.feed_comments for insert
to authenticated
with check ((select auth.uid()) = author_id);

drop policy if exists "Users can delete their own comments" on public.feed_comments;
create policy "Users can delete their own comments"
on public.feed_comments for delete
to authenticated
using ((select auth.uid()) = author_id);

grant select on public.feed_posts, public.feed_likes, public.feed_comments to authenticated;
grant insert, delete on public.feed_posts, public.feed_likes, public.feed_comments to authenticated;
