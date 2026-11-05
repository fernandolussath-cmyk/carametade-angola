import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bell, Compass, Heart, Loader2, MessageCircle, MoreHorizontal, Send, ShieldCheck, Sparkles, Users, UserRound, MapPin, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { MessageNavLink } from "@/components/MessageNavLink";
import { LikeButton } from "@/components/LikeButton";

export const Route = createFileRoute("/feed")({ component: FeedPage });
type Profile = { id: string; name: string; avatar_url: string | null; province: string; municipality: string };
type DiscoverProfile = Profile & { birth_date: string; bio: string | null; looking_for: string | null };
type Post = { id: string; author_id: string; body: string; post_type: string; created_at: string; author: Profile | null };
type Like = { id: string; post_id: string; user_id: string };
type Comment = { id: string; post_id: string; author_id: string; body: string; created_at: string; author: Profile | null };
type Mode = "normal" | "disponivel" | "conversar" | "relacao" | "amizade";
const labels: Record<Mode,string> = { normal:"Partilha algo", disponivel:"Estou disponível", conversar:"Quero conversar", relacao:"Procuro relacionamento", amizade:"Procuro amizade" };
const fields = "id,name,avatar_url,province,municipality";
const initials = (name?: string|null) => name?.split(" ").map(p=>p[0]).slice(0,2).join("").toUpperCase() || "CM";
function ageOf(date: string) { const d = new Date(`${date}T00:00:00`); const now = new Date(); let age = now.getFullYear() - d.getFullYear(); if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age--; return age; }
function Avatar({p,size="md"}:{p:Profile|null|undefined,size?:"sm"|"md"}) { const c=size==="sm"?"h-9 w-9":"h-11 w-11"; return p?.avatar_url?<img src={p.avatar_url} alt={p.name} className={`${c} shrink-0 rounded-full object-cover`}/>:<div className={`${c} flex shrink-0 items-center justify-center rounded-full bg-[#e94b73] font-black text-white`}>{initials(p?.name)}</div>; }
function FeedPage(){
 const navigate=useNavigate();
 const [me,setMe]=useState<Profile|null>(null);
 const [posts,setPosts]=useState<Post[]>([]);
 const [likes,setLikes]=useState<Like[]>([]);
 const [comments,setComments]=useState<Comment[]>([]);
 const [suggestions,setSuggestions]=useState<DiscoverProfile[]>([]);
 const [text,setText]=useState("");
 const [mode,setMode]=useState<Mode>("normal");
 const [open,setOpen]=useState(false);
 const [openComments,setOpenComments]=useState<Record<string,boolean>>({});
 const [commentText,setCommentText]=useState<Record<string,string>>({});
 const [loading,setLoading]=useState(true);
 const [posting,setPosting]=useState(false);
 const [commenting,setCommenting]=useState<string|null>(null);
 const [error,setError]=useState("");
 const [notifications,setNotifications]=useState(0);

 async function loadFeed(uid:string){
  const [pr,lr,cr,nr]=await Promise.all([
   supabase.from("feed_posts").select("id,author_id,body,post_type,created_at").order("created_at",{ascending:false}).limit(30),
   supabase.from("feed_likes").select("id,post_id,user_id").limit(1000),
   supabase.from("feed_comments").select("id,post_id,author_id,body,created_at").order("created_at",{ascending:true}).limit(500),
   supabase.from("notifications").select("id",{count:"exact",head:true}).eq("user_id",uid).is("read_at",null)
  ]);
  if(pr.error) throw pr.error;
  const rp=pr.data??[], rc=cr.data??[];
  const ids=[...new Set([...rp.map(x=>x.author_id),...rc.map(x=>x.author_id)])];
  const {data:ps}=ids.length?await supabase.from("profiles").select(fields).in("id",ids):{data:[] as Profile[]};
  const map=new Map((ps??[]).map(x=>[x.id,x as Profile]));
  setPosts(rp.map(x=>({...x,author:map.get(x.author_id)||null})) as Post[]);
  setLikes((lr.data??[]) as Like[]);
  setComments(rc.map(x=>({...x,author:map.get(x.author_id)||null})) as Comment[]);
  setNotifications(nr.count??0);
 }
 async function loadSuggestions(uid:string){
  const {data,error:queryError}=await supabase.from("profiles")
   .select("id,name,avatar_url,province,municipality,birth_date,bio,looking_for")
   .eq("account_status","active").eq("is_private",false).neq("id",uid)
   .order("last_active_at",{ascending:false}).limit(8);
  if(!queryError) setSuggestions((data??[]) as DiscoverProfile[]);
 }
 useEffect(()=>{
  let active=true;
  (async()=>{
   const {data}=await supabase.auth.getUser();
   if(!data.user){await navigate({to:"/entrar"});return;}
   const {data:p,error:e}=await supabase.from("profiles").select(fields).eq("id",data.user.id).single();
   if(!active)return;
   if(e){setError("Não foi possível carregar o teu perfil.");setLoading(false);return;}
   setMe(p as Profile);
   try{await Promise.all([loadFeed(data.user.id),loadSuggestions(data.user.id)]);}
   catch{setError("Não foi possível carregar toda a atividade. Podes tentar atualizar.");}
   if(active)setLoading(false);
  })();
  return()=>{active=false;};
 },[navigate]);

 async function publish(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!me||!text.trim()||posting)return;
  setPosting(true);setError("");
  const {data,error:dbError}=await supabase.from("feed_posts").insert({author_id:me.id,body:text.trim(),post_type:mode}).select("id,author_id,body,post_type,created_at").single();
  if(dbError){setError(dbError.code==="42P01"?"A tabela do feed ainda não existe no Supabase.":dbError.code==="42501"?"O Supabase bloqueou a publicação.":`Não foi possível publicar: ${dbError.message}`);}
  else if(data){setPosts(x=>[{...data,author:me} as Post,...x]);setText("");setMode("normal");setOpen(false);}
  setPosting(false);
 }
 async function toggleLike(postId:string){
  if(!me)return;
  const old=likes.find(x=>x.post_id===postId&&x.user_id===me.id);
  if(old){setLikes(x=>x.filter(y=>y.id!==old.id));const {error:dbError}=await supabase.from("feed_likes").delete().eq("id",old.id);if(dbError)setLikes(x=>[...x,old]);return;}
  const temp=`tmp-${postId}`;setLikes(x=>[...x,{id:temp,post_id:postId,user_id:me.id}]);
  const {data,error:dbError}=await supabase.from("feed_likes").insert({post_id:postId,user_id:me.id}).select("id,post_id,user_id").single();
  if(dbError)setLikes(x=>x.filter(y=>y.id!==temp));else if(data)setLikes(x=>x.map(y=>y.id===temp?data as Like:y));
 }
 async function addComment(event:FormEvent<HTMLFormElement>,postId:string){
  event.preventDefault();if(!me||!commentText[postId]?.trim()||commenting)return;
  setCommenting(postId);
  const {data,error:dbError}=await supabase.from("feed_comments").insert({post_id:postId,author_id:me.id,body:commentText[postId].trim()}).select("id,post_id,author_id,body,created_at").single();
  if(dbError)setError(dbError.code==="42501"?"O Supabase bloqueou o comentário por causa das políticas de segurança.":"Não foi possível publicar o comentário.");
  else if(data){setComments(x=>[...x,{...data,author:me} as Comment]);setCommentText(x=>({...x,[postId]:""}));}
  setCommenting(null);
 }
 const commentMap=useMemo(()=>comments.reduce<Record<string,Comment[]>>((m,c)=>{(m[c.post_id]??=[]).push(c);return m;},{}),[comments]);
 if(loading)return <main className="flex min-h-screen items-center justify-center bg-[#fbf7f8] text-[#d94d70]"><Loader2 className="animate-spin" size={30}/></main>;

 return <main className="min-h-screen bg-[#fbf8f8] pb-24 text-[#30232a] sm:pb-10">
  <AppHeader current="feed"/>
  <header className="sticky top-0 z-40 border-b border-[#eee3e6] bg-white/95 backdrop-blur-xl sm:hidden">
   <div className="mx-auto flex h-[62px] max-w-7xl items-center justify-between px-4">
    <Link to="/feed" className="flex items-center gap-2 text-[20px] font-black tracking-tight text-[#30232a]"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d94d70] text-white"><Heart size={18} fill="currentColor"/></span>carametade<span className="text-[#d94d70]">.</span></Link>
    <div className="flex items-center gap-2"><Link to="/notificacoes" className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#fbf1f4]"><Bell size={19}/>{notifications>0&&<span className="absolute -right-1 -top-1 rounded-full bg-[#d94d70] px-1.5 text-[9px] font-black text-white">{notifications}</span>}</Link><Link to="/perfil"><Avatar p={me} size="sm"/></Link></div>
   </div>
  </header>

  <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
   {error&&<div className="mb-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
   <section className="relative isolate overflow-hidden rounded-[28px] bg-[#3c2631] px-6 py-8 text-white shadow-[0_18px_50px_rgba(65,35,49,.12)] sm:px-10 sm:py-11 lg:px-14">
    <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full bg-[#d94d70]/30 blur-3xl"/>
    <div className="pointer-events-none absolute bottom-[-100px] right-[22%] h-64 w-64 rounded-full bg-[#e8a9b7]/15 blur-3xl"/>
    <div className="relative grid gap-8 lg:grid-cols-[1.2fr_.8fr] lg:items-center">
     <div className="max-w-2xl">
      <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold tracking-wide text-[#f7dce4]"><Sparkles size={13}/> O teu espaço para novas ligações</span>
      <h1 className="mt-5 text-3xl font-black leading-[1.08] tracking-[-.04em] sm:text-5xl">Olá, {me?.name?.split(" ")[0]||"bem-vindo/a"}.<br/><span className="text-[#f1b9c8]">Há pessoas por conhecer.</span></h1>
      <p className="mt-4 max-w-xl text-sm leading-7 text-white/75 sm:text-base">Descobre pessoas em Angola, encontra interesses em comum e deixa uma boa conversa começar ao teu ritmo.</p>
      <div className="mt-7 flex flex-wrap gap-3"><Link to="/descobrir" className="inline-flex items-center gap-2 rounded-full bg-[#e65b7d] px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-black/10 transition hover:bg-[#f06b8c]">Descobrir pessoas <ArrowRight size={17}/></Link><Link to="/perfil" className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10">Ver o meu perfil</Link></div>
     </div>
     <div className="hidden justify-end lg:flex">
      <div className="relative w-full max-w-[330px] rounded-[26px] border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
       <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#e65b7d]"><Heart fill="currentColor" size={21}/></div><div><p className="font-extrabold">Conhecer começa aqui</p><p className="mt-0.5 text-xs text-white/65">Pessoas reais. Conversas com significado.</p></div></div>
       <div className="mt-5 flex -space-x-3">{suggestions.slice(0,4).map(p=><div key={p.id} className="h-11 w-11 overflow-hidden rounded-full border-2 border-[#533542] bg-[#f5dce3]">{p.avatar_url?<img src={p.avatar_url} alt="" className="h-full w-full object-cover"/>:<span className="flex h-full items-center justify-center text-sm font-black text-[#a23c5a]">{initials(p.name)}</span>}</div>)}<div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#533542] bg-[#e65b7d] text-xs font-black">+</div></div>
       <p className="mt-4 text-xs leading-5 text-white/65">Explora perfis, descobre afinidades e começa uma conversa quando te sentires à vontade.</p>
      </div>
     </div>
    </div>
   </section>

   <div className="mt-9 grid gap-8 lg:grid-cols-[minmax(0,1fr)_310px]">
    <div className="min-w-0">
     <section>
      <div className="mb-5 flex items-end justify-between gap-3"><div><p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-[#d05a77]">Novas possibilidades</p><h2 className="mt-1 text-2xl font-black tracking-tight sm:text-[28px]">Pessoas para conhecer</h2><p className="mt-1 text-sm text-[#8b7a81]">Perfis activos da comunidade Carametade.</p></div><Link to="/descobrir" className="shrink-0 text-sm font-extrabold text-[#c84a6b] hover:underline">Ver todas <ArrowRight className="ml-1 inline" size={15}/></Link></div>
      {suggestions.length===0?<div className="rounded-3xl border border-[#eee3e6] bg-white p-7 text-center"><Users className="mx-auto text-[#d94d70]" size={28}/><h3 className="mt-3 font-extrabold">A comunidade está a crescer</h3><p className="mt-1 text-sm text-[#8b7a81]">Ainda não há outros perfis disponíveis para mostrar. Volta mais tarde.</p></div>:<div className="grid grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">{suggestions.slice(0,4).map(person=><article key={person.id} className="group overflow-hidden rounded-[22px] border border-[#eee3e6] bg-white shadow-[0_5px_22px_rgba(61,34,44,.045)] transition hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(61,34,44,.10)]">
       <Link to="/perfil" search={{user:person.id}} className="block">
        <div className="relative aspect-[4/4.5] overflow-hidden bg-[#f7e9ed]">{person.avatar_url?<img src={person.avatar_url} alt={person.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105"/>:<div className="flex h-full items-center justify-center text-5xl font-black text-[#c84a6b]">{initials(person.name)}</div>}<span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-extrabold text-[#7d4658] backdrop-blur">{ageOf(person.birth_date)} anos</span></div>
        <div className="p-3"><h3 className="truncate text-sm font-black sm:text-base">{person.name}</h3><p className="mt-1 flex items-center gap-1 truncate text-[11px] text-[#8b7a81]"><MapPin size={12}/>{person.municipality||person.province}</p>{person.looking_for&&<p className="mt-2 line-clamp-1 rounded-full bg-[#fff1f4] px-2.5 py-1 text-[10px] font-bold text-[#bd4968]">{person.looking_for.replaceAll("_"," ")}</p>}</div>
       </Link><div className="px-3 pb-3"><LikeButton targetId={person.id}/></div>
      </article>)}</div>}
     </section>

     <section className="mt-10">
      <div className="mb-5 flex items-end justify-between gap-3"><div><p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-[#d05a77]">Comunidade</p><h2 className="mt-1 text-2xl font-black tracking-tight sm:text-[28px]">O que está a acontecer</h2><p className="mt-1 text-sm text-[#8b7a81]">Ideias, novidades e conversas partilhadas pelos membros.</p></div><button type="button" onClick={()=>me&&loadFeed(me.id)} className="shrink-0 text-sm font-extrabold text-[#c84a6b]">Atualizar</button></div>
      <section className="mb-4 overflow-hidden rounded-[22px] border border-[#eee3e6] bg-white shadow-[0_5px_22px_rgba(61,34,44,.04)]">
       {!open?<button type="button" onClick={()=>setOpen(true)} className="flex w-full items-center gap-3 p-4 text-left sm:p-5"><Avatar p={me}/><span className="flex min-h-11 flex-1 items-center rounded-full bg-[#faf5f6] px-4 text-sm text-[#9b8d92]">O que gostarias de partilhar, {me?.name?.split(" ")[0]}?</span><span className="hidden rounded-full bg-[#d94d70] px-4 py-2.5 text-xs font-extrabold text-white sm:inline-flex">Publicar</span></button>:<form onSubmit={publish} className="p-4 sm:p-5"><div className="flex items-center gap-3"><Avatar p={me}/><div><p className="font-black">{me?.name}</p><p className="text-xs text-[#8b7e83]">Partilhar com a comunidade</p></div><button type="button" onClick={()=>{setOpen(false);setText("");}} className="ml-auto text-sm font-bold text-[#8b7e83]">Fechar</button></div><div className="mt-4 flex flex-wrap gap-1.5">{(Object.keys(labels) as Mode[]).map(x=><button key={x} type="button" onClick={()=>setMode(x)} className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${mode===x?"bg-[#fff0f3] text-[#d94d70]":"bg-[#f5f2f2] text-[#756a6e]"}`}>{labels[x]}</button>)}</div><textarea autoFocus value={text} onChange={e=>setText(e.target.value)} maxLength={2000} rows={4} placeholder="Partilha algo sobre ti, o que procuras ou como te sentes hoje..." className="mt-3 w-full resize-none rounded-2xl border border-[#e7dce0] bg-[#fdfafb] px-4 py-3 text-sm outline-none focus:border-[#d94d70]"/><div className="mt-2 flex items-center justify-between"><span className="text-[11px] text-[#9a8e92]">{text.length}/2000</span><button disabled={!text.trim()||posting} className="inline-flex items-center gap-2 rounded-full bg-[#d94d70] px-5 py-2.5 text-sm font-black text-white disabled:opacity-50">{posting?<Loader2 size={16} className="animate-spin"/>:<Send size={16}/>} {posting?"A publicar...":"Publicar"}</button></div></form>}
      </section>
      {posts.length===0?<section className="rounded-[22px] border border-[#eee3e6] bg-white p-8 text-center"><Heart className="mx-auto text-[#d94d70]"/><h3 className="mt-3 font-black">Ainda não há publicações</h3><p className="mt-1 text-sm text-[#8b7a81]">Sê a primeira pessoa a iniciar uma conversa na comunidade.</p></section>:posts.map(post=>{const pl=likes.filter(x=>x.post_id===post.id),pc=commentMap[post.id]||[],liked=pl.some(x=>x.user_id===me?.id);return <article key={post.id} className="mb-4 overflow-hidden rounded-[22px] border border-[#eee3e6] bg-white shadow-[0_5px_22px_rgba(61,34,44,.04)]"><div className="flex items-start gap-3 px-4 pt-4 sm:px-5 sm:pt-5"><Link to="/perfil" search={{user:post.author_id}}><Avatar p={post.author}/></Link><div className="min-w-0 flex-1"><Link to="/perfil" search={{user:post.author_id}} className="font-black">{post.author?.name||"Utilizador"}</Link><p className="text-xs text-[#8b7e83]">{post.author?.province}{post.author?.municipality?` · ${post.author.municipality}`:""}</p></div><MoreHorizontal size={19} className="text-[#9a8e92]"/></div><div className="px-4 py-4 sm:px-5"><span className="rounded-full bg-[#fff0f3] px-2.5 py-1 text-[10px] font-extrabold text-[#c84a6b]">{labels[post.post_type as Mode]||labels.normal}</span><p className="mt-3 whitespace-pre-wrap text-[15px] leading-7">{post.body}</p></div><div className="flex items-center justify-between border-t border-[#f1e9ec] px-4 py-2 text-xs text-[#8b7e83] sm:px-5"><span>{pl.length} {pl.length===1?"gosto":"gostos"}</span><button type="button" onClick={()=>setOpenComments(x=>({...x,[post.id]:!x[post.id]}))}>{pc.length} {pc.length===1?"comentário":"comentários"}</button></div><div className="grid grid-cols-2 border-t border-[#f1e9ec]"><button type="button" onClick={()=>toggleLike(post.id)} className={`flex items-center justify-center gap-2 py-3 text-sm font-bold ${liked?"text-[#d94d70]":"text-[#766b6f]"}`}><Heart size={18} fill={liked?"currentColor":"none"}/>Gostar</button><button type="button" onClick={()=>setOpenComments(x=>({...x,[post.id]:!x[post.id]}))} className="flex items-center justify-center gap-2 py-3 text-sm font-bold text-[#766b6f]"><MessageCircle size={18}/>Comentar</button></div>{openComments[post.id]&&<div className="border-t border-[#f1e9ec] bg-[#fdfafb] p-4">{pc.map(c=><div key={c.id} className="mb-3 flex gap-2"><Avatar p={c.author} size="sm"/><div className="rounded-2xl bg-white px-3 py-2"><p className="text-xs font-black">{c.author?.name||"Utilizador"}</p><p className="text-sm">{c.body}</p></div></div>)}<form onSubmit={e=>addComment(e,post.id)} className="flex gap-2"><input value={commentText[post.id]||""} onChange={e=>setCommentText(x=>({...x,[post.id]:e.target.value}))} placeholder="Escreve um comentário..." className="min-w-0 flex-1 rounded-full border border-[#ddd2d6] px-4 py-2.5 text-sm outline-none"/><button disabled={!commentText[post.id]?.trim()||commenting===post.id} className="rounded-full bg-[#d94d70] px-4 text-white disabled:opacity-50"><Send size={16}/></button></form></div>}</article>})}
     </section>
    </div>

    <aside className="space-y-5">
     <section className="rounded-[22px] border border-[#eee3e6] bg-white p-5 shadow-[0_5px_22px_rgba(61,34,44,.04)]"><div className="flex items-center gap-3"><Avatar p={me}/><div className="min-w-0"><p className="truncate font-black">{me?.name}</p><p className="text-xs text-[#8b7e83]">{me?.municipality}{me?.province?` · ${me.province}`:""}</p></div></div><Link to="/perfil" className="mt-4 flex w-full items-center justify-center rounded-full border border-[#eadde2] py-2.5 text-xs font-extrabold text-[#bd4968] hover:bg-[#fff5f7]">Completar / editar perfil</Link></section>
     <section className="rounded-[22px] bg-[#f5e9ed] p-5"><div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-[#c84a6b]"><ShieldCheck size={20}/></div><h3 className="mt-3 font-black">Conhecer com respeito</h3><p className="mt-2 text-sm leading-6 text-[#745e67]">Protege os teus dados pessoais, respeita os limites de cada pessoa e denuncia qualquer comportamento suspeito.</p><Link to="/perfil" className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#b34160]">Gerir o meu perfil <ArrowRight size={14}/></Link></section>
     <section className="rounded-[22px] border border-[#eee3e6] bg-white p-5"><h3 className="font-black">Explora a Carametade</h3><div className="mt-3 space-y-3"><Link to="/descobrir" className="flex items-center gap-3 text-sm font-bold text-[#6f5c64] hover:text-[#c84a6b]"><Compass size={17}/> Descobrir pessoas <ArrowRight className="ml-auto" size={15}/></Link><Link to="/amigos" className="flex items-center gap-3 text-sm font-bold text-[#6f5c64] hover:text-[#c84a6b]"><Users size={17}/> Amigos <ArrowRight className="ml-auto" size={15}/></Link><Link to="/mensagens" className="flex items-center gap-3 text-sm font-bold text-[#6f5c64] hover:text-[#c84a6b]"><MessageCircle size={17}/> Mensagens <ArrowRight className="ml-auto" size={15}/></Link><Link to="/notificacoes" className="flex items-center gap-3 text-sm font-bold text-[#6f5c64] hover:text-[#c84a6b]"><Bell size={17}/> Notificações <ArrowRight className="ml-auto" size={15}/></Link></div></section>
     <p className="px-2 text-[11px] leading-5 text-[#a09197]">Carametade · Um espaço para conhecer pessoas e criar ligações verdadeiras em Angola.</p>
    </aside>
   </div>
  </div>

  <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#eee3e6] bg-white/95 px-2 py-2 backdrop-blur-xl sm:hidden"><div className="mx-auto grid max-w-md grid-cols-5"><Link to="/feed" className="flex flex-col items-center gap-1 py-1 text-[#d94d70]"><Heart size={20}/><span className="text-[10px] font-black">Início</span></Link><Link to="/descobrir" className="flex flex-col items-center gap-1 py-1 text-[#766b6f]"><Compass size={20}/><span className="text-[10px] font-bold">Descobrir</span></Link><Link to="/amigos" className="flex flex-col items-center gap-1 py-1 text-[#766b6f]"><Users size={20}/><span className="text-[10px] font-bold">Amigos</span></Link><MessageNavLink/><Link to="/perfil" className="flex flex-col items-center gap-1 py-1 text-[#766b6f]"><UserRound size={20}/><span className="text-[10px] font-bold">Perfil</span></Link></div></nav>
 </main>;
}
