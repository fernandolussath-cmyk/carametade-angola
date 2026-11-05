import { supabase } from "@/integrations/supabase/client";

export type Relation = { liked: boolean; matched: boolean; conversation_id: string | null; blocked: boolean };
export type Quota = { pro: boolean; used: number; limit: number | null };
export type ProfileAction = "loading" | "blocked" | "message" | "liked" | "like";

/** Which button a profile card / page shows. No message before a Match. */
export function profileAction(rel: Relation | null): ProfileAction {
  if (!rel) return "loading";
  if (rel.blocked) return "blocked";
  if (rel.matched && rel.conversation_id) return "message";
  if (rel.liked) return "liked";
  return "like";
}

export const FREE_DAILY_LIMIT = 10;
export function quotaLabel(q: Quota | null) {
  if (!q) return "";
  return q.pro ? "Mensagens ilimitadas" : `${q.used}/${q.limit ?? FREE_DAILY_LIMIT} mensagens de hoje`;
}
export function canSend(q: Quota | null) {
  return !!q && (q.pro || q.used < (q.limit ?? FREE_DAILY_LIMIT));
}

/** Midnight in Africa/Luanda (UTC+1, no DST) for a given instant. Mirrors the SQL. */
export function luandaDayStart(now: Date = new Date()) {
  const shifted = new Date(now.getTime() + 3600_000);
  return new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - 3600_000);
}

type Rpc = (fn: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
const rpc: Rpc = (fn, args) => (supabase.rpc as unknown as Rpc)(fn, args);

export async function getRelation(target: string, call: Rpc = rpc) {
  const { data, error } = await call("profile_relation", { _target: target });
  if (error) throw new Error(error.message);
  return data as Relation;
}
export async function likeProfile(target: string, call: Rpc = rpc) {
  const { data, error } = await call("like_profile", { _target: target });
  if (error) throw new Error(error.message);
  return data as { liked: boolean; matched: boolean; conversation_id: string | null };
}
export async function getQuota(call: Rpc = rpc) {
  const { data, error } = await call("message_quota");
  if (error) throw new Error(error.message);
  return data as Quota;
}
export async function sendMessage(conversationId: string, body: string, call: Rpc = rpc) {
  const { data, error } = await call("send_message", { _conversation_id: conversationId, _body: body });
  if (error) throw new Error(error.message.includes("LIMITE_DIARIO") ? "LIMITE_DIARIO" : error.message);
  return data as { id: string; conversation_id: string; sender_id: string; body: string; created_at: string };
}

/** Sign out, drop cached state, and go to /entrar. */
export async function signOutEverywhere(
  navigate: (o: { to: string; replace?: boolean }) => unknown,
  client: { auth: { signOut: () => Promise<unknown> } } = supabase,
) {
  await client.auth.signOut();
  try { sessionStorage.clear(); } catch { /* ignore */ }
  await navigate({ to: "/entrar", replace: true });
}
