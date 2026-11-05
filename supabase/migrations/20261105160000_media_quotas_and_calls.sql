-- Carametade: lifetime media quotas and Pro real-time call signalling.
-- Free accounts: 2 voice messages and 1 photo for the lifetime of the account.
-- Pro accounts: unlimited voice messages, photos and calls.

alter table public.messages
  add column if not exists message_type text not null default 'text'
    check (message_type in ('text','voice','photo')),
  add column if not exists media_path text,
  add column if not exists duration_seconds integer;

-- Text quota must count text only; media has its own lifetime quota.
create or replace function public.message_quota()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); pro boolean; used int;
begin
  if me is null then raise exception 'Sessão necessária'; end if;
  pro := public.carametade_is_pro(me);
  select count(*) into used from public.messages
    where sender_id = me
      and message_type = 'text'
      and created_at >= public.carametade_luanda_day_start();
  return jsonb_build_object('pro', pro, 'used', used, 'limit', case when pro then null else 10 end);
end; $$;

create or replace function public.enforce_message_rules()
returns trigger language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); conv record; other uuid; used int;
begin
  if me is null then return new; end if;
  if new.sender_id is distinct from me then raise exception 'Remetente inválido'; end if;
  select * into conv from public.conversations where id = new.conversation_id;
  if conv.id is null or me not in (conv.user_a, conv.user_b) then raise exception 'Conversa inexistente'; end if;
  other := case when conv.user_a = me then conv.user_b else conv.user_a end;
  if not exists (select 1 from public.matches where user_a = least(me,other) and user_b = greatest(me,other)) then
    raise exception 'Só podes enviar mensagens depois do Match';
  end if;
  if public.carametade_is_blocked(me, other) then raise exception 'Não é possível enviar mensagens a esta pessoa'; end if;
  if new.message_type = 'text' and not public.carametade_is_pro(me) then
    perform pg_advisory_xact_lock(hashtext('cm_quota:' || me::text));
    select count(*) into used from public.messages
      where sender_id = me and message_type = 'text'
        and created_at >= public.carametade_luanda_day_start();
    if used >= 10 then raise exception 'LIMITE_DIARIO: Atingiste o limite de 10 mensagens de hoje' using errcode = 'P0001'; end if;
  end if;
  if new.message_type <> 'text' and (new.media_path is null or new.media_path = '') then
    raise exception 'Ficheiro multimédia em falta';
  end if;
  return new;
end; $$;

create table if not exists public.user_media_quotas (
  user_id uuid primary key references auth.users(id) on delete cascade,
  voice_used integer not null default 0 check (voice_used >= 0),
  photo_used integer not null default 0 check (photo_used >= 0),
  updated_at timestamptz not null default now()
);
alter table public.user_media_quotas enable row level security;
drop policy if exists "Users can read own media quota" on public.user_media_quotas;
create policy "Users can read own media quota" on public.user_media_quotas
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.user_media_quotas from anon, authenticated;
grant select on public.user_media_quotas to authenticated;

create table if not exists public.media_upload_reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  media_kind text not null check (media_kind in ('voice','photo')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '15 minutes'),
  completed_at timestamptz
);
alter table public.media_upload_reservations enable row level security;
revoke all on public.media_upload_reservations from anon, authenticated;

create or replace function public.reserve_conversation_media(_conversation_id uuid, _kind text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); conv record; other uuid; q public.user_media_quotas; reservation uuid;
begin
  if me is null then raise exception 'Sessão necessária'; end if;
  if _kind not in ('voice','photo') then raise exception 'Tipo de ficheiro inválido'; end if;
  select * into conv from public.conversations where id = _conversation_id;
  if conv.id is null or me not in (conv.user_a,conv.user_b) then raise exception 'Conversa inexistente'; end if;
  other := case when conv.user_a = me then conv.user_b else conv.user_a end;
  if not exists (select 1 from public.matches where user_a = least(me,other) and user_b = greatest(me,other))
    or public.carametade_is_blocked(me,other) then raise exception 'Conversa indisponível'; end if;
  perform pg_advisory_xact_lock(hashtext('cm_media:' || me::text || ':' || _kind));
  insert into public.user_media_quotas(user_id) values(me) on conflict(user_id) do nothing;
  select * into q from public.user_media_quotas where user_id = me for update;
  if not public.carametade_is_pro(me) then
    if _kind = 'voice' and q.voice_used >= 2 then raise exception 'LIMITE_VOZ_VITALICIO'; end if;
    if _kind = 'photo' and q.photo_used >= 1 then raise exception 'LIMITE_FOTO_VITALICIO'; end if;
  end if;
  insert into public.media_upload_reservations(user_id,conversation_id,media_kind)
    values(me,_conversation_id,_kind) returning id into reservation;
  return jsonb_build_object('reservation_id',reservation,'pro',public.carametade_is_pro(me),
    'voice_used',q.voice_used,'photo_used',q.photo_used);
