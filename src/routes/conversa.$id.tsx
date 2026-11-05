import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { canSend, getQuota, quotaLabel, sendMessage, type Quota } from "@/lib/social";

export const Route = createFileRoute("/conversa/$id")({
  head: () => ({ meta: [{ title: "Conversa · Carametade" }, { name: "description", content: "A tua conversa na Carametade." }, { property: "og:title", content: "Conversa · Carametade" }, { property: "og:description", content: "A tua conversa na Carametade." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ConversationPage,
});
type Msg = { id: string; sender_id: string; body: string; created_at: string };

function ConversationPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [me, setMe] = useState<string | null>(null);
  const [partner, setPartner] = useState<{ id: string; name: string } | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [limitHit, setLimitHit] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { await navigate({ to: "/entrar" }); return; }
      const uid = auth.user.id;
      const { data: conv } = await supabase.from("conversations").select("id,user_a,user_b").eq("id", id).maybeSingle();
      if (!active) return;
      if (!conv) { setError("Conversa não encontrada."); setLoading(false); return; }
      setMe(uid);
      const other = conv.user_a === uid ? conv.user_b : conv.user_a;
      const [{ data: p }, { data: m }, q] = await Promise.all([
        supabase.from("profiles").select("id,name").eq("id", other).maybeSingle(),
        supabase.from("messages").select("id,sender_id,body,created_at").eq("conversation_id", id).order("created_at", { ascending: true }).limit(500),
        getQuota().catch(() => null),
      ]);
      if (!active) return;
      setPartner(p ?? null); setMsgs((m ?? []) as Msg[]); setQuota(q); setLimitHit(!!q && !canSend(q)); setLoading(false);
    })();
    const ch = supabase.channel(`conv-${id}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` }, (payload) => {
      const row = payload.new as Msg; setMsgs((x) => x.some((y) => y.id === row.id) ? x : [...x, row]);
    }).subscribe();
    return () => { active = false; supabase.removeChannel(ch); };
  }, [id, navigate]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || sending || !canSend(quota)) return;
    setSending(true); setError("");
    try {
      const row = await sendMessage(id, text);
      setMsgs((x) => x.some((y) => y.id === row.id) ? x : [...x, row]);
      setText("");
      setQuota((q) => q ? { ...q, used: q.used + 1 } : q);
      if (quota && !quota.pro && quota.used + 1 >= (quota.limit ?? 10)) setLimitHit(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "LIMITE_DIARIO") { setLimitHit(true); setQuota((q) => q ? { ...q, used: q.limit ?? 10 } : q); }
      else setError(msg || "Não foi possível enviar a mensagem.");
    }
    setSending(false);
  }

  if (loading) return <main className="flex min-h-screen items-center justify-center bg-[#f7f5f5] text-[#e94b73]"><Loader2 className="animate-spin" /></main>;
  return <main className="flex min-h-screen flex-col bg-[#f7f5f5] text-[#251d20]">
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/95 backdrop-blur"><div className="mx-auto flex h-[60px] max-w-2xl items-center gap-3 px-4"><Link to="/mensagens" className="rounded-full p-2 text-[#6f6267]" aria-label="Voltar"><ArrowLeft size={21} /></Link>{partner ? <Link to="/perfil" search={{ user: partner.id }} className="font-black">{partner.name}</Link> : <span className="font-black">Conversa</span>}<span className="ml-auto text-xs font-bold text-[#8b7e83]">{quotaLabel(quota)}</span></div></header>
    <div className="mx-auto w-full max-w-2xl flex-1 space-y-2 px-3 py-4">
      {msgs.length === 0 && <p className="py-10 text-center text-sm text-[#8b7e83]">Deu Match! Diz olá 👋</p>}
      {msgs.map((m) => <div key={m.id} className={`flex ${m.sender_id === me ? "justify-end" : "justify-start"}`}><p className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${m.sender_id === me ? "bg-[#e94b73] text-white" : "bg-white"}`}>{m.body}</p></div>)}
      <div ref={end} />
    </div>
    <div className="sticky bottom-0 border-t border-black/5 bg-white"><div className="mx-auto max-w-2xl px-3 py-3">
      {error && <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {limitHit ? <div className="rounded-2xl bg-[#fff0f3] p-4 text-sm"><p className="font-black text-[#d43f64]">Atingiste o limite de 10 mensagens de hoje.</p><p className="mt-1 text-[#5f5559]">O contador reinicia à meia-noite (hora de Luanda). Com o Pro tens mensagens ilimitadas.</p><Link to="/" hash="planos" className="mt-3 inline-flex rounded-full bg-[#e94b73] px-4 py-2 text-xs font-black text-white">Conhecer o Pro</Link></div>
      : <form onSubmit={submit} className="flex gap-2"><input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Escreve uma mensagem..." className="min-w-0 flex-1 rounded-full border border-[#ddd2d6] px-4 py-2.5 text-sm outline-none focus:border-[#e94b73]" /><button disabled={!text.trim() || sending} className="rounded-full bg-[#e94b73] px-4 text-white disabled:opacity-50" aria-label="Enviar">{sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}</button></form>}
    </div></div>
  </main>;
}
