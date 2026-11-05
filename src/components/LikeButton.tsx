import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Heart, Loader2, MessageCircle } from "lucide-react";
import { getRelation, likeProfile, profileAction, type Relation } from "@/lib/social";

export function LikeButton({ targetId, compact = false }: { targetId: string; compact?: boolean }) {
  const [rel, setRel] = useState<Relation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [justMatched, setJustMatched] = useState(false);
  useEffect(() => {
    let active = true;
    getRelation(targetId).then((r) => active && setRel(r)).catch(() => active && setRel({ liked: false, matched: false, conversation_id: null, blocked: false }));
    return () => { active = false; };
  }, [targetId]);
  async function like(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    if (busy || !rel || rel.liked) return;
    setBusy(true); setError("");
    try {
      const r = await likeProfile(targetId);
      setRel({ ...rel, liked: true, matched: r.matched, conversation_id: r.conversation_id });
      if (r.matched) setJustMatched(true);
    } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível gostar agora."); }
    setBusy(false);
  }
  const action = profileAction(rel);
  const base = `inline-flex items-center justify-center gap-2 rounded-full font-black ${compact ? "px-4 py-2 text-xs" : "w-full px-5 py-3 text-sm"}`;
  return <div onClick={(e) => e.stopPropagation()}>
    {justMatched && <p className="mb-2 rounded-2xl bg-[#fff0f3] px-3 py-2 text-center text-sm font-black text-[#d43f64]">Deu Match! 👀</p>}
    {action === "loading" && <span className={`${base} bg-[#f5f2f2] text-[#8b7e83]`}><Loader2 size={16} className="animate-spin" /></span>}
    {action === "blocked" && <span className={`${base} bg-[#f5f2f2] text-[#8b7e83]`}>Indisponível</span>}
    {action === "message" && rel?.conversation_id && <Link to="/conversa/$id" params={{ id: rel.conversation_id }} className={`${base} bg-[#251d20] text-white`}><MessageCircle size={16} />Enviar mensagem</Link>}
    {action === "liked" && <span className={`${base} bg-[#fff0f3] text-[#d43f64]`}><Check size={16} />Gostaste</span>}
    {action === "like" && <button type="button" onClick={like} disabled={busy} className={`${base} bg-[#e94b73] text-white disabled:opacity-60`}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Heart size={16} />}Gostar</button>}
    {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
  </div>;
}