end; $$;

create or replace function public.send_media_message(_reservation_id uuid, _media_path text, _duration_seconds integer default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r public.media_upload_reservations; msg public.messages; q public.user_media_quotas;
begin
  if me is null then raise exception 'Sessão necessária'; end if;
  select * into r from public.media_upload_reservations
    where id = _reservation_id and user_id = me and completed_at is null and expires_at > now() for update;
  if r.id is null then raise exception 'Reserva inválida ou expirada'; end if;
  if _media_path not like r.conversation_id::text || '/' || me::text || '/%' then raise exception 'Caminho de ficheiro inválido'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'conversation-media' and name = _media_path) then
    raise exception 'Ficheiro não encontrado';
  end if;
  if r.media_kind = 'voice' and (_duration_seconds is null or _duration_seconds < 1 or _duration_seconds > 180) then
    raise exception 'Duração de áudio inválida';
  end if;
  insert into public.messages(conversation_id,sender_id,body,message_type,media_path,duration_seconds)
    values(r.conversation_id,me,'',r.media_kind,_media_path,_duration_seconds) returning * into msg;
  update public.user_media_quotas
    set voice_used = voice_used + case when r.media_kind = 'voice' then 1 else 0 end,
        photo_used = photo_used + case when r.media_kind = 'photo' then 1 else 0 end,
        updated_at = now()
    where user_id = me;
  update public.media_upload_reservations set completed_at = now() where id = r.id;
  return to_jsonb(msg);
end; $$;

create or replace function public.conversation_media_quota()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); q public.user_media_quotas; pro boolean;
begin
  if me is null then raise exception 'Sessão necessária'; end if;
  pro := public.carametade_is_pro(me);
  select * into q from public.user_media_quotas where user_id = me;
  return jsonb_build_object('pro',pro,'voice_used',coalesce(q.voice_used,0),
    'voice_limit',case when pro then null else 2 end,
    'photo_used',coalesce(q.photo_used,0),'photo_limit',case when pro then null else 1 end);
end; $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('conversation-media','conversation-media',false,10485760,
  array['audio/webm','audio/ogg','audio/mp4','audio/mpeg','image/jpeg','image/png','image/webp']::text[])
on conflict(id) do update set public=false,file_size_limit=10485760,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Conversation media upload by participants" on storage.objects;
create policy "Conversation media upload by participants" on storage.objects
for insert to authenticated with check (
  bucket_id='conversation-media'
  and (storage.foldername(name))[2]=(select auth.uid())::text
  and exists (
    select 1 from public.conversations c
    where c.id::text=(storage.foldername(name))[1]
      and (select auth.uid()) in (c.user_a,c.user_b)
  )
);
drop policy if exists "Conversation media read by participants" on storage.objects;
create policy "Conversation media read by participants" on storage.objects
for select to authenticated using (
  bucket_id='conversation-media'
  and exists (
    select 1 from public.conversations c
    where c.id::text=(storage.foldername(name))[1]
      and (select auth.uid()) in (c.user_a,c.user_b)
  )
);
drop policy if exists "Conversation media delete own files" on storage.objects;
create policy "Conversation media delete own files" on storage.objects
for delete to authenticated using (
  bucket_id='conversation-media'
  and (storage.foldername(name))[2]=(select auth.uid())::text
);

