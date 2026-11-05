-- Carametade: lifetime Free media quotas, private conversation media, Pro calls.
-- Applied to Supabase project dzoespmocecwljecbdgx on 2026-11-05.

alter table public.messages
  add column if not exists message_type text not null default 'text',
  add column if not exists media_path text,
  add column if not exists media_duration_seconds integer;
alter table public.messages drop constraint if exists messages_message_type_check;
alter table public.messages add constraint messages_message_type_check check (message_type in ('text','voice','photo'));
alter table public.messages drop constraint if exists messages_media_duration_check;
alter table public.messages add constraint messages_media_duration_check check (media_duration_seconds is null or media_duration_seconds between 1 and 600);

create or replace function public.enforce_message_rules()
returns trigger language plpgsql security definer set search_path=public as $fn$
declare me uuid:=auth.uid(); conv record; other uuid; used int;
begin
 if me is null then return new; end if;
 if new.sender_id is distinct from me then raise exception 'Remetente inválido'; end if;
 select * into conv from public.conversations where id=new.conversation_id;
 if conv.id is null or me not in(conv.user_a,conv.user_b) then raise exception 'Conversa inexistente'; end if;
 other:=case when conv.user_a=me then conv.user_b else conv.user_a end;
 if not exists(select 1 from public.matches where user_a=least(me,other) and user_b=greatest(me,other)) then raise exception 'Só podes enviar mensagens depois do Match'; end if;
 if public.carametade_is_blocked(me,other) then raise exception 'Não é possível enviar mensagens a esta pessoa'; end if;
 if new.message_type='text' and not public.carametade_is_pro(me) then
  perform pg_advisory_xact_lock(hashtext('cm_quota:'||me::text));
  select count(*) into used from public.messages where sender_id=me and message_type='text' and created_at>=public.carametade_luanda_day_start();
  if used>=10 then raise exception 'LIMITE_DIARIO: Atingiste o limite de 10 mensagens de hoje' using errcode='P0001'; end if;
 end if;
 return new;
end; $fn$;

create or replace function public.message_quota()
returns jsonb language plpgsql stable security definer set search_path=public as $fn$
declare me uuid:=auth.uid(); pro boolean; used int;
begin
 if me is null then raise exception 'Sessão necessária'; end if;
 pro:=public.carametade_is_pro(me);
 select count(*) into used from public.messages where sender_id=me and message_type='text' and created_at>=public.carametade_luanda_day_start();
 return jsonb_build_object('pro',pro,'used',used,'limit',case when pro then null else 10 end);
end; $fn$;

create table if not exists public.media_upload_reservations(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 conversation_id uuid not null references public.conversations(id) on delete cascade,
 media_type text not null check(media_type in('voice','photo')),
 status text not null default 'reserved' check(status in('reserved','completed','cancelled')),
 created_at timestamptz not null default now(), completed_at timestamptz
);
create index if not exists media_upload_reservations_user_type_status_idx on public.media_upload_reservations(user_id,media_type,status);
alter table public.media_upload_reservations enable row level security;
revoke all on public.media_upload_reservations from anon,authenticated;
drop policy if exists media_reservations_read_own on public.media_upload_reservations;
create policy media_reservations_read_own on public.media_upload_reservations for select to authenticated using(user_id=auth.uid());
grant select on public.media_upload_reservations to authenticated;

create or replace function public.reserve_conversation_media(_conversation_id uuid,_media_type text)
returns jsonb language plpgsql security definer set search_path=public as $fn$
declare me uuid:=auth.uid(); conv record; other uuid; used_count int; reserved_count int; reservation uuid; media_limit int;
begin
 if me is null then raise exception 'Sessão necessária'; end if;
 if _media_type not in('voice','photo') then raise exception 'Tipo inválido'; end if;
 select * into conv from public.conversations where id=_conversation_id;
 if conv.id is null or me not in(conv.user_a,conv.user_b) then raise exception 'Conversa inexistente'; end if;
 other:=case when conv.user_a=me then conv.user_b else conv.user_a end;
 if not exists(select 1 from public.matches where user_a=least(me,other) and user_b=greatest(me,other)) or public.carametade_is_blocked(me,other) then raise exception 'Conversa indisponível'; end if;
 perform pg_advisory_xact_lock(hashtext('cm_media:'||me::text||':'||_media_type));
 if not public.carametade_is_pro(me) then
  select count(*) into used_count from public.messages where sender_id=me and message_type=_media_type;
  select count(*) into reserved_count from public.media_upload_reservations where user_id=me and media_type=_media_type and status='reserved';
  media_limit:=case when _media_type='voice' then 2 else 1 end;
  if used_count+reserved_count>=media_limit then raise exception 'LIMITE_VITALICIO'; end if;
 end if;
 insert into public.media_upload_reservations(user_id,conversation_id,media_type) values(me,_conversation_id,_media_type) returning id into reservation;
 return jsonb_build_object('reservation_id',reservation,'storage_prefix',_conversation_id::text||'/'||me::text||'/'||reservation::text);
