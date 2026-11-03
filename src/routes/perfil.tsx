import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Camera, Check, Heart, Loader2, Save, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/perfil")({ component: ProfilePage });

type Profile = { id: string; name: string; birth_date: string; gender: string; province: string; municipality: string; bio: string | null; interests: string[] | null; looking_for: string | null; avatar_url: string | null };

const lookingForLabels: Record<string, string> = {
  relacao_seriosa: "Relacionamento sério",
  amizade: "Amizade",
  conviver: "Conhecer alguém",
  algo_informal: "Algo informal",
  nao_sei: "Ainda não sei",
};

function ProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isOwnProfile, setIsOwnProfile] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { await navigate({ to: "/entrar" }); return; }
      const requestedId = new URLSearchParams(window.location.search).get("user");
      const profileId = requestedId || auth.user.id;
      setIsOwnProfile(profileId === auth.user.id);
      const { data, error: profileError } = await supabase.from("profiles").select("id, name, birth_date, gender, province, municipality, bio, interests, looking_for, avatar_url").eq("id", profileId).single();
      if (!active) return;
      if (profileError) setError("Não foi possível carregar este perfil."); else setProfile(data as Profile);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [navigate]);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setSaving(true); setError(""); setMessage("");
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { await navigate({ to: "/entrar" }); return; }
    const { error: updateError } = await supabase.from("profiles").update({ name: profile.name.trim(), province: profile.province.trim(), municipality: profile.municipality.trim(), bio: profile.bio?.trim() || null, interests: profile.interests || [], looking_for: profile.looking_for || null }).eq("id", auth.user.id);
    if (updateError) setError("Não foi possível guardar as alterações. Tenta novamente."); else setMessage("Perfil atualizado com sucesso.");
    setSaving(false);
  }

  if (loading) return <main className="flex min-h-screen items-center justify-center bg-[#fffaf8] text-[#e94b73]"><Loader2 className="animate-spin" size={30} /></main>;
  if (!profile) return <main className="flex min-h-screen items-center justify-center bg-[#fffaf8] p-6"><p className="text-sm text-red-600">{error || "Perfil não encontrado."}</p></main>;

  const initials = profile.name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  const age = profile.birth_date ? (() => { const d = new Date(`${profile.birth_date}T00:00:00`); const now = new Date(); let a = now.getFullYear() - d.getFullYear(); const m = now.getMonth() - d.getMonth(); if (m < 0 || (m === 0 && now.getDate() < d.getDate())) a--; return a; })() : null;

  if (!isOwnProfile) return (
    <main className="min-h-screen bg-[#fffaf8] pb-8 text-[#251d20]">
      <header className="sticky top-0 z-30 border-b border-[#eadfe2] bg-white/95 backdrop-blur"><div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4"><Link to="/feed" className="rounded-full p-2 text-[#6f6267] hover:bg-[#fff0f3]" aria-label="Voltar"><ArrowLeft size={21} /></Link><div className="flex items-center gap-2 font-black text-[#e94b73]"><Heart size={20} fill="currentColor" /> Carametade</div><span className="w-9" /></div></header>
      <div className="mx-auto max-w-2xl px-3 py-4 sm:px-4 sm:py-6">
        <section className="overflow-hidden rounded-3xl border border-[#eadfe2] bg-white shadow-sm"><div className="h-28 bg-gradient-to-r from-[#ffd6df] via-[#ffe9bd] to-[#e7d8ee]" /><div className="-mt-14 px-5 pb-6"><div className="flex items-end gap-4">{profile.avatar_url ? <img src={profile.avatar_url} alt={profile.name} className="h-28 w-28 rounded-full border-4 border-white object-cover shadow-md" /> : <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-[#e94b73] text-3xl font-black text-white shadow-md">{initials}</div>}</div><h1 className="mt-4 text-2xl font-black">{profile.name}{age !== null ? `, ${age}` : ""}</h1><p className="mt-1 text-sm text-[#766b6f]">{profile.province} · {profile.municipality}</p>{profile.looking_for && <span className="mt-3 inline-flex rounded-full bg-[#fff0f3] px-3 py-1.5 text-xs font-extrabold text-[#d43f64]">{lookingForLabels[profile.looking_for] || profile.looking_for}</span>}</div></section>
        <section className="mt-3 rounded-3xl border border-[#eadfe2] bg-white p-5 shadow-sm"><h2 className="font-black">Sobre {profile.name.split(" ")[0]}</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#5f5559]">{profile.bio || "Esta pessoa ainda não adicionou uma descrição."}</p>{profile.interests?.length ? <><h2 className="mt-6 font-black">Interesses</h2><div className="mt-3 flex flex-wrap gap-2">{profile.interests.map((interest) => <span key={interest} className="rounded-full bg-[#f6f2f3] px-3 py-1.5 text-xs font-bold text-[#665b5f]">{interest}</span>)}</div></> : null}</section>
      </div>
    </main>
  );

  return (
    <main className="min-h-screen bg-[#fffaf8] pb-24 text-[#251d20]">
      <header className="sticky top-0 z-30 border-b border-[#eadfe2] bg-white/95 backdrop-blur"><div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4"><Link to="/feed" className="rounded-full p-2 text-[#6f6267] hover:bg-[#fff0f3]" aria-label="Voltar"><ArrowLeft size={21} /></Link><div className="flex items-center gap-2 font-black text-[#e94b73]"><Heart size={20} fill="currentColor" /> Carametade</div><span className="w-9" /></div></header>
      <div className="mx-auto max-w-3xl px-4 py-6">
        <section className="overflow-hidden rounded-[28px] border border-[#eadfe2] bg-white shadow-sm"><div className="h-24 bg-gradient-to-r from-[#ffd6df] via-[#ffe9bd] to-[#e7d8ee]" /><div className="-mt-12 px-6 pb-6"><div className="flex items-end justify-between gap-4">{profile.avatar_url ? <img src={profile.avatar_url} alt={profile.name} className="h-24 w-24 rounded-full border-4 border-white object-cover shadow-md" /> : <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-[#e94b73] text-2xl font-black text-white shadow-md">{initials}</div>}<button type="button" className="flex items-center gap-2 rounded-full border border-[#eadfe2] bg-white px-4 py-2 text-sm font-bold text-[#5c5054]"><Camera size={16} /> Foto</button></div><h1 className="mt-4 text-2xl font-black">{profile.name}</h1><p className="mt-1 text-sm text-[#766b6f]">{profile.province} · {profile.municipality}</p></div></section>
        <form onSubmit={saveProfile} className="mt-5 space-y-5"><section className="rounded-[24px] border border-[#eadfe2] bg-white p-5 shadow-sm"><div className="flex items-center gap-3"><UserRound size={20} className="text-[#e94b73]" /><div><h2 className="font-black">As minhas informações</h2><p className="text-xs text-[#8b7e83]">Mantém os teus dados atualizados.</p></div></div><div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold">Nome<input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="mt-2 w-full rounded-2xl border border-[#ddd2d6] bg-[#fffaf8] px-4 py-3 font-medium outline-none focus:border-[#e94b73]" /></label>
          <label className="text-sm font-bold">Província<input value={profile.province} onChange={(e) => setProfile({ ...profile, province: e.target.value })} className="mt-2 w-full rounded-2xl border border-[#ddd2d6] bg-[#fffaf8] px-4 py-3 font-medium outline-none focus:border-[#e94b73]" /></label>
          <label className="text-sm font-bold">Município<input value={profile.municipality} onChange={(e) => setProfile({ ...profile, municipality: e.target.value })} className="mt-2 w-full rounded-2xl border border-[#ddd2d6] bg-[#fffaf8] px-4 py-3 font-medium outline-none focus:border-[#e94b73]" /></label>
          <label className="text-sm font-bold">O que procuro<select value={profile.looking_for || ""} onChange={(e) => setProfile({ ...profile, looking_for: e.target.value || null })} className="mt-2 w-full rounded-2xl border border-[#ddd2d6] bg-[#fffaf8] px-4 py-3 font-medium outline-none focus:border-[#e94b73]"><option value="">Selecionar</option><option value="relacao_seriosa">Relacionamento sério</option><option value="amizade">Amizade</option><option value="conviver">Conhecer alguém</option><option value="algo_informal">Algo informal</option><option value="nao_sei">Ainda não sei</option></select></label>
        </div><label className="mt-4 block text-sm font-bold">Sobre mim<textarea value={profile.bio || ""} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} rows={4} placeholder="Fala um pouco sobre ti..." className="mt-2 w-full resize-none rounded-2xl border border-[#ddd2d6] bg-[#fffaf8] px-4 py-3 font-medium outline-none focus:border-[#e94b73]" /></label><label className="mt-4 block text-sm font-bold">Interesses<span className="mt-1 block text-xs font-normal text-[#8b7e83]">Separa por vírgulas.</span><input value={(profile.interests || []).join(", ")} onChange={(e) => setProfile({ ...profile, interests: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} className="mt-2 w-full rounded-2xl border border-[#ddd2d6] bg-[#fffaf8] px-4 py-3 font-medium outline-none focus:border-[#e94b73]" /></label></section>
          {error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}{message && <p className="flex items-center gap-2 rounded-2xl bg-green-50 px-4 py-3 text-sm font-medium text-green-700"><Check size={17} /> {message}</p>}<button disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#e94b73] px-5 py-3.5 font-black text-white shadow-lg shadow-[#e94b73]/20 disabled:opacity-60"><Save size={18} /> {saving ? "A guardar..." : "Guardar alterações"}</button>
        </form>
      </div>
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#eadfe2] bg-white/95 px-3 py-2 backdrop-blur sm:hidden"><div className="mx-auto flex max-w-md items-center justify-around"><Link to="/feed" className="flex flex-col items-center gap-1 px-4 py-1 text-xs font-bold text-[#766b6f]"><Heart size={20} />Feed</Link><Link to="/perfil" className="flex flex-col items-center gap-1 px-4 py-1 text-xs font-bold text-[#e94b73]"><UserRound size={20} />Perfil</Link></div></nav>
    </main>
  );
}