create table if not exists public.calls (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  caller_id uuid not null references auth.users(id) on delete cascade,
  callee_id uuid not null references auth.users(id) on delete cascade,
  call_type text not null check (call_type in ('audio','video')),
  status text not null default 'ringing' check (status in ('ringing','accepted','rejected','ended','missed')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  ended_at timestamptz
);
create table if not exists public.call_signals (
  id bigint generated always as identity primary key,
  call_id uuid not null references public.calls(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  signal jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.calls enable row level security;
alter table public.call_signals enable row level security;
revoke all on public.calls, public.call_signals from anon;
grant select,insert,update on public.calls to authenticated;
grant select,insert on public.call_signals to authenticated;
drop policy if exists "Pro participants read calls" on public.calls;
create policy "Pro participants read calls" on public.calls for select to authenticated
using ((select auth.uid()) in (caller_id,callee_id) and public.carametade_is_pro((select auth.uid())));
drop policy if exists "Pro users start calls" on public.calls;
create policy "Pro users start calls" on public.calls for insert to authenticated
with check (caller_id=(select auth.uid()) and public.carametade_is_pro((select auth.uid()))
  and exists (select 1 from public.conversations c where c.id=conversation_id
    and callee_id in (c.user_a,c.user_b) and caller_id in (c.user_a,c.user_b)
    and callee_id <> caller_id));
drop policy if exists "Pro participants update calls" on public.calls;
create policy "Pro participants update calls" on public.calls for update to authenticated
using ((select auth.uid()) in (caller_id,callee_id) and public.carametade_is_pro((select auth.uid())))
with check ((select auth.uid()) in (caller_id,callee_id) and public.carametade_is_pro((select auth.uid())));
drop policy if exists "Pro participants read call signals" on public.call_signals;
create policy "Pro participants read call signals" on public.call_signals for select to authenticated
using (exists (select 1 from public.calls c where c.id=call_id
  and (select auth.uid()) in (c.caller_id,c.callee_id) and public.carametade_is_pro((select auth.uid()))));
drop policy if exists "Pro participants send call signals" on public.call_signals;
create policy "Pro participants send call signals" on public.call_signals for insert to authenticated
with check (sender_id=(select auth.uid()) and exists (select 1 from public.calls c where c.id=call_id
  and (select auth.uid()) in (c.caller_id,c.callee_id) and c.status in ('ringing','accepted')
  and public.carametade_is_pro((select auth.uid()))));

create or replace function public.start_call(_conversation_id uuid, _callee_id uuid, _call_type text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); conv record; new_call public.calls;
begin
  if me is null then raise exception 'Sessão necessária'; end if;
  if not public.carametade_is_pro(me) or not public.carametade_is_pro(_callee_id) then raise exception 'PRO_REQUIRED'; end if;
  if _call_type not in ('audio','video') then raise exception 'Tipo de chamada inválido'; end if;
  select * into conv from public.conversations where id=_conversation_id;
  if conv.id is null or me not in (conv.user_a,conv.user_b) or _callee_id not in (conv.user_a,conv.user_b) or _callee_id=me then
    raise exception 'Conversa inválida';
  end if;
  if public.carametade_is_blocked(me,_callee_id) then raise exception 'Conversa indisponível'; end if;
  insert into public.calls(conversation_id,caller_id,callee_id,call_type)
    values(_conversation_id,me,_callee_id,_call_type) returning * into new_call;
  return to_jsonb(new_call);
end; $$;

revoke all on function public.reserve_conversation_media(uuid,text),
  public.send_media_message(uuid,text,integer),public.conversation_media_quota(),
  public.start_call(uuid,uuid,text) from public,anon;
grant execute on function public.reserve_conversation_media(uuid,text),
  public.send_media_message(uuid,text,integer),public.conversation_media_quota(),
  public.start_call(uuid,uuid,text) to authenticated;


-- Call state transitions are performed through checked RPCs, not direct row updates.
drop policy if exists "Pro participants update calls" on public.calls;
revoke update on public.calls from authenticated;

create or replace function public.respond_to_call(_call_id uuid, _decision text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); row public.calls;
begin
  if me is null then raise exception 'Sessão necessária'; end if;
  if not public.carametade_is_pro(me) then raise exception 'PRO_REQUIRED'; end if;
  if _decision not in ('accepted','rejected') then raise exception 'Decisão inválida'; end if;
  update public.calls set status=_decision,
    answered_at=case when _decision='accepted' then now() else answered_at end,
    ended_at=case when _decision='rejected' then now() else ended_at end
  where id=_call_id and callee_id=me and status='ringing'
  returning * into row;
  if row.id is null then raise exception 'Chamada indisponível'; end if;
  return to_jsonb(row);
end; $$;

create or replace function public.finish_call(_call_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); row public.calls;
begin
  if me is null then raise exception 'Sessão necessária'; end if;
  if not public.carametade_is_pro(me) then raise exception 'PRO_REQUIRED'; end if;
  update public.calls set status='ended',ended_at=now()
  where id=_call_id and me in (caller_id,callee_id) and status in ('ringing','accepted')
  returning * into row;
  if row.id is null then raise exception 'Chamada indisponível'; end if;
  return to_jsonb(row);
end; $$;

revoke all on function public.respond_to_call(uuid,text),public.finish_call(uuid) from public,anon;
grant execute on function public.respond_to_call(uuid,text),public.finish_call(uuid) to authenticated;
