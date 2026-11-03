create type public.account_status as enum ('active','suspended','banned');
create type public.gender as enum ('feminino','masculino','outro');
create type public.relationship_type as enum ('relacao_seriosa','amizade','conviver','algo_informal','nao_sei');
create type public.like_type as enum ('like','pass');
create type public.proximity_status as enum ('pendente','curtida','ignorada','respondida');
create type public.report_reason as enum ('perfil_falso','fraude','assedio','spam','conteudo_inadequado','tentativa_golpe','comportamento_abusivo','outro');
create type public.report_status as enum ('pendente','em_analise','resolvida','dispensada');
create type public.plan_code as enum ('gratuito','pro','pro_plus');
create type public.subscription_status as enum ('active','expired','pending_payment','manual');
create type public.boost_status as enum ('active','expired');
create type public.verification_type as enum ('identidade','fotografia');
create type public.verification_status as enum ('pendente','aprovada','rejeitada');
create type public.notification_type as enum ('curtida','match','mensagem','mensagem_aproximacao','super_like','verificacao','assinatura','boost','seguranca','administrativo');
create type public.user_role as enum ('admin','moderador');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  birth_date date not null,
  gender public.gender not null,
  province text not null,
  municipality text not null,
  bio text,
  interests text[] not null default '{}',
  looking_for public.relationship_type,
  avatar_url text,
  account_status public.account_status not null default 'active',
  is_private boolean not null default false,
  hide_distance boolean not null default false,
  is_test_data boolean not null default false,
  is_verified boolean not null default false,
  phone text,
  phone_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_active_at timestamptz not null default now()
);

create table public.preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  min_age int not null default 18,
  max_age int not null default 60,
  genders public.gender[] not null default '{feminino,masculino,outro}',
  provinces text[] not null default '{}',
  max_distance_km int,
  looking_for public.relationship_type[] not null default '{}'
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  url text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table public.interests (
  id int generated always as identity primary key,
  label text not null unique,
  category text,
  is_active boolean not null default true
);

create table public.municipalities (
  id int generated always as identity primary key,
  province text not null,
  name text not null,
  lat double precision,
  lng double precision,
  is_capital boolean not null default false,
  unique (province, name)
);

create table public.likes (
  id uuid primary key default gen_random_uuid(),
  liker_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  type public.like_type not null,
  created_at timestamptz not null default now(),
  unique (liker_id, target_id),
  check (liker_id <> target_id)
);

create table public.super_likes (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (sender_id, target_id),
  check (sender_id <> target_id)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a, user_b),
  check (user_a < user_b)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  match_id uuid references public.matches(id) on delete cascade,
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) <= 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.proximity_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 5 and 280),
  status public.proximity_status not null default 'pendente',
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  reason public.report_reason not null,
  details text check (details is null or char_length(details) <= 1000),
  status public.report_status not null default 'pendente',
  created_at timestamptz not null default now(),
  reviewed_by uuid,
  reviewed_at timestamptz,
  resolution_note text
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  body text,
  link text,
  data jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.subscription_plans (
  code public.plan_code primary key,
  name text not null,
  price_kz int not null,
  description text,
  features jsonb not null default '{}',
  is_active boolean not null default true
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_code public.plan_code not null,
  status public.subscription_status not null default 'active',
  started_at timestamptz not null default now(),
  expires_at timestamptz,
  payment_provider text,
  payment_ref text,
  granted_by uuid,
  created_at timestamptz not null default now()
);

create table public.boosts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  price_kz int not null default 500,
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  status public.boost_status not null default 'active',
  payment_provider text,
  payment_ref text
);

create table public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.verification_type not null,
  status public.verification_status not null default 'pendente',
  notes text,
  document_url text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  reviewer_note text
);

create table public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.user_role not null default 'admin',
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

