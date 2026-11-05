import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { canSend, likeProfile, luandaDayStart, profileAction, quotaLabel, sendMessage, signOutEverywhere } from "@/lib/social";

const rel = (o: object) => ({ liked: false, matched: false, conversation_id: null, blocked: false, ...o });

describe("logout", () => {
  it("signs out and redirects to /entrar", async () => {
    const signOut = vi.fn().mockResolvedValue({}); const navigate = vi.fn();
    await signOutEverywhere(navigate, { auth: { signOut } });
    expect(signOut).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith({ to: "/entrar", replace: true });
  });
});

describe("like / match gating", () => {
  it("shows Gostar before any like", () => expect(profileAction(rel({}))).toBe("like"));
  it("does not allow messaging after a one-sided like", () => expect(profileAction(rel({ liked: true }))).toBe("liked"));
  it("shows Enviar mensagem once matched", () => expect(profileAction(rel({ liked: true, matched: true, conversation_id: "c1" }))).toBe("message"));
  it("blocked wins over match", () => expect(profileAction(rel({ matched: true, conversation_id: "c1", blocked: true }))).toBe("blocked"));
  it("reciprocal like returns the conversation", async () => {
    const call = vi.fn().mockResolvedValue({ data: { liked: true, matched: true, conversation_id: "c9" }, error: null });
    expect(await likeProfile("u2", call)).toEqual({ liked: true, matched: true, conversation_id: "c9" });
    expect(call).toHaveBeenCalledWith("like_profile", { _target: "u2" });
  });
});

describe("daily quota", () => {
  it("free user at 9/10 can send, at 10/10 cannot", () => {
    expect(canSend({ pro: false, used: 9, limit: 10 })).toBe(true);
    expect(canSend({ pro: false, used: 10, limit: 10 })).toBe(false);
    expect(quotaLabel({ pro: false, used: 7, limit: 10 })).toBe("7/10 mensagens de hoje");
  });
  it("pro is unlimited", () => {
    expect(canSend({ pro: true, used: 500, limit: null })).toBe(true);
    expect(quotaLabel({ pro: true, used: 500, limit: null })).toBe("Mensagens ilimitadas");
  });
  it("backend limit error is surfaced as LIMITE_DIARIO", async () => {
    const call = vi.fn().mockResolvedValue({ data: null, error: { message: "LIMITE_DIARIO: Atingiste o limite" } });
    await expect(sendMessage("c1", "olá", call)).rejects.toThrow("LIMITE_DIARIO");
  });
  it("day resets at midnight Africa/Luanda (23:00 UTC)", () => {
    expect(luandaDayStart(new Date("2026-11-05T22:59:00Z")).toISOString()).toBe("2026-11-04T23:00:00.000Z");
    expect(luandaDayStart(new Date("2026-11-05T23:00:00Z")).toISOString()).toBe("2026-11-05T23:00:00.000Z");
  });
});
