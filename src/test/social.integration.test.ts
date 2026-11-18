import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";

// Opt-in only: provide dedicated, fresh is_test_data accounts on a separate staging backend.
// Never fall back to the app's configured backend; sends create persistent test messages.
const config = {
  url: process.env.CARAMETADE_STAGING_SUPABASE_URL ?? "",
  publishableKey: process.env.CARAMETADE_STAGING_SUPABASE_PUBLISHABLE_KEY ?? "",
  serviceRoleKey: process.env.CARAMETADE_STAGING_SERVICE_ROLE_KEY ?? "",
  emailA: process.env.CARAMETADE_STAGING_USER_A_EMAIL ?? "",
  passwordA: process.env.CARAMETADE_STAGING_USER_A_PASSWORD ?? "",
  emailB: process.env.CARAMETADE_STAGING_USER_B_EMAIL ?? "",
  passwordB: process.env.CARAMETADE_STAGING_USER_B_PASSWORD ?? "",
};
const hasConfig = Object.values(config).every(Boolean);
const stagingHost = (() => {
  try {
    return new URL(config.url).hostname;
  } catch {
    return "";
  }
})();

if (hasConfig && ["dzoespmocecwljecbdgx.supabase.co", "mjgilxngkqucsupurldn.supabase.co"].includes(stagingHost)) {
  throw new Error("Os testes de integração só podem correr num backend de staging.");
}

const integration = describe.skipIf(!hasConfig);
type TestClient = ReturnType<typeof createClient>;

let clientA: TestClient | undefined;
let clientB: TestClient | undefined;
let cleanupClient: TestClient | undefined;
let userA: string | undefined;
let userB: string | undefined;
const createdLikeIds: string[] = [];
const createdMatchIds: string[] = [];
const createdConversationIds: string[] = [];
const createdBlockIds: string[] = [];
const createdMessageIds: string[] = [];

type JsonObject = Record<string, unknown>;
type RpcResponse = { data: JsonObject | null; error: { message: string } | null };

function callRpc(client: TestClient, name: string, args: Record<string, unknown>): PromiseLike<RpcResponse> {
  const rpc = client.rpc as unknown as (fn: string, parameters: Record<string, unknown>) => PromiseLike<RpcResponse>;
  return rpc(name, args);
}

function testUsers() {
  if (!clientA || !clientB || !userA || !userB) {
    throw new Error("As contas de staging não foram iniciadas.");
  }
  return { clientA, clientB, userA, userB };
}