end; $fn$;

create or replace function public.complete_conversation_media(_reservation_id uuid,_file_name text,_duration_seconds integer default null)
returns jsonb language plpgsql security definer set search_path=public as $fn$
declare me uuid:=auth.uid(); r record; path text; row public.messages;
begin
 if me is null then raise exception 'Sessão necessária'; end if;
 if _file_name is null or _file_name !~ '^[a-zA-Z0-9_-]{1,80}\.(webm|ogg|m4a|mp3|wav|jpg|jpeg|png|webp)$' then raise exception 'Nome de ficheiro inválido'; end if;
 select * into r from public.media_upload_reservations where id=_reservation_id and user_id=me and status='reserved' for update;
 if r.id is null then raise exception 'Reserva inválida ou já utilizada'; end if;
 if r.media_type='voice' and (_duration_seconds is null or _duration_seconds<1 or _duration_seconds>600) then raise exception 'Duração de áudio inválida'; end if;
 if r.media_type='photo' and _duration_seconds is not null then raise exception 'Duração não aplicável'; end if;
 path:=r.conversation_id::text||'/'||me::text||'/'||r.id::text||'/'||_file_name;
 if not exists(select 1 from storage.objects where bucket_id='conversation-media' and name=path) then raise exception 'Ficheiro ainda não foi carregado'; end if;
 insert into public.messages(conversation_id,sender_id,body,message_type,media_path,media_duration_seconds) values(r.conversation_id,me,'',r.media_type,path,_duration_seconds) returning * into row;
 update public.media_upload_reservations set status='completed',completed_at=now() where id=r.id;
 update public.conversations set last_message_at=now() where id=r.conversation_id;
 return to_jsonb(row);
end; $fn$;

create or replace function public.cancel_conversation_media(_reservation_id uuid)
returns boolean language plpgsql security definer set search_path=public as $fn$
declare me uuid:=auth.uid(); r record;
begin
 if me is null then raise exception 'Sessão necessária'; end if;
 select * into r from public.media_upload_reservations where id=_reservation_id and user_id=me and status='reserved' for update;
 if r.id is null then return false; end if;
 if exists(select 1 from storage.objects where bucket_id='conversation-media' and name like r.conversation_id::text||'/'||me::text||'/'||r.id::text||'/%') then raise exception 'Apaga o ficheiro carregado antes de libertar a reserva'; end if;
 update public.media_upload_reservations set status='cancelled' where id=r.id; return true;
end; $fn$;

create or replace function public.conversation_media_quota()
returns jsonb language plpgsql stable security definer set search_path=public as $fn$
declare me uuid:=auth.uid(); pro boolean; voices int; photos int;
begin
 if me is null then raise exception 'Sessão necessária'; end if;
 pro:=public.carametade_is_pro(me);
 select count(*) filter(where message_type='voice'),count(*) filter(where message_type='photo') into voices,photos from public.messages where sender_id=me;
 return jsonb_build_object('pro',pro,'voice_used',voices,'photo_used',photos,'voice_limit',case when pro then null else 2 end,'photo_limit',case when pro then null else 1 end);
end; $fn$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('conversation-media','conversation-media',false,15728640,array['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','image/jpeg','image/png','image/webp']::text[])
on conflict(id) do update set public=false,file_size_limit=15728640,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists conversation_media_read_participants on storage.objects;
create policy conversation_media_read_participants on storage.objects for select to authenticated using(bucket_id='conversation-media' and exists(select 1 from public.conversations c where c.id=split_part(name,'/',1)::uuid and auth.uid() in(c.user_a,c.user_b)));
drop policy if exists conversation_media_upload_reserved on storage.objects;
create policy conversation_media_upload_reserved on storage.objects for insert to authenticated with check(bucket_id='conversation-media' and split_part(name,'/',2)=auth.uid()::text and exists(select 1 from public.media_upload_reservations r where r.id=split_part(name,'/',3)::uuid and r.user_id=auth.uid() and r.conversation_id=split_part(name,'/',1)::uuid and r.status='reserved'));
drop policy if exists conversation_media_delete_own on storage.objects;
create policy conversation_media_delete_own on storage.objects for delete to authenticated using(bucket_id='conversation-media' and split_part(name,'/',2)=auth.uid()::text and exists(select 1 from public.media_upload_reservations r where r.id=split_part(name,'/',3)::uuid and r.user_id=auth.uid() and r.status='reserved'));

drop policy if exists messages_insert_own on public.messages;
create policy messages_insert_own on public.messages for insert to authenticated with check(sender_id=auth.uid() and message_type='text' and exists(select 1 from public.conversations c where c.id=messages.conversation_id and auth.uid() in(c.user_a,c.user_b)));

