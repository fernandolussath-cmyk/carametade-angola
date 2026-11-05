import { supabase } from "@/integrations/supabase/client";

export type MediaQuota = {
  pro: boolean;
  voice_used: number;
  voice_limit: number | null;
  photo_used: number;
  photo_limit: number | null;
};

type RpcResult<T> = { data: T | null; error: { message: string } | null };
const callRpc = async <T,>(name: string, args?: Record<string, unknown>) =>
  (supabase.rpc as unknown as (fn: string, params?: Record<string, unknown>) => Promise<RpcResult<T>>)(name, args);

export async function getConversationMediaQuota(): Promise<MediaQuota> {
  const { data, error } = await callRpc<MediaQuota>("conversation_media_quota");
  if (error || !data) throw new Error(error?.message ?? "Não foi possível consultar os limites multimédia.");
  return data;
}

export async function sendConversationMedia(
  conversationId: string,
  file: File | Blob,
  kind: "voice" | "photo",
  durationSeconds?: number,
) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Sessão necessária.");
  const { data: reservation, error: reserveError } = await callRpc<{
    reservation_id: string; pro: boolean; voice_used: number; photo_used: number;
  }>("reserve_conversation_media", { _conversation_id: conversationId, _kind: kind });
  if (reserveError || !reservation) throw new Error(reserveError?.message ?? "Não foi possível reservar o envio.");
  const extension = kind === "photo"
    ? (file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg")
    : (file.type.includes("ogg") ? "ogg" : file.type.includes("mp4") ? "m4a" : "webm");
  const path = `${conversationId}/${auth.user.id}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage.from("conversation-media").upload(path, file, {
    contentType: file.type || (kind === "photo" ? "image/jpeg" : "audio/webm"),
    upsert: false,
  });
  if (uploadError) throw new Error(uploadError.message);
  const { data, error } = await callRpc<Record<string, unknown>>("send_media_message", {
    _reservation_id: reservation.reservation_id,
    _media_path: path,
    _duration_seconds: durationSeconds ?? null,
  });
  if (error || !data) {
    await supabase.storage.from("conversation-media").remove([path]);
    throw new Error(error?.message ?? "Não foi possível enviar o ficheiro.");
  }
  return data;
}

export async function getConversationMediaUrl(path: string) {
  const { data, error } = await supabase.storage.from("conversation-media").createSignedUrl(path, 60 * 30);
  if (error || !data?.signedUrl) throw new Error(error?.message ?? "Não foi possível abrir o ficheiro.");
  return data.signedUrl;
}
