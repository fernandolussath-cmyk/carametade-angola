revoke all on public.calls,public.call_signals from anon;
drop policy if exists conversation_media_delete_own on storage.objects;
create policy conversation_media_delete_own on storage.objects for delete to authenticated using(
 bucket_id='conversation-media' and split_part(name,'/',2)=auth.uid()::text
 and exists(select 1 from public.media_upload_reservations r
   where r.id=split_part(name,'/',3)::uuid and r.user_id=auth.uid() and r.status='reserved')
);