integration("integração de likes, matches, bloqueios e mensagens", () => {
  beforeAll(async () => {
    clientA = createClient(config.url, config.publishableKey, { auth: { persistSession: false } });
    clientB = createClient(config.url, config.publishableKey, { auth: { persistSession: false } });
    cleanupClient = createClient(config.url, config.serviceRoleKey, { auth: { persistSession: false } });

    const [loginA, loginB] = await Promise.all([
      clientA.auth.signInWithPassword({ email: config.emailA, password: config.passwordA }),
      clientB.auth.signInWithPassword({ email: config.emailB, password: config.passwordB }),
    ]);
    if (loginA.error || loginB.error || !loginA.data.user || !loginB.data.user) {
      throw new Error("Não foi possível iniciar as contas de teste de staging.");
    }
    userA = loginA.data.user.id;
    userB = loginB.data.user.id;
    if (userA === userB) throw new Error("As duas contas de teste têm de ser diferentes.");

    const { data: profiles, error: profilesError } = await clientA
      .from("profiles")
      .select("id, is_test_data, account_status")
      .in("id", [userA, userB]);
    if (profilesError || profiles?.length !== 2 || profiles.some((p) => !p.is_test_data || p.account_status !== "active")) {
      throw new Error("As duas contas precisam de perfis activos marcados como dados de teste.");
    }

    const { data: oldLikes, error: likesError } = await clientA
      .from("likes")
      .select("id")
      .or(`and(liker_id.eq.${userA},target_id.eq.${userB}),and(liker_id.eq.${userB},target_id.eq.${userA})`);
    const { data: oldMatches, error: matchesError } = await clientA
      .from("matches")
      .select("id")
      .or(`and(user_a.eq.${userA},user_b.eq.${userB}),and(user_a.eq.${userB},user_b.eq.${userA})`);
    const { data: oldConversations, error: conversationsError } = await clientA
      .from("conversations")
      .select("id")
      .or(`and(user_a.eq.${userA},user_b.eq.${userB}),and(user_a.eq.${userB},user_b.eq.${userA})`);
    const relation = await callRpc(clientA, "profile_relation", { _target: userB });

    if (likesError || matchesError || conversationsError || relation.error) {
      throw new Error("Não foi possível verificar o estado inicial no staging; confirma se a migração foi aplicada.");
    }
    if (oldLikes?.length || oldMatches?.length || oldConversations?.length || relation.data?.blocked) {
      throw new Error("Usa duas contas de teste novas, sem likes, Match, conversa ou bloqueio entre si.");
    }
  });

  afterAll(async () => {
    if (cleanupClient) {
      for (const id of createdMessageIds) await cleanupClient.from("messages").delete().eq("id", id);
      for (const id of createdBlockIds) await cleanupClient.from("blocks").delete().eq("id", id);
      for (const id of createdConversationIds) await cleanupClient.from("conversations").delete().eq("id", id);
      for (const id of createdMatchIds) await cleanupClient.from("matches").delete().eq("id", id);
      for (const id of createdLikeIds) await cleanupClient.from("likes").delete().eq("id", id);
    }
    await Promise.all([clientA?.auth.signOut(), clientB?.auth.signOut()]);
  });

  it("grava um like e não cria duplicados ao repetir o pedido", async () => {
    const { clientA: a, userA: idA, userB: idB } = testUsers();
    const first = await callRpc(a, "like_profile", { _target: idB });
    const repeated = await callRpc(a, "like_profile", { _target: idB });
    expect(first.error).toBeNull();
    expect(repeated.error).toBeNull();
    expect(first.data?.["liked"]).toBe(true);
    expect(repeated.data?.["liked"]).toBe(true);

    const { data: likes, error } = await a
      .from("likes")
      .select("id")
      .eq("liker_id", idA)
      .eq("target_id", idB)
      .eq("type", "like");
    expect(error).toBeNull();
    expect(likes).toHaveLength(1);
    for (const like of likes ?? []) createdLikeIds.push(like.id);
  });

  it("cria um único Match e uma conversa quando o like é recíproco", async () => {
    const { clientA: a, clientB: b, userA: idA, userB: idB } = testUsers();
    const reciprocal = await callRpc(b, "like_profile", { _target: idA });
    expect(reciprocal.error).toBeNull();
    expect(reciprocal.data?.["matched"]).toBe(true);
    expect(reciprocal.data?.["conversation_id"]).toBeTruthy();

    const pairFilter = `and(user_a.eq.${idA},user_b.eq.${idB}),and(user_a.eq.${idB},user_b.eq.${idA})`;
    const { data: matches, error: matchError } = await a.from("matches").select("id").or(pairFilter);
    const { data: conversations, error: conversationError } = await a
      .from("conversations")
      .select("id")
      .or(pairFilter);
    for (const match of matches ?? []) createdMatchIds.push(match.id);
    for (const conversation of conversations ?? []) createdConversationIds.push(conversation.id);
    expect(matchError).toBeNull();
    expect(conversationError).toBeNull();
    expect(matches).toHaveLength(1);
    expect(conversations).toHaveLength(1);
    expect(conversations?.[0]?.id).toBe(reciprocal.data?.["conversation_id"]);
  });

  it("impede likes e mensagens enquanto há bloqueio", async () => {
    const { clientA: a, clientB: b, userA: idA, userB: idB } = testUsers();
    const { data: conversations, error: conversationError } = await a
      .from("conversations")
      .select("id")
      .or(`and(user_a.eq.${idA},user_b.eq.${idB}),and(user_a.eq.${idB},user_b.eq.${idA})`);
    expect(conversationError).toBeNull();
    const conversationId = conversations?.[0]?.id;
    expect(conversationId).toBeTruthy();

    const { data: block, error: blockError } = await a
      .from("blocks")
      .insert({ blocker_id: idA, blocked_id: idB })
      .select("id")
      .single();
    expect(blockError).toBeNull();
    if (block) createdBlockIds.push(block.id);
    try {
      const relation = await callRpc(b, "profile_relation", { _target: idA });
      const like = await callRpc(b, "like_profile", { _target: idA });
      const message = await callRpc(b, "send_message", {
        _conversation_id: conversationId ?? "",
        _body: "Mensagem de validação de bloqueio",
      });
      expect(relation.data?.["blocked"]).toBe(true);
      expect(like.error).not.toBeNull();
      expect(message.error).not.toBeNull();
    } finally {
      if (block) {
        await a.from("blocks").delete().eq("id", block.id);
        createdBlockIds.splice(createdBlockIds.indexOf(block.id), 1);
      }
    }
  });

  it("envia e lê uma mensagem depois do Match", async () => {
    const { clientA: a, userA: idA, userB: idB } = testUsers();
    const { data: conversations, error: conversationError } = await a
      .from("conversations")
      .select("id")
      .or(`and(user_a.eq.${idA},user_b.eq.${idB}),and(user_a.eq.${idB},user_b.eq.${idA})`);
    expect(conversationError).toBeNull();
    const conversationId = conversations?.[0]?.id;
    expect(conversationId).toBeTruthy();

    const body = `Teste de integração ${crypto.randomUUID()}`;
    const sent = await callRpc(a, "send_message", { _conversation_id: conversationId ?? "", _body: body });
    expect(sent.error).toBeNull();
    const messageId = typeof sent.data?.["id"] === "string" ? sent.data["id"] : "";
    if (messageId) createdMessageIds.push(messageId);
    expect(sent.data?.["body"]).toBe(body);

    const { data: stored, error } = await a
      .from("messages")
      .select("id, conversation_id, sender_id, body")
      .eq("id", messageId)
      .single();
    expect(error).toBeNull();
    expect(stored).toMatchObject({ conversation_id: conversationId, sender_id: idA, body });
  });
});