-- indexes
create index idx_likes_target on public.likes (target_id, type);
create index idx_likes_liker on public.likes (liker_id);
create index idx_super_likes_target on public.super_likes (target_id);
create index idx_matches_a on public.matches (user_a);
create index idx_matches_b on public.matches (user_b);
create index idx_conversations_a on public.conversations (user_a);
create index idx_conversations_b on public.conversations (user_b);
create index idx_messages_conversation on public.messages (conversation_id, created_at);
create index idx_notifications_user on public.notifications (user_id, created_at desc);
create index idx_blocks_blocker on public.blocks (blocker_id);
create index idx_blocks_blocked on public.blocks (blocked_id);
create index idx_proximity_target on public.proximity_messages (target_id, status);
create index idx_proximity_sender on public.proximity_messages (sender_id);
create index idx_profiles_province on public.profiles (province, municipality);
create index idx_subscriptions_user on public.subscriptions (user_id, created_at desc);

-- helper functions (security definer)
create or replace function public.has_role(_user_id uuid, _role public.user_role)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = _user_id and role = _role);
$$;

create or replace function public.is_admin(_user_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select _user_id is not null and exists (
    select 1 from public.admin_users where user_id = _user_id and role in ('admin','moderador')
  );
$$;

create or replace function public.current_plan(_user_id uuid)
returns public.plan_code
language sql stable security definer set search_path = public
as $$
  select coalesce(
    (select s.plan_code from public.subscriptions s
     where s.user_id = _user_id and s.status in ('active','manual')
       and (s.expires_at is null or s.expires_at > now())
     order by s.created_at desc limit 1),
    'gratuito'::public.plan_code);
$$;

-- new user -> skeleton profile + preferences (signup metadata)
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, birth_date, gender, province, municipality)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', 'Sem nome'),
    (new.raw_user_meta_data->>'birth_date')::date,
    (new.raw_user_meta_data->>'gender')::public.gender,
    coalesce(new.raw_user_meta_data->>'province', 'Luanda'),
    coalesce(new.raw_user_meta_data->>'municipality', 'Luanda')
  );
  insert into public.preferences (user_id) values (new.id);
  return new;
exception when others then
  -- do not block account creation; profile is completed during onboarding
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- adult validation (18+)
create or replace function public.validate_adult()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.birth_date > (current_date - interval '18 years') then
    raise exception 'A Carametade e apenas para maiores de 18 anos';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_validate_adult on public.profiles;
create trigger trg_validate_adult
before insert or update of birth_date on public.profiles
for each row execute function public.validate_adult();

-- protect admin-only profile fields from normal users
create or replace function public.protect_profile_admin_fields()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin(auth.uid()) then
    return new;
  end if;
  new.is_verified := old.is_verified;
  new.account_status := old.account_status;
  new.is_test_data := old.is_test_data;
  new.phone_verified := old.phone_verified;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile on public.profiles;
create trigger trg_protect_profile
before update on public.profiles
for each row execute function public.protect_profile_admin_fields();

-- touch updated_at
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end;
$$;

drop trigger if exists trg_touch_profiles on public.profiles;
create trigger trg_touch_profiles before update on public.profiles for each row execute function public.touch_updated_at();

-- like -> reciprocal check -> match + notifications
create or replace function public.on_like_created()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare m_id uuid;
begin
  if new.type = 'like' and exists (
    select 1 from public.likes l where l.liker_id = new.target_id and l.target_id = new.liker_id and l.type = 'like'
  ) and not exists (
    select 1 from public.matches mm
    where (mm.user_a, mm.user_b) = (least(new.liker_id,new.target_id), greatest(new.liker_id,new.target_id))
  ) then
    insert into public.matches (user_a, user_b)
    values (least(new.liker_id,new.target_id), greatest(new.liker_id,new.target_id))
    returning id into m_id;
    insert into public.conversations (match_id, user_a, user_b) values (m_id, least(new.liker_id,new.target_id), greatest(new.liker_id,new.target_id));
    insert into public.notifications (user_id, type, title, body, link) values
      (new.liker_id, 'match', 'Deu Match! 👀', 'Vocês gostaram um do outro. Comecem a conversar.', '/matches'),
      (new.target_id, 'match', 'Deu Match! 👀', 'Vocês gostaram um do outro. Comecem a conversar.', '/matches');
  elsif new.type = 'like' then
    insert into public.notifications (user_id, type, title, body, link)
    values (new.target_id, 'curtida', 'Alguém gostou de ti 😊', 'Uma pessoa curtiu o teu perfil.', '/curtidas');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_on_like on public.likes;
