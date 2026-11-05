import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Heart, LockKeyhole, MapPin, MessageCircle, ShieldCheck, Sparkles, Users } from "lucide-react";

export const Route = createFileRoute("/")({ component: Index });

const profiles = [
  { name: "Marta", age: 24, city: "Luanda", initials: "MA" },
  { name: "Nelson", age: 28, city: "Benguela", initials: "NE" },
  { name: "Ana", age: 26, city: "Huíla", initials: "AN" },
];

function Index() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-[#fffaf8] text-[#251d20]">
      <header className="sticky top-0 z-50 border-b border-black/5 bg-[#fffaf8]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5" aria-label="Carametade Angola">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e94b73] text-white shadow-sm"><Heart size={18} fill="currentColor" /></span>
            <span className="text-xl font-extrabold tracking-tight">Carametade</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#665b5f] md:flex">
            <a href="#como-funciona" className="transition hover:text-[#e94b73]">Como funciona</a>
            <a href="#pro" className="transition hover:text-[#e94b73]">Pro</a>
            <a href="#seguranca" className="transition hover:text-[#e94b73]">Segurança</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/entrar" className="inline-flex rounded-full px-4 py-2 text-sm font-semibold text-[#5c5054] transition hover:bg-black/5">Entrar</Link>
            <Link to="/criar-conta" className="inline-flex rounded-full bg-[#e94b73] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#d93d65]">Criar conta</Link>
          </div>
        </div>
      </header>

      <section className="relative isolate">
        <div className="absolute inset-x-0 top-0 -z-10 h-[620px] bg-[radial-gradient(circle_at_50%_0%,rgba(255,184,198,0.38),transparent_55%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-16 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:pb-28 lg:pt-24">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#f1cbd4] bg-white/80 px-3.5 py-1.5 text-xs font-bold text-[#c83d60] shadow-sm"><Sparkles size={14} /> Feito para Angola</div>
            <h1 className="max-w-2xl text-5xl font-black leading-[0.98] tracking-[-0.04em] sm:text-6xl lg:text-7xl">Talvez a tua <span className="text-[#e94b73]">carametade</span> esteja mais perto do que imaginas.</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#6f6267] sm:text-xl">Conhece pessoas, encontra interesses em comum e cria conexões reais. Simples, leve e pensado para quem vive em Angola.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/criar-conta" className="group inline-flex items-center justify-center gap-2 rounded-full bg-[#e94b73] px-6 py-3.5 font-bold text-white shadow-lg shadow-[#e94b73]/20 transition hover:-translate-y-0.5 hover:bg-[#d93d65]">Começar agora <ArrowRight size={18} /></Link>
              <a href="#como-funciona" className="inline-flex items-center justify-center rounded-full border border-[#ded4d7] bg-white px-6 py-3.5 font-bold text-[#51464a] transition hover:border-[#e94b73]/40 hover:text-[#e94b73]">Quero conhecer</a>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#776b70]"><span className="inline-flex items-center gap-2"><ShieldCheck size={17} className="text-[#e94b73]" /> Apenas para maiores de 18</span><span className="inline-flex items-center gap-2"><LockKeyhole size={16} className="text-[#e94b73]" /> Privacidade em primeiro lugar</span></div>
          </div>

          <div className="relative mx-auto w-full max-w-[480px]">
            <div className="relative rounded-[34px] border border-white bg-white p-3 shadow-[0_25px_80px_rgba(81,50,60,0.16)]">
              <div className="overflow-hidden rounded-[26px] bg-gradient-to-br from-[#f5d4d9] via-[#f9eee8] to-[#e7d8ee] px-5 pb-5 pt-6">
                <div className="mb-5 flex items-center justify-between text-white"><span className="text-sm font-bold">Carametade</span><span className="rounded-full bg-white/30 px-3 py-1 text-xs font-semibold">Perto de ti</span></div>
                <div className="mx-auto flex aspect-[4/5] max-w-[290px] items-center justify-center overflow-hidden rounded-[25px] bg-gradient-to-br from-[#d89ba7] via-[#edc2b4] to-[#9f8bb2] shadow-xl"><div className="text-center text-white"><div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border-4 border-white/50 bg-white/20 text-4xl font-black">AM</div><p className="mt-4 text-2xl font-extrabold">Amélia, 25</p><p className="mt-1 inline-flex items-center gap-1 text-sm"><MapPin size={14} /> Luanda</p></div></div>
                <div className="mt-4 flex items-center justify-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl shadow-md">×</span><span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e94b73] text-white shadow-lg"><Heart size={23} fill="currentColor" /></span><span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#e94b73] shadow-md">★</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="como-funciona" className="border-y border-black/5 bg-white"><div className="mx-auto max-w-6xl px-5 py-20 lg:px-8"><div className="mx-auto max-w-2xl text-center"><p className="text-sm font-extrabold uppercase tracking-[0.18em] text-[#e94b73]">Sem complicação</p><h2 className="mt-3 text-3xl font-black sm:text-4xl">Conhecer alguém pode ser simples.</h2><p className="mt-4 text-[#74686d]">Cria o teu perfil, encontra pessoas compatíveis e deixa a conversa acontecer.</p></div><div className="mt-12 grid gap-5 md:grid-cols-3">{[["01","Cria o teu perfil","Conta-nos um pouco sobre ti, os teus interesses e o que procuras.",Users],["02","Descobre pessoas","Explora perfis por localização e interesses e demonstra o teu interesse.",Heart],["03","Conversa e conecta","Quando o interesse for recíproco, é Match. A conversa começa aí.",MessageCircle]].map(([number,title,text,Icon]) => <div key={number as string} className="rounded-3xl border border-[#eee5e7] bg-[#fffaf8] p-7"><div className="flex items-center justify-between"><span className="text-sm font-black text-[#e94b73]">{number as string}</span><Icon size={22} className="text-[#e94b73]" /></div><h3 className="mt-8 text-xl font-extrabold">{title as string}</h3><p className="mt-2 text-sm leading-6 text-[#766b6f]">{text as string}</p></div>)}</div></div></section>

      <section className="bg-[#fffaf8]"><div className="mx-auto max-w-6xl px-5 py-20 lg:px-8"><div><p className="text-sm font-extrabold uppercase tracking-[0.18em] text-[#e94b73]">Descobre</p><h2 className="mt-2 text-3xl font-black sm:text-4xl">Pessoas que podem combinar contigo.</h2></div><div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{profiles.map((profile) => <article key={profile.name} className="overflow-hidden rounded-3xl border border-[#eadfe2] bg-white shadow-sm"><div className="relative flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-[#f1c4ce] via-[#f6dfd5] to-[#d9cee7]"><div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white/60 bg-white/25 text-3xl font-black text-white shadow-lg">{profile.initials}</div><span className="absolute left-4 top-4 rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-[#5e5256]">Online agora</span></div><div className="p-5"><h3 className="text-lg font-extrabold">{profile.name}, {profile.age}</h3><p className="mt-1 flex items-center gap-1.5 text-sm text-[#75696e]"><MapPin size={14} /> {profile.city}</p></div></article>)}</div></div></section>

      <section id="pro" className="bg-[#261d21] text-white"><div className="mx-auto max-w-6xl px-5 py-20 lg:px-8"><div className="grid gap-12 lg:grid-cols-[1fr_.9fr] lg:items-center"><div><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-[#ffc0cf]"><Sparkles size={14} /> Carametade Pro</span><h2 className="mt-5 text-3xl font-black sm:text-5xl">Mais possibilidades. Mais conexões.</h2><p className="mt-5 max-w-xl leading-7 text-white/65">Ferramentas adicionais para quem quer aumentar as possibilidades de encontrar alguém.</p></div><div className="rounded-3xl border border-white/10 bg-white/[0.06] p-7"><p className="text-sm font-bold text-white/55">Plano Pro</p><p className="mt-1 text-3xl font-black">2.000 Kz<span className="text-sm font-medium text-white/45"> / mês</span></p><ul className="mt-6 space-y-3 text-sm text-white/80"><li>✓ Ver quem gostou de ti</li><li>✓ Filtros avançados</li><li>✓ Likes ilimitados</li><li>✓ Maior visibilidade</li><li>✓ Mensagens de voz e fotografias ilimitadas</li><li>✓ Chamadas de voz e videochamadas em tempo real</li></ul><Link to="/criar-conta" className="mt-7 inline-flex w-full justify-center rounded-full bg-white px-5 py-3.5 font-extrabold text-[#261d21]">Começar agora</Link></div></div></div></section>

      <section id="seguranca" className="bg-white"><div className="mx-auto max-w-6xl px-5 py-20 lg:px-8"><div className="grid gap-8 md:grid-cols-3"><div><ShieldCheck className="text-[#e94b73]" /><h3 className="mt-4 font-black">Segurança primeiro</h3><p className="mt-2 text-sm leading-6 text-[#766b6f]">Ferramentas para bloquear e denunciar perfis inadequados.</p></div><div><LockKeyhole className="text-[#e94b73]" /><h3 className="mt-4 font-black">Privacidade</h3><p className="mt-2 text-sm leading-6 text-[#766b6f]">A tua localização exata não fica exposta publicamente.</p></div><div><Users className="text-[#e94b73]" /><h3 className="mt-4 font-black">Comunidade adulta</h3><p className="mt-2 text-sm leading-6 text-[#766b6f]">O Carametade é exclusivamente para pessoas com 18 anos ou mais.</p></div></div></div></section>

      <footer className="border-t border-[#eadfe2] bg-[#fffaf8]"><div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-[#766b6f] sm:flex-row sm:items-center sm:justify-between lg:px-8"><span>© 2026 Carametade Angola</span><div className="flex gap-4"><Link to="/entrar" className="font-semibold hover:text-[#e94b73]">Entrar</Link><Link to="/criar-conta" className="font-semibold hover:text-[#e94b73]">Criar conta</Link></div></div></footer>
    </main>
  );
}
