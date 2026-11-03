import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bell, Heart, LogOut, MessageCircle, Search, UserRound, Users, Loader2, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app")({ component: AppHome });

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

  if (loading) return <main className="flex min-h-screen items-center justify-center bg-[#fffaf8] text-[#e94b73]"><Loader2 className="animate-spin" size={30} /></main>;

  const initials = profile?.name?.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "CM";
  const unread = notifications.filter((item) => !item.read_at).length;

  return (
    <main className="min-h-screen bg-[#f7f5f5] pb-20 text-[#251d20] sm:pb-8">
      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[62px] max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/app" className="flex items-center gap-2 font-black text-[21px] tracking-tight text-[#e94b73]"><Heart size={22} fill="currentColor" />Carametade</Link>
          <div className="flex items-center gap-1.5">
            <Link to="/app#descobrir" className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f8f2f3] text-[#e94b73]" aria-label="Pesquisar"><Search size={20} /></Link>
            <Link to="/perfil" className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#ffe9ef] text-[#e94b73]" aria-label="Meu perfil">
              {profile?.avatar_url ? <img src={profile.avatar_url} alt="Perfil" className="h-full w-full object-cover" /> : <span className="text-xs font-black">{initials}</span>}
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-3 sm:px-6">
        {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <section className="mt-3 rounded-2xl border border-black/5 bg-white px-4 py-4 shadow-sm sm:mt-5 sm:rounded-3xl sm:px-6">
          <Link to="/perfil" className="flex items-center gap-3">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-[#e94b73] text-white">
              {profile?.avatar_url ? <img src={profile.avatar_url} alt={profile.name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center font-black">{initials}</div>}
            </div>
            <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-[#8b7e83]">O teu perfil</p><h1 className="truncate text-xl font-black">{profile?.name || "Bem-vindo"}</h1></div>
            <ChevronRight size={20} className="text-[#9a8e92]" />
          </Link>
        </section>

        <section id="descobrir" className="mt-3 rounded-2xl border border-black/5 bg-white px-4 py-5 shadow-sm sm:mt-5 sm:rounded-3xl sm:px-6">
          <div className="flex items-center justify-between"><div><p className="text-xs font-extrabold uppercase tracking-wider text-[#e94b73]">Descobrir</p><h2 className="mt-1 text-xl font-black sm:text-2xl">Encontra a tua carametade</h2></div><Search className="text-[#e94b73]" size={24} /></div>
          <p className="mt-2 text-sm leading-6 text-[#766b6f]">Em breve, vais encontrar aqui perfis reais por província, município e interesses.</p>
          <div className="mt-4 rounded-2xl bg-[#fff7f8] p-4 text-sm font-semibold text-[#7b6d72]">A área de descoberta está a ser preparada para mostrar pessoas da comunidade.</div>
        </section>

        <section id="matches" className="mt-3 grid gap-3 sm:mt-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm sm:rounded-3xl"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fff0f3] text-[#e94b73]"><Users size={21} /></span><div><h2 className="font-black">Matches</h2><p className="text-xs text-[#8b7e83]">As tuas conexões</p></div></div><p className="mt-4 text-sm text-[#766b6f]">Os teus matches aparecerão aqui quando houver interesse mútuo.</p></div>
          <Link to="/perfil" className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm transition hover:border-[#e94b73] sm:rounded-3xl"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fff0f3] text-[#e94b73]"><UserRound size={21} /></span><div><h2 className="font-black">Meu perfil</h2><p className="text-xs text-[#8b7e83]">Ver e editar informações</p></div></div><p className="mt-4 text-sm text-[#766b6f]">Adiciona fotografia, descrição e interesses para melhorar o teu perfil.</p></Link>
        </section>

        <section id="mensagens" className="mt-3 rounded-2xl border border-black/5 bg-white p-5 shadow-sm sm:mt-5 sm:rounded-3xl sm:p-6">
          <div className="flex items-center justify-between"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fff0f3] text-[#e94b73]"><MessageCircle size={21} /></span><div><h2 className="font-black">Mensagens</h2><p className="text-xs text-[#8b7e83]">{conversations.length} conversa{conversations.length === 1 ? "" : "s"}</p></div></div><MessageCircle size={20} className="text-[#c5b9bd]" /></div>
          <div className="mt-4">{conversations.length === 0 ? <p className="rounded-2xl bg-[#faf7f7] p-4 text-sm leading-6 text-[#766b6f]">Ainda não tens conversas. Quando houver um Match, as tuas conversas aparecerão aqui.</p> : <div className="space-y-2">{conversations.map((conversation) => <div key={conversation.id} className="rounded-2xl bg-[#faf7f7] p-4 text-sm font-semibold">Conversa disponível · {conversation.last_message_at ? new Date(conversation.last_message_at).toLocaleString("pt-PT") : "sem mensagens ainda"}</div>)}</div>}</div>
        </section>

        <section id="notificacoes" className="mt-3 rounded-2xl border border-black/5 bg-white p-5 shadow-sm sm:mt-5 sm:rounded-3xl sm:p-6">
          <div className="flex items-center justify-between"><div className="flex items-center gap-3"><span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#fff0f3] text-[#e94b73]"><Bell size={21} />{unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e94b73] px-1 text-[10px] font-black text-white">{unread}</span>}</span><div><h2 className="font-black">Notificações</h2><p className="text-xs text-[#8b7e83]">Novidades da tua conta</p></div></div></div>
          <div className="mt-4 space-y-2">{notifications.length === 0 ? <p className="rounded-2xl bg-[#faf7f7] p-4 text-sm leading-6 text-[#766b6f]">Ainda não tens notificações. Quando alguém gostar de ti ou houver um Match, elas aparecerão aqui.</p> : notifications.map((item) => <div key={item.id} className={`rounded-2xl p-4 ${item.read_at ? "bg-[#faf7f7]" : "bg-[#fff0f3]"}`}><p className="text-sm font-bold">{item.title}</p>{item.body && <p className="mt-1 text-sm text-[#766b6f]">{item.body}</p>}</div>)}</div>
        </section>

        <button onClick={signOut} className="mx-auto mt-6 flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-[#8b7e83] hover:bg-white"><LogOut size={17} /> Sair da conta</button>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-black/5 bg-white/95 px-2 py-2 backdrop-blur sm:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          <a href="#descobrir" className="flex flex-col items-center gap-1 py-1 text-[#e94b73]"><Search size={20} /><span className="text-[10px] font-bold">Descobrir</span></a>
          <a href="#matches" className="flex flex-col items-center gap-1 py-1 text-[#766b6f]"><Users size={20} /><span className="text-[10px] font-bold">Matches</span></a>
          <Link to="/app" className="flex flex-col items-center gap-1 py-1 text-[#e94b73]"><Heart size={20} fill="currentColor" /><span className="text-[10px] font-bold">Início</span></Link>
          <a href="#mensagens" className="flex flex-col items-center gap-1 py-1 text-[#766b6f]"><MessageCircle size={20} /><span className="text-[10px] font-bold">Mensagens</span></a>
          <Link to="/perfil" className="flex flex-col items-center gap-1 py-1 text-[#766b6f]"><UserRound size={20} /><span className="text-[10px] font-bold">Perfil</span></Link>
        </div>
      </nav>
    </main>
  );
}