create trigger trg_on_like after insert on public.likes for each row execute function public.on_like_created();

-- super like -> notification + reciprocal -> match
create or replace function public.on_super_like_created()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare m_id uuid;
begin
  insert into public.notifications (user_id, type, title, body, link)
  values (new.target_id, 'super_like', 'Recebeste um Super Like! ⭐', 'Alguém demonstrou um interesse especial pelo teu perfil.', '/curtidas');
  if exists (
    select 1 from public.likes l where l.liker_id = new.target_id and l.target_id = new.sender_id and l.type = 'like'
    union all
    select 1 from public.super_likes sl where sl.sender_id = new.target_id and sl.target_id = new.sender_id
  ) and not exists (
    select 1 from public.matches mm
    where (mm.user_a, mm.user_b) = (least(new.sender_id,new.target_id), greatest(new.sender_id,new.target_id))
  ) then
    insert into public.matches (user_a, user_b)
    values (least(new.sender_id,new.target_id), greatest(new.sender_id,new.target_id))
    returning id into m_id;
    insert into public.conversations (match_id, user_a, user_b) values (m_id, least(new.sender_id,new.target_id), greatest(new.sender_id,new.target_id));
    insert into public.notifications (user_id, type, title, body, link) values
      (new.sender_id, 'match', 'Deu Match! 👀', 'O teu Super Like foi correspondido. Comecem a conversar.', '/matches'),
      (new.target_id, 'match', 'Deu Match! 👀', 'Vocês gostaram um do outro. Comecem a conversar.', '/matches');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_on_super_like on public.super_likes;
create trigger trg_on_super_like after insert on public.super_likes for each row execute function public.on_super_like_created();

-- proximity message: plan quota + notification
create or replace function public.on_proximity_created()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare plan public.plan_code; quota int; sent_today int;
begin
  plan := public.current_plan(new.sender_id);
  if plan = 'gratuito' then
    raise exception 'A Mensagem de Aproximacao esta disponivel apenas nos planos Pro e Pro+';
  end if;
  quota := case plan when 'pro' then 3 when 'pro_plus' then 10 else 0 end;
  select count(*) into sent_today from public.proximity_messages
  where sender_id = new.sender_id and created_at::date = current_date;
  if sent_today >= quota then
    raise exception 'Limite diario de mensagens de aproximacao atingido (% por dia)', quota;
  end if;
  insert into public.notifications (user_id, type, title, body, link)
  values (new.target_id, 'mensagem_aproximacao', 'Mensagem de Aproximação 💬', 'Alguém enviou-te uma mensagem antes do Match.', '/curtidas?tab=aproximacao');
  return new;
end;
$$;

drop trigger if exists trg_on_proximity on public.proximity_messages;
create trigger trg_on_proximity before insert on public.proximity_messages for each row execute function public.on_proximity_created();

-- message: block check + notification + last_message_at
create or replace function public.on_message_created()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare other uuid;
begin
  select case when user_a = new.sender_id then user_b else user_a end into other
  from public.conversations where id = new.conversation_id;
  if other is null then
    raise exception 'Conversa inexistente';
  end if;
  if exists (select 1 from public.blocks where blocker_id = other and blocked_id = new.sender_id) then
    raise exception 'Esta pessoa bloqueou-te';
  end if;
  update public.conversations set last_message_at = now() where id = new.conversation_id;
  insert into public.notifications (user_id, type, title, body, link)
  values (other, 'mensagem', 'Nova mensagem 💬', 'Tens uma nova mensagem na tua conversa.', '/mensagens');
  return new;
end;
$$;

drop trigger if exists trg_on_message on public.messages;
create trigger trg_on_message before insert on public.messages for each row execute function public.on_message_created();

-- realtime
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.notifications;

