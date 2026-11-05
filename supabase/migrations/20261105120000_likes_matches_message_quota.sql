-- Carametade: profile likes -> match -> conversation, and daily message quota.
-- Additive only: no existing conversations/messages are changed or deleted.

-- Plan detection reads the real subscriptions table. Anyone without an
-- active/manual, non-expired 'pro' or 'pro_plus' subscription is FREE.
create or replace function public.carametade_is_pro(_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = _uid
      and s.plan_code in ('pro','pro_plus')
      and s.status in ('active','manual')
      and (s.expires_at is null or s.expires_at > now())
  );
$$;

-- Start of "today" in Africa/Luanda, as timestamptz.
create or replace function public.carametade_luanda_day_start()
returns timestamptz language sql stable as $$
  select (date_trunc('day', now() at time zone 'Africa/Luanda')) at time zone 'Africa/Luanda';
$$;

create or replace function public.carametade_is_blocked(_a uuid, _b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks
    where (blocker_id = _a and blocked_id = _b) or (blocker_id = _b and blocked_id = _a));
$$;

-- Ensures a match + one conversation exist for a reciprocal pair. Returns conversation id.
create or replace function public.carametade_ensure_match(_x uuid, _y uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare a uuid := least(_x,_y); b uuid := greatest(_x,_y); m_id uuid; c_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('cm_pair:' || a::text || b::text));
  select id into m_id from public.matches where user_a = a and user_b = b limit 1;
  if m_id is null then
    insert into public.matches (user_a, user_b) values (a, b) returning id into m_id;
  end if;
  select id into c_id from public.conversations
    where (user_a = a and user_b = b) or (user_a = b and user_b = a)
    order by created_at limit 1;
  if c_id is null then
    insert into public.conversations (match_id, user_a, user_b) values (m_id, a, b) returning id into c_id;
  end if;
  return c_id;
end; $$;

-- Relationship state between the caller and another profile.
create or replace function public.profile_relation(_target uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); a uuid; b uuid; m_id uuid; c_id uuid;
begin
  if me is null then raise exception 'Sessão necessária'; end if;
  a := least(me,_target); b := greatest(me,_target);
  select id into m_id from public.matches where user_a = a and user_b = b limit 1;
  select id into c_id from public.conversations
    where (user_a = a and user_b = b) or (user_a = b and user_b = a) order by created_at limit 1;
  return jsonb_build_object(
    'liked', exists (select 1 from public.likes where liker_id = me and target_id = _target and type = 'like'),
    'matched', m_id is not null,
    'conversation_id', case when m_id is not null then c_id end,
    'blocked', public.carametade_is_blocked(me, _target));
end; $$;

-- Profile like (separate from feed_likes). Idempotent; detects reciprocity.
create or replace function public.like_profile(_target uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); c_id uuid; reciprocal boolean;
begin
  if me is null then raise exception 'Sessão necessária'; end if;
  if _target = me then raise exception 'Não podes gostar de ti próprio'; end if;
  if public.carametade_is_blocked(me, _target) then raise exception 'Não é possível interagir com este perfil'; end if;
  perform pg_advisory_xact_lock(hashtext('cm_like:' || me::text || _target::text));
  if not exists (select 1 from public.likes where liker_id = me and target_id = _target and type = 'like') then
    insert into public.likes (liker_id, target_id, type) values (me, _target, 'like');
  end if;
  reciprocal := exists (select 1 from public.likes where liker_id = _target and target_id = me and type = 'like');
  if reciprocal then
    c_id := public.carametade_ensure_match(me, _target);
  end if;
  return jsonb_build_object('liked', true, 'matched', reciprocal, 'conversation_id', c_id);
end; $$;

-- Caller's quota for today.
create or replace function public.message_quota()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); pro boolean; used int;
begin
  if me is null then raise exception 'Sessão necessária'; end if;
  pro := public.carametade_is_pro(me);
  select count(*) into used from public.messages
    where sender_id = me and created_at >= public.carametade_luanda_day_start();
  return jsonb_build_object('pro', pro, 'used', used, 'limit', case when pro then null else 10 end);
end; $$;

-- Enforced on EVERY insert into messages (direct or via RPC), so the client
-- cannot bypass it. The per-sender advisory lock serialises concurrent sends,
-- so the count + insert is atomic and FREE users can never exceed 10/day.
create or replace function public.enforce_message_rules()
returns trigger language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); conv record; other uuid; used int;
begin
  if me is null then
    return new; -- service/admin context
  end if;
  if new.sender_id is distinct from me then raise exception 'Remetente inválido'; end if;
  select * into conv from public.conversations where id = new.conversation_id;
  if conv.id is null or me not in (conv.user_a, conv.user_b) then raise exception 'Conversa inexistente'; end if;
  other := case when conv.user_a = me then conv.user_b else conv.user_a end;
  if not exists (select 1 from public.matches where user_a = least(me,other) and user_b = greatest(me,other)) then
    raise exception 'Só podes enviar mensagens depois do Match';
  end if;
  if public.carametade_is_blocked(me, other) then raise exception 'Não é possível enviar mensagens a esta pessoa'; end if;
  if not public.carametade_is_pro(me) then
    perform pg_advisory_xact_lock(hashtext('cm_quota:' || me::text));
    select count(*) into used from public.messages
      where sender_id = me and created_at >= public.carametade_luanda_day_start();
    if used >= 10 then
      raise exception 'LIMITE_DIARIO: Atingiste o limite de 10 mensagens de hoje' using errcode = 'P0001';
    end if;
  end if;
  return new;
end; $$;

drop trigger if exists trg_enforce_message_rules on public.messages;
create trigger trg_enforce_message_rules before insert on public.messages
  for each row execute function public.enforce_message_rules();

-- Convenience RPC used by the app.
create or replace function public.send_message(_conversation_id uuid, _body text)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare row public.messages;
begin
  if coalesce(trim(_body),'') = '' then raise exception 'Mensagem vazia'; end if;
  insert into public.messages (conversation_id, sender_id, body)
    values (_conversation_id, auth.uid(), left(trim(_body), 2000)) returning * into row;
  return to_jsonb(row);
end; $$;

revoke all on function public.like_profile(uuid), public.profile_relation(uuid), public.message_quota(), public.send_message(uuid, text) from public, anon;
grant execute on function public.like_profile(uuid), public.profile_relation(uuid), public.message_quota(), public.send_message(uuid, text) to authenticated;
revoke all on function public.carametade_ensure_match(uuid, uuid) from public, anon, authenticated;