create table if not exists public.calls(
 id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.conversations(id) on delete cascade,
 caller_id uuid not null references auth.users(id) on delete cascade, callee_id uuid not null references auth.users(id) on delete cascade,
 call_type text not null check(call_type in('audio','video')), status text not null default 'ringing' check(status in('ringing','accepted','rejected','ended','missed')),
 created_at timestamptz not null default now(), answered_at timestamptz, ended_at timestamptz
);
create index if not exists calls_conversation_created_idx on public.calls(conversation_id,created_at desc);
create table if not exists public.call_signals(
 id bigint generated always as identity primary key, call_id uuid not null references public.calls(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade, recipient_id uuid not null references auth.users(id) on delete cascade,
 signal_type text not null check(signal_type in('offer','answer','ice','hangup')), payload jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index if not exists call_signals_call_created_idx on public.call_signals(call_id,created_at);
alter table public.calls enable row level security;
alter table public.call_signals enable row level security;
drop policy if exists calls_select_participants on public.calls;
create policy calls_select_participants on public.calls for select to authenticated using(auth.uid() in(caller_id,callee_id));
drop policy if exists call_signals_select_participants on public.call_signals;
create policy call_signals_select_participants on public.call_signals for select to authenticated using(auth.uid() in(sender_id,recipient_id));
drop policy if exists call_signals_insert_pro on public.call_signals;
create policy call_signals_insert_pro on public.call_signals for insert to authenticated with check(sender_id=auth.uid() and public.carametade_is_pro(auth.uid()) and public.carametade_is_pro(recipient_id) and exists(select 1 from public.calls c where c.id=call_id and c.status in('ringing','accepted') and auth.uid() in(c.caller_id,c.callee_id) and recipient_id in(c.caller_id,c.callee_id)));

create or replace function public.start_pro_call(_conversation_id uuid,_call_type text)
returns public.calls language plpgsql security definer set search_path=public as $fn$
declare me uuid:=auth.uid(); conv record; other uuid; result public.calls;
begin
 if me is null then raise exception 'Sessão necessária'; end if;
 if _call_type not in('audio','video') then raise exception 'Tipo de chamada inválido'; end if;
 select * into conv from public.conversations where id=_conversation_id;
 if conv.id is null or me not in(conv.user_a,conv.user_b) then raise exception 'Conversa inexistente'; end if;
 other:=case when conv.user_a=me then conv.user_b else conv.user_a end;
 if public.carametade_is_blocked(me,other) or not exists(select 1 from public.matches where user_a=least(me,other) and user_b=greatest(me,other)) then raise exception 'Conversa indisponível'; end if;
 if not public.carametade_is_pro(me) or not public.carametade_is_pro(other) then raise exception 'Chamadas disponíveis apenas quando ambos os utilizadores têm Pro'; end if;
 if exists(select 1 from public.calls where conversation_id=_conversation_id and status in('ringing','accepted')) then raise exception 'Já existe uma chamada activa nesta conversa'; end if;
 insert into public.calls(conversation_id,caller_id,callee_id,call_type) values(_conversation_id,me,other,_call_type) returning * into result; return result;
end; $fn$;

create or replace function public.respond_pro_call(_call_id uuid,_action text)
returns public.calls language plpgsql security definer set search_path=public as $fn$
declare me uuid:=auth.uid(); result public.calls;
begin
 if me is null then raise exception 'Sessão necessária'; end if;
 if _action not in('accepted','rejected','ended','missed') then raise exception 'Acção inválida'; end if;
 select * into result from public.calls where id=_call_id for update;
 if result.id is null or me not in(result.caller_id,result.callee_id) then raise exception 'Chamada não encontrada'; end if;
 if not public.carametade_is_pro(me) then raise exception 'Plano Pro necessário'; end if;
 if _action in('accepted','rejected','missed') and (me<>result.callee_id or result.status<>'ringing') then raise exception 'Não podes executar esta acção nesta chamada'; end if;
 if _action='ended' and result.status not in('ringing','accepted') then raise exception 'Chamada já terminada'; end if;
 update public.calls set status=_action,answered_at=case when _action='accepted' then now() else answered_at end,ended_at=case when _action in('rejected','ended','missed') then now() else ended_at end where id=_call_id returning * into result;
 return result;
end; $fn$;

revoke all on function public.reserve_conversation_media(uuid,text),public.complete_conversation_media(uuid,text,integer),public.cancel_conversation_media(uuid),public.conversation_media_quota(),public.start_pro_call(uuid,text),public.respond_pro_call(uuid,text) from public,anon;
grant execute on function public.reserve_conversation_media(uuid,text),public.complete_conversation_media(uuid,text,integer),public.cancel_conversation_media(uuid),public.conversation_media_quota(),public.start_pro_call(uuid,text),public.respond_pro_call(uuid,text) to authenticated;
revoke all on public.calls,public.call_signals from anon;
grant select on public.calls,public.call_signals to authenticated;
grant insert on public.call_signals to authenticated;
do $fn$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='calls') then alter publication supabase_realtime add table public.calls; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='call_signals') then alter publication supabase_realtime add table public.call_signals; end if;
end; $fn$;