-- GRANTS (before RLS policies)
grant select, insert, update, delete on public.profiles to authenticated;
grant select on public.profiles to service_role;
grant select, insert, update, delete on public.preferences to authenticated;
grant select, insert, update, delete on public.photos to authenticated;
grant select on public.interests to authenticated;
grant select on public.municipalities to anon, authenticated;
grant select, insert, delete on public.likes to authenticated;
grant select, insert, delete on public.super_likes to authenticated;
grant select, insert on public.matches to authenticated;
grant select, insert on public.conversations to authenticated;
grant select, insert, update on public.messages to authenticated;
grant select, insert on public.proximity_messages to authenticated;
grant select, insert, delete on public.blocks to authenticated;
grant select, insert on public.reports to authenticated;
grant select, update on public.notifications to authenticated;
grant select on public.subscription_plans to anon, authenticated;
grant select, insert on public.subscriptions to authenticated;
grant select, insert on public.boosts to authenticated;
grant select, insert on public.verification_requests to authenticated;
grant select on public.admin_users to authenticated;
grant all on public.profiles, public.preferences, public.photos, public.interests, public.municipalities, public.likes, public.super_likes, public.matches, public.conversations, public.messages, public.proximity_messages, public.blocks, public.reports, public.notifications, public.subscription_plans, public.subscriptions, public.boosts, public.verification_requests, public.admin_users to service_role;

-- RLS
alter table public.profiles enable row level security;
alter table public.preferences enable row level security;
alter table public.photos enable row level security;
alter table public.interests enable row level security;
alter table public.municipalities enable row level security;
alter table public.likes enable row level security;
alter table public.super_likes enable row level security;
alter table public.matches enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.proximity_messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.boosts enable row level security;
alter table public.verification_requests enable row level security;
alter table public.admin_users enable row level security;

-- policies: profiles
create policy "profiles read visible"
on public.profiles for select to authenticated
using (
  id = auth.uid()
  or public.is_admin(auth.uid())
  or (
    account_status = 'active'
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = profiles.id)
         or (b.blocker_id = profiles.id and b.blocked_id = auth.uid())
    )
  )
);
create policy "profiles insert own"
on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles update own"
on public.profiles for update to authenticated
using (id = auth.uid() or public.is_admin(auth.uid()))
with check (id = auth.uid() or public.is_admin(auth.uid()));

-- preferences
create policy "prefs own select" on public.preferences for select to authenticated using (user_id = auth.uid());
create policy "prefs own insert" on public.preferences for insert to authenticated with check (user_id = auth.uid());
create policy "prefs own update" on public.preferences for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- photos
create policy "photos read" on public.photos for select to authenticated using (true);
create policy "photos write own" on public.photos for insert to authenticated with check (
  profile_id = auth.uid()
  and (select count(*) from public.photos where profile_id = auth.uid()) < 8
);
create policy "photos delete own" on public.photos for delete to authenticated using (profile_id = auth.uid());
create policy "photos update own" on public.photos for update to authenticated using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- interests / municipalities
create policy "interests read" on public.interests for select to authenticated using (is_active);
create policy "municipalities read" on public.municipalities for select to anon, authenticated using (true);

-- likes
create policy "likes insert own" on public.likes for insert to authenticated with check (
  liker_id = auth.uid()
  and exists (select 1 from public.profiles p where p.id = target_id and p.account_status = 'active')
  and not exists (select 1 from public.blocks b where b.blocker_id = target_id and b.blocked_id = auth.uid())
);
create policy "likes read own-direction" on public.likes for select to authenticated
using (liker_id = auth.uid() or target_id = auth.uid() or public.is_admin(auth.uid()));
create policy "likes delete own" on public.likes for delete to authenticated using (liker_id = auth.uid());

-- super likes
create policy "super_likes insert own" on public.super_likes for insert to authenticated with check (
  sender_id = auth.uid()
  and exists (select 1 from public.profiles p where p.id = target_id and p.account_status = 'active')
  and not exists (select 1 from public.blocks b where b.blocker_id = target_id and b.blocked_id = auth.uid())
);
create policy "super_likes read own-direction" on public.super_likes for select to authenticated
using (sender_id = auth.uid() or target_id = auth.uid() or public.is_admin(auth.uid()));

-- matches
create policy "matches read participant" on public.matches for select to authenticated
using (user_a = auth.uid() or user_b = auth.uid() or public.is_admin(auth.uid()));

