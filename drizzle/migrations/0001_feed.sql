create table if not exists public.feed_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  post_type text not null default 'normal' check (post_type in ('normal','disponivel','conversar','relacao','amizade')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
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
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_feed_posts_created on public.feed_posts (created_at desc);
create index if not exists idx_feed_posts_author on public.feed_posts (author_id, created_at desc);
create index if not exists idx_feed_likes_post on public.feed_likes (post_id);
create index if not exists idx_feed_likes_user on public.feed_likes (user_id, post_id);
create index if not exists idx_feed_comments_post on public.feed_comments (post_id, created_at asc);
create index if not exists idx_feed_comments_author on public.feed_comments (author_id);

alter table public.feed_posts enable row level security;
alter table public.feed_likes enable row level security;
alter table public.feed_comments enable row level security;

create policy "Authenticated users can read feed posts"
on public.feed_posts for select
to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = feed_posts.author_id
      and p.account_status = 'active'
      and p.is_test_data = false
  )
);

create policy "Users can create their own feed posts"
on public.feed_posts for insert
to authenticated
with check ((select auth.uid()) = author_id);

create policy "Users can update their own feed posts"
on public.feed_posts for update
to authenticated
using ((select auth.uid()) = author_id)
with check ((select auth.uid()) = author_id);

create policy "Users can delete their own feed posts"
on public.feed_posts for delete
to authenticated
using ((select auth.uid()) = author_id);

create policy "Authenticated users can read feed likes"
on public.feed_likes for select
to authenticated
using (true);

create policy "Users can like feed posts"
on public.feed_likes for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can remove their own feed likes"
on public.feed_likes for delete
to authenticated
using ((select auth.uid()) = user_id);

create policy "Authenticated users can read feed comments"
on public.feed_comments for select
to authenticated
using (true);

create policy "Users can create their own feed comments"
on public.feed_comments for insert
to authenticated
with check ((select auth.uid()) = author_id);

create policy "Users can update their own feed comments"
on public.feed_comments for update
to authenticated
using ((select auth.uid()) = author_id)
with check ((select auth.uid()) = author_id);

create policy "Users can delete their own feed comments"
on public.feed_comments for delete
to authenticated
using ((select auth.uid()) = author_id);

create or replace function public.touch_feed_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_touch_feed_posts on public.feed_posts;
create trigger trg_touch_feed_posts before update on public.feed_posts
for each row execute function public.touch_feed_updated_at();

drop trigger if exists trg_touch_feed_comments on public.feed_comments;
create trigger trg_touch_feed_comments before update on public.feed_comments
for each row execute function public.touch_feed_updated_at();

create or replace function public.notify_feed_like()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare post_author uuid;
begin
  select author_id into post_author from public.feed_posts where id = new.post_id;
  if post_author is not null and post_author <> new.user_id then
    insert into public.notifications (user_id, type, title, body, link, data)
    values (
      post_author,
      'curtida',
      'Alguém gostou da tua publicação ❤️',
      'Uma pessoa gostou de algo que partilhaste no feed.',
      '/feed',
      jsonb_build_object('post_id', new.post_id, 'user_id', new.user_id)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_feed_like on public.feed_likes;
create trigger trg_notify_feed_like after insert on public.feed_likes
for each row execute function public.notify_feed_like();

create or replace function public.notify_feed_comment()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare post_author uuid;
begin
  select author_id into post_author from public.feed_posts where id = new.post_id;
  if post_author is not null and post_author <> new.author_id then
    insert into public.notifications (user_id, type, title, body, link, data)
    values (
      post_author,
      'mensagem',
      'Nova interação na tua publicação 💬',
      'Alguém comentou numa publicação tua.',
      '/feed',
      jsonb_build_object('post_id', new.post_id, 'comment_id', new.id, 'user_id', new.author_id)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_feed_comment on public.feed_comments;
create trigger trg_notify_feed_comment after insert on public.feed_comments
for each row execute function public.notify_feed_comment();
