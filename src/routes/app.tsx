import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bell, Heart, LogOut, MessageCircle, Search, UserRound, Users, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app")({
  component: AppHome,
});

type Profile = { name: string; avatar_url: string | null; province: string; municipality: string };
type Notification = { id: string; title: string; body: string | null; read_at: string | null; created_at: string };
type Conversation = { id: string; last_message_at: string | null };

function AppHome() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) {
        await navigate({ to: "/entrar" });
        return;
      }

      const userId = userData.user.id;
      const [profileResult, notificationResult, conversationResult] = await Promise.all([
        supabase.from("profiles").select("name, avatar_url, province, municipality").eq("id", userId).single(),
        supabase.from("notifications").select("id, title, body, read_at, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(5),
        supabase.from("conversations").select("id, last_message_at").or(`user_a.eq.${userId},user_b.eq.${userId}`).order("last_message_at", { ascending: false, nullsFirst: false }).limit(5),
      ]);

      if (!active) return;
      if (profileResult.error) setError("Não foi possível carregar o teu perfil. Tenta novamente.");
      else setProfile(profileResult.data);
      if (!notificationResult.error) setNotifications(notificationResult.data ?? []);
      if (!conversationResult.error) setConversations(conversationResult.data ?? []);
      setLoading(false);
    }

    load();
    return () => { active = false; };
  }, [navigate]);

  async function signOut() {
    await supabase.auth.signOut();
    await navigate({ to: "/" });
  }

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center bg-[#fffaf8] text-[#e94b73]"><Loader2 className="animate-spin" size={30} /></main>;
  }

  return (
    <main className="min-h-screen bg-[#fffaf8] text-[#251d20]">
      <header className="sticky top-0 z-20 border-b border-[#eadfe2] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/app" className="flex items-center gap-2 font-black text-xl text-[#e94b73]"><Heart size={22} fill="currentColor" /> Carametade</Link>
          <div className="flex items-center gap-2">
            <Link to="/app" className="rounded-full p-2 text-[#e94b73] bg-[#fff0f3]" aria-label="Início"><Search size={19} /></Link>
            <button onClick={signOut} className="rounded-full p-2 text-[#766b6f] hover:bg-[#f7eef0]" aria-label="Sair"><LogOut size={19} /></button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <section className="rounded-[28px] bg-white border border-[#eadfe2] p-6 shadow-sm">
          <p className="text-sm font-semibold text-[#e94b73]">A tua área pessoal</p>
          <h1 className="mt-1 text-3xl font-black">Olá, {profile?.name?.split(" ")[0] || "bem-vindo"} 👋</h1>
          <p className="mt-2 text-sm text-[#766b6f]">Agora já estás dentro do Carametade. É aqui que vais descobrir pessoas, acompanhar mensagens e receber notificações.</p>
          {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        </section>

        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link to="/app" className="rounded-2xl border border-[#eadfe2] bg-white p-5 hover:border-[#e94b73]">
            <Search className="text-[#e94b73]" size={22} /><p className="mt-3 font-bold">Descobrir</p><p className="mt-1 text-xs text-[#8b7e83]">Encontrar novas pessoas</p>
          </Link>
          <Link to="/app" className="rounded-2xl border border-[#eadfe2] bg-white p-5 hover:border-[#e94b73]">
            <Users className="text-[#e94b73]" size={22} /><p className="mt-3 font-bold">Matches</p><p className="mt-1 text-xs text-[#8b7e83]">As tuas conexões</p>
          </Link>
          <Link to="/app" className="rounded-2xl border border-[#eadfe2] bg-white p-5 hover:border-[#e94b73]">
            <MessageCircle className="text-[#e94b73]" size={22} /><p className="mt-3 font-bold">Mensagens</p><p className="mt-1 text-xs text-[#8b7e83]">{conversations.length} conversa{conversations.length === 1 ? "" : "s"}</p>
          </Link>
          <Link to="/app" className="rounded-2xl border border-[#eadfe2] bg-white p-5 hover:border-[#e94b73]">
            <Bell className="text-[#e94b73]" size={22} /><p className="mt-3 font-bold">Notificações</p><p className="mt-1 text-xs text-[#8b7e83]">{notifications.filter((n) => !n.read_at).length} não lidas</p>
          </Link>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-[24px] border border-[#eadfe2] bg-white p-5">
            <div className="flex items-center justify-between"><h2 className="font-black text-lg">Notificações</h2><Bell size={19} className="text-[#e94b73]" /></div>
            <div className="mt-4 space-y-3">
              {notifications.length === 0 ? <p className="rounded-xl bg-[#fffaf8] p-4 text-sm text-[#766b6f]">Ainda não tens notificações. Quando alguém gostar de ti ou houver um Match, elas aparecerão aqui.</p> : notifications.map((item) => (
                <div key={item.id} className={`rounded-xl p-4 ${item.read_at ? "bg-[#fffaf8]" : "bg-[#fff0f3]"}`}><p className="font-bold text-sm">{item.title}</p>{item.body && <p className="mt-1 text-sm text-[#766b6f]">{item.body}</p>}</div>
              ))}
            </div>
          </section>

          <section className="rounded-[24px] border border-[#eadfe2] bg-white p-5">
            <div className="flex items-center justify-between"><h2 className="font-black text-lg">Mensagens</h2><MessageCircle size={19} className="text-[#e94b73]" /></div>
            <div className="mt-4">
              {conversations.length === 0 ? <p className="rounded-xl bg-[#fffaf8] p-4 text-sm text-[#766b6f]">Ainda não tens conversas. Quando houver um Match, a conversa aparecerá aqui.</p> : <div className="space-y-3">{conversations.map((conversation) => <div key={conversation.id} className="rounded-xl bg-[#fffaf8] p-4 text-sm font-semibold">Conversa disponível · {conversation.last_message_at ? new Date(conversation.last_message_at).toLocaleString("pt-PT") : "sem mensagens ainda"}</div>)}</div>}
            </div>
          </section>
        </div>

        <section className="mt-6 rounded-[24px] border border-[#eadfe2] bg-white p-5">
          <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fff0f3] text-[#e94b73]"><UserRound size={21} /></div><div><h2 className="font-black">O teu perfil</h2><p className="text-sm text-[#766b6f]">{profile?.province} · {profile?.municipality}</p></div></div>
          <p className="mt-4 text-sm text-[#766b6f]">O próximo passo é completar a tua fotografia, descrição e interesses para começares a aparecer para outras pessoas.</p>
        </section>
      </div>
    </main>
  );
}