-- conversations
create policy "conversations read participant" on public.conversations for select to authenticated
using (user_a = auth.uid() or user_b = auth.uid() or public.is_admin(auth.uid()));
create policy "conversations insert own match" on public.conversations for insert to authenticated with check (
  user_a = auth.uid()
  and exists (select 1 from public.matches m where m.id = match_id and m.user_a in (user_a, user_b) and m.user_b in (user_a, user_b))
);

-- messages
create policy "messages read participant" on public.messages for select to authenticated
using (
  exists (select 1 from public.conversations c where c.id = conversation_id and (c.user_a = auth.uid() or c.user_b = auth.uid()))
  or public.is_admin(auth.uid())
);
create policy "messages insert participant" on public.messages for insert to authenticated with check (
  sender_id = auth.uid()
  and exists (select 1 from public.conversations c where c.id = conversation_id and (c.user_a = auth.uid() or c.user_b = auth.uid()))
  and not exists (
    select 1 from public.conversations c join public.blocks b on b.blocker_id = case when c.user_a = auth.uid() then c.user_b else c.user_a end
    where c.id = conversation_id and b.blocked_id = auth.uid()
  )
);
create policy "messages mark read" on public.messages for update to authenticated
using (
  sender_id <> auth.uid()
  and exists (select 1 from public.conversations c where c.id = conversation_id and (c.user_a = auth.uid() or c.user_b = auth.uid()))
)
with check (
  sender_id <> auth.uid()
  and exists (select 1 from public.conversations c where c.id = conversation_id and (c.user_a = auth.uid() or c.user_b = auth.uid()))
);

-- proximity messages
create policy "proximity read participants" on public.proximity_messages for select to authenticated
using (sender_id = auth.uid() or target_id = auth.uid() or public.is_admin(auth.uid()));
create policy "proximity insert own" on public.proximity_messages for insert to authenticated with check (
  sender_id = auth.uid()
  and exists (select 1 from public.profiles p where p.id = target_id and p.account_status = 'active')
);
create policy "proximity respond" on public.proximity_messages for update to authenticated
using (target_id = auth.uid() or sender_id = auth.uid()) with check (target_id = auth.uid() or sender_id = auth.uid());

-- blocks
create policy "blocks read own" on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy "blocks insert own" on public.blocks for insert to authenticated with check (blocker_id = auth.uid() and blocker_id <> blocked_id);
create policy "blocks delete own" on public.blocks for delete to authenticated using (blocker_id = auth.uid());

-- reports
create policy "reports insert own" on public.reports for insert to authenticated with check (reporter_id = auth.uid() and reporter_id <> target_id);
create policy "reports read own or admin" on public.reports for select to authenticated using (reporter_id = auth.uid() or target_id = auth.uid() or public.is_admin(auth.uid()));

-- notifications
create policy "notifications own read" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "notifications own update" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- plans (public pricing)
create policy "plans read active" on public.subscription_plans for select to anon, authenticated using (is_active or public.is_admin(auth.uid()));

-- subscriptions
create policy "subscriptions read own or admin" on public.subscriptions for select to authenticated using (user_id = auth.uid() or public.is_admin(auth.uid()));
create policy "subscriptions insert admin-managed" on public.subscriptions for insert to authenticated with check (
  user_id = auth.uid() and public.current_plan(user_id) = 'gratuito' and status = 'pending_payment'
); -- pending_payment created by user; activation happens only with real payment or admin grant (service_role)

-- boosts
create policy "boosts read own or admin" on public.boosts for select to authenticated using (user_id = auth.uid() or public.is_admin(auth.uid()));
create policy "boosts insert own pending" on public.boosts for insert to authenticated with check (
  user_id = auth.uid() and price_kz = 500 and status = 'active' and starts_at >= now() - interval '1 minute' and expires_at <= now() + interval '24 hours'
);

-- verification requests
create policy "verification own insert" on public.verification_requests for insert to authenticated with check (user_id = auth.uid());
create policy "verification read own or admin" on public.verification_requests for select to authenticated using (user_id = auth.uid() or public.is_admin(auth.uid()));

-- admin_users
create policy "admins read" on public.admin_users for select to authenticated
using (user_id = auth.uid() or public.is_admin(auth.uid()));
