import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bell, ChevronRight, Heart, Home, Loader2, LogOut, MessageCircle, MoreHorizontal, Send, UserRound, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/feed")({ component: FeedPage });

type Profile = {
  id: string;
  name: string;
  avatar_url: string | null;
  province: string;
  municipality: string;
};

type Post = {
  id: string;
  author_id: string;
  body: string;
  post_type: string;
  created_at: string;
  author: Profile | null;
};

type FeedLike = { id: string; post_id: string; user_id: string };
type Comment = { id: string; post_id: string; author_id: string; body: string; created_at: string; author: Profile | null };

type ComposerMode = "normal" | "disponivel" | "conversar" | "relacao" | "amizade";

const modeLabels: Record<ComposerMode, string> = {
  normal: "Partilha algo",
  disponivel: "Estou disponível",
  conversar: "Quero conversar",
  relacao: "Procuro relacionamento",
  amizade: "Procuro amizade",
};

function ageFromBirthDate(date: string) {
  const birth = new Date(`${date}T00:00:00`);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const month = now.getMonth() - birth.getMonth();
  if (month < 0 || (month === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}

function initials(name?: string | null) {
  return name?.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "CM";
}

function Avatar({ profile, size = "md" }: { profile: Profile | null | undefined; size?: "sm" | "md" | "lg" }) {
  const classes = size === "lg" ? "h-14 w-14" : size === "sm" ? "h-8 w-8" : "h-11 w-11";
  return profile?.avatar_url ? (
    <img src={profile.avatar_url} alt={profile.name} className={`${classes} shrink-0 rounded-full object-cover`} />
  ) : (
    <div className={`${classes} flex shrink-0 items-center justify-center rounded-full bg-[#e94b73] font-black text-white ${size === "sm" ? "text-[10px]" : "text-sm"}`}>{initials(profile?.name)}</div>
  );
}

function FeedPage() {
  const navigate = useNavigate();
  const [me, setMe] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [likes, setLikes] = useState<FeedLike[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");
  const [mode, setMode] = useState<ComposerMode>("normal");
  const [commentText, setCommentText] = useState<Record<string, string>>({});
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [commenting, setCommenting] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notifications, setNotifications] = useState(0);

  async function loadFeed(userId: string) {
    const [postsResult, likesResult, commentsResult, notificationsResult] = await Promise.all([
      supabase
        .from("feed_posts")
        .select("id, author_id, body, post_type, created_at, author:profiles!feed_posts_author_id_fkey(id, name, avatar_url, province, municipality)")
        .order("created_at", { ascending: false })
        .limit(30),
      supabase.from("feed_likes").select("id, post_id, user_id").limit(1000),
      supabase
        .from("feed_comments")
        .select("id, post_id, author_id, body, created_at, author:profiles!feed_comments_author_id_fkey(id, name, avatar_url, province, municipality)")
        .order("created_at", { ascending: true })
        .limit(500),
      supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null),
    ]);

    if (postsResult.error) throw postsResult.error;
    setPosts((postsResult.data ?? []) as unknown as Post[]);
    setLikes(likesResult.data ?? []);
    setComments((commentsResult.data ?? []) as unknown as Comment[]);
    setNotifications(notificationsResult.count ?? 0);
  }

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { await navigate({ to: "/entrar" }); return; }
      const { data: profile, error: profileError } = await supabase.from("profiles").select("id, name, avatar_url, province, municipality").eq("id", auth.user.id).single();
      if (!active) return;
      if (profileError) { setError("Não foi possível carregar o teu perfil."); setLoading(false); return; }
      setMe(profile as Profile);
      try { await loadFeed(auth.user.id); } catch { if (active) setError("Não foi possível carregar o feed. Confirma se a migração do feed já foi aplicada no Supabase."); }
      if (active) setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [navigate]);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = text.trim();
    if (!body || posting || !me) return;
    setPosting(true); setError("");
    const { data, error: insertError } = await supabase.from("feed_posts").insert({ author_id: me.id, body, post_type: mode }).select("id, author_id, body, post_type, created_at, author:profiles!feed_posts_author_id_fkey(id, name, avatar_url, province, municipality)").single();
    if (insertError) setError("Não foi possível publicar agora. Tenta novamente.");
    else if (data) { setPosts((current) => [data as unknown as Post, ...current]); setText(""); setMode("normal"); }
    setPosting(false);
  }

  async function toggleLike(postId: string) {
    if (!me) return;
    const current = likes.find((item) => item.post_id === postId && item.user_id === me.id);
    if (current) {
      setLikes((items) => items.filter((item) => item.id !== current.id));
      const { error: deleteError } = await supabase.from("feed_likes").delete().eq("id", current.id);
      if (deleteError) setLikes((items) => [...items, current]);
      return;
    }
    const optimisticId = `optimistic-${postId}`;
    setLikes((items) => [...items, { id: optimisticId, post_id: postId, user_id: me.id }]);
    const { data, error: insertError } = await supabase.from("feed_likes").insert({ post_id: postId, user_id: me.id }).select("id, post_id, user_id").single();
    if (insertError) setLikes((items) => items.filter((item) => item.id !== optimisticId));
    else if (data) setLikes((items) => items.map((item) => item.id === optimisticId ? data : item));
  }

  async function addComment(event: FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault();
    const body = (commentText[postId] || "").trim();
    if (!body || !me || commenting) return;
    setCommenting(postId);
    const { data, error: insertError } = await supabase.from("feed_comments").insert({ post_id: postId, author_id: me.id, body }).select("id, post_id, author_id, body, created_at, author:profiles!feed_comments_author_id_fkey(id, name, avatar_url, province, municipality)").single();
    if (insertError) setError("Não foi possível publicar o comentário.");
    else if (data) { setComments((items) => [...items, data as unknown as Comment]); setCommentText((items) => ({ ...items, [postId]: "" })); }
    setCommenting(null);
  }

  async function signOut() {
    await supabase.auth.signOut();
    await navigate({ to: "/" });
  }

  const commentMap = useMemo(() => comments.reduce<Record<string, Comment[]>>((map, item) => { (map[item.post_id] ||= []).push(item); return map; }, {}), [comments]);

  if (loading) return <main className="flex min-h-screen items-center justify-center bg-[#f7f5f5] text-[#e94b73]"><Loader2 className="animate-spin" size={30} /></main>;

  return (
    <main className="min-h-screen bg-[#f2f0f0] pb-20 text-[#251d20] sm:pb-8">
      <header className="sticky top-0 z-50 border-b border-black/5 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[60px] max-w-2xl items-center justify-between px-3 sm:px-4">
          <Link to="/feed" className="flex items-center gap-2 font-black text-[21px] tracking-tight text-[#e94b73]"><Heart size={22} fill="currentColor" />Carametade</Link>
          <div className="flex items-center gap-1.5">
            <Link to="/app#descobrir" className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f8f2f3] text-[#6f6267]" aria-label="Descobrir"><Users size={19} /></Link>
            <Link to="/app#mensagens" className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#f8f2f3] text-[#6f6267]" aria-label="Mensagens"><MessageCircle size={19} /></Link>
            <Link to="/app#notificacoes" className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#f8f2f3] text-[#6f6267]" aria-label="Notificações"><Bell size={19} />{notifications > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e94b73] px-1 text-[9px] font-black text-white">{notifications}</span>}</Link>
            <Link to="/perfil" className="ml-1" aria-label="Meu perfil"><Avatar profile={me} size="sm" /></Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-2 sm:px-4">
        {error && <div className="mt-2 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>}

        <section className="mt-2 overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm sm:mt-4 sm:rounded-3xl">
          <div className="flex items-center gap-3 px-4 pt-4">
            <Avatar profile={me} size="md" />
            <button type="button" onClick={() => document.getElementById("feed-composer")?.focus()} className="flex h-11 flex-1 items-center rounded-full bg-[#f4f1f1] px-4 text-left text-sm font-medium text-[#8b7e83] hover:bg-[#efebeb]">O que estás a pensar, {me?.name?.split(" ")[0]}?</button>
          </div>
          <div className="mt-3 border-t border-black/5 px-2 py-2">
            <div className="grid grid-cols-3 gap-1 sm:grid-cols-5">
              {(["disponivel", "conversar", "relacao", "amizade", "normal"] as ComposerMode[]).map((item) => (
                <button key={item} type="button" onClick={() => setMode(item)} className={`rounded-xl px-2 py-2 text-[11px] font-bold transition ${mode === item ? "bg-[#fff0f3] text-[#e94b73]" : "text-[#756a6e] hover:bg-[#f7f4f4]"}`}>{modeLabels[item]}</button>
              ))}
            </div>
          </div>
        </section>

        <form onSubmit={publish} className="mt-2 rounded-2xl border border-black/5 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-5">
          <div className="flex items-center justify-between"><div><p className="text-xs font-extrabold uppercase tracking-wider text-[#e94b73]">Nova publicação</p><p className="mt-0.5 text-sm font-bold">{modeLabels[mode]}</p></div><button type="button" onClick={() => setText("")} className="text-xs font-semibold text-[#a09397]">Limpar</button></div>
          <textarea id="feed-composer" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={3} placeholder={mode === "disponivel" ? "Ex.: Estou por aqui hoje e gostava de conhecer alguém interessante." : mode === "conversar" ? "Ex.: Alguém acordado para uma boa conversa?" : "Partilha algo sobre ti, o que procuras ou como te sentes hoje..."} className="mt-3 w-full resize-none rounded-2xl border border-[#e1d9db] bg-[#fcfafb] px-4 py-3 text-sm leading-6 outline-none focus:border-[#e94b73] focus:ring-4 focus:ring-[#e94b73]/10" />
          <div className="mt-2 flex items-center justify-between"><span className="text-[11px] text-[#9a8e92]">{text.length}/2000</span><button disabled={!text.trim() || posting} className="inline-flex items-center gap-2 rounded-full bg-[#e94b73] px-5 py-2.5 text-sm font-black text-white shadow-md shadow-[#e94b73]/20 disabled:opacity-50">{posting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}{posting ? "A publicar..." : "Publicar"}</button></div>
        </form>

        <div className="my-3 flex items-center justify-between px-1"><h2 className="text-base font-black">Publicações recentes</h2><button type="button" onClick={() => me && loadFeed(me.id)} className="text-xs font-bold text-[#e94b73]">Atualizar</button></div>

        {posts.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-[#d9cdd1] bg-white p-8 text-center shadow-sm"><Heart className="mx-auto text-[#e94b73]" size={30} /><h3 className="mt-3 font-black">O feed ainda está vazio</h3><p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-[#766b6f]">Sê a primeira pessoa a partilhar algo. Uma publicação pode ser o começo de uma boa conversa.</p></section>
        ) : posts.map((post) => {
          const postLikes = likes.filter((like) => like.post_id === post.id);
          const liked = postLikes.some((like) => like.user_id === me?.id);
          const postComments = commentMap[post.id] || [];
          const label = modeLabels[post.post_type as ComposerMode] || modeLabels.normal;
          return (
            <article key={post.id} className="mb-3 overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm sm:rounded-3xl">
              <div className="flex items-start gap-3 px-4 pt-4">
                <a href={`/perfil?user=${post.author_id}`}><Avatar profile={post.author} /></a>
                <div className="min-w-0 flex-1"><a href={`/perfil?user=${post.author_id}`} className="block truncate text-sm font-black hover:text-[#e94b73]">{post.author?.name || "Utilizador"}</a><p className="text-xs text-[#8b7e83]">{post.author?.province} · {post.author?.municipality} · {new Date(post.created_at).toLocaleString("pt-PT", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</p></div><button type="button" className="rounded-full p-2 text-[#9a8e92] hover:bg-[#f5f1f2]" aria-label="Mais opções"><MoreHorizontal size={19} /></button>
              </div>
              {post.post_type !== "normal" && <div className="mx-4 mt-3 inline-flex rounded-full bg-[#fff0f3] px-3 py-1 text-[11px] font-extrabold text-[#d43f64]">{label}</div>}
              <p className="whitespace-pre-wrap px-4 pb-4 pt-3 text-[15px] leading-6">{post.body}</p>
              <div className="flex items-center justify-between border-t border-black/5 px-4 py-2 text-xs text-[#8b7e83]"><span>{postLikes.length ? `${postLikes.length} ${postLikes.length === 1 ? "gosto" : "gostos"}` : ""}</span><span>{postComments.length ? `${postComments.length} ${postComments.length === 1 ? "comentário" : "comentários"}` : ""}</span></div>
              <div className="grid grid-cols-2 border-t border-black/5 px-2 py-1"><button type="button" onClick={() => toggleLike(post.id)} className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold ${liked ? "text-[#e94b73]" : "text-[#6f6267] hover:bg-[#faf7f7]"}`}><Heart size={18} fill={liked ? "currentColor" : "none"} />Gostar</button><button type="button" onClick={() => setOpenComments((items) => ({ ...items, [post.id]: !items[post.id] }))} className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-[#6f6267] hover:bg-[#faf7f7]"><MessageCircle size={18} />Comentar</button></div>
              {openComments[post.id] && <div className="border-t border-black/5 bg-[#fcfafb] px-4 py-3"><div className="space-y-3">{postComments.map((comment) => <div key={comment.id} className="flex gap-2"><Avatar profile={comment.author} size="sm" /><div className="min-w-0 rounded-2xl bg-white px-3 py-2"><a href={`/perfil?user=${comment.author_id}`} className="text-xs font-black hover:text-[#e94b73]">{comment.author?.name || "Utilizador"}</a><p className="text-sm leading-5">{comment.body}</p></div></div>)}</div><form onSubmit={(event) => addComment(event, post.id)} className="mt-3 flex gap-2"><input value={commentText[post.id] || ""} onChange={(e) => setCommentText((items) => ({ ...items, [post.id]: e.target.value }))} maxLength={1000} placeholder="Escreve um comentário..." className="min-w-0 flex-1 rounded-full border border-[#ded5d8] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#e94b73]" /><button disabled={!commentText[post.id]?.trim() || commenting === post.id} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e94b73] text-white disabled:opacity-50" aria-label="Enviar comentário">{commenting === post.id ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}</button></form></div>}
            </article>
          );
        })}
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-black/5 bg-white/95 px-2 py-2 backdrop-blur sm:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5"><Link to="/feed" className="flex flex-col items-center gap-1 py-1 text-[#e94b73]"><Home size={20} fill="currentColor" /><span className="text-[10px] font-bold">Feed</span></Link><Link to="/app#descobrir" className="flex flex-col items-center gap-1 py-1 text-[#766b6f]"><Users size={20} /><span className="text-[10px] font-bold">Descobrir</span></Link><Link to="/app#matches" className="flex flex-col items-center gap-1 py-1 text-[#766b6f]"><Heart size={20} /><span className="text-[10px] font-bold">Matches</span></Link><Link to="/app#mensagens" className="flex flex-col items-center gap-1 py-1 text-[#766b6f]"><MessageCircle size={20} /><span className="text-[10px] font-bold">Mensagens</span></Link><Link to="/perfil" className="flex flex-col items-center gap-1 py-1 text-[#766b6f]"><UserRound size={20} /><span className="text-[10px] font-bold">Perfil</span></Link></div>
      </nav>
    </main>
  );
}
