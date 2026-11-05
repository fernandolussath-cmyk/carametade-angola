import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight, Heart, ShieldCheck, LockKeyhole, MessageCircle,
  Users, CheckCircle2, Sparkles, Search, UserRoundCheck,
} from "lucide-react";

export const Route = createFileRoute("/")({ component: Index });

function Index() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#fffaf8] text-[#2b2025]">
      <header className="sticky top-0 z-50 border-b border-[#eadfe2] bg-[#fffaf8]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 lg:px-10">
          <Link to="/" className="flex items-center gap-2.5" aria-label="Carametade — início">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d94d70] text-white"><Heart size={20} fill="currentColor" /></span>
            <span className="text-[22px] font-black tracking-[-0.04em]">carametade<span className="text-[#d94d70]">.</span></span>
          </Link>
          <nav className="hidden items-center gap-8 text-[14px] font-semibold text-[#65575d] md:flex">
            <a href="#como-funciona" className="transition hover:text-[#d94d70]">Como funciona</a>
            <a href="#sobre" className="transition hover:text-[#d94d70]">Porquê Carametade</a>
            <a href="#seguranca" className="transition hover:text-[#d94d70]">Segurança</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link to="/entrar" className="rounded-full px-4 py-2.5 text-sm font-bold text-[#55484e] transition hover:bg-[#f6ecef]">Entrar</Link>
            <Link to="/criar-conta" className="rounded-full bg-[#d94d70] px-5 py-2.5 text-sm font-extrabold text-white shadow-md shadow-[#d94d70]/15 transition hover:-translate-y-0.5 hover:bg-[#c83f62]">Registar</Link>
          </div>
        </div>
      </header>

      <section className="relative isolate">
        <div className="pointer-events-none absolute -left-40 top-8 -z-10 h-[480px] w-[480px] rounded-full bg-[#f6dce2]/65 blur-3xl" />
        <div className="pointer-events-none absolute -right-36 top-24 -z-10 h-[440px] w-[440px] rounded-full bg-[#f8e9df] blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-14 md:pt-20 lg:grid-cols-[1.02fr_.98fr] lg:px-10 lg:pb-28">
          <div className="max-w-[650px]">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#efd1d9] bg-white/80 px-4 py-2 text-xs font-extrabold uppercase tracking-[.13em] text-[#c84b6c]">
              <Sparkles size={14} /> Conhecer pessoas em Angola
            </div>
            <h1 className="text-[clamp(2.8rem,6vw,5.4rem)] font-black leading-[.99] tracking-[-.065em]">
              Há alguém à tua espera para <span className="text-[#d94d70]">conhecer-te.</span>
            </h1>
            <p className="mt-7 max-w-[570px] text-lg leading-8 text-[#74666c] md:text-[20px]">
              Faz novas amizades, conhece pessoas com interesses semelhantes e abre espaço para uma ligação especial. O primeiro passo começa com uma conversa.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/criar-conta" className="inline-flex items-center justify-center gap-3 rounded-full bg-[#d94d70] px-7 py-4 text-[15px] font-extrabold text-white shadow-xl shadow-[#d94d70]/20 transition hover:-translate-y-1 hover:bg-[#c83f62]">
                Criar perfil gratuitamente <ArrowRight size={19} />
              </Link>
              <a href="#como-funciona" className="inline-flex items-center justify-center rounded-full border border-[#e6d9dd] bg-white/80 px-7 py-4 text-[15px] font-bold text-[#51454a] transition hover:border-[#d94d70]/50">Saber como funciona</a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[13px] font-semibold text-[#75676d]">
              <span className="inline-flex items-center gap-2"><ShieldCheck size={17} className="text-[#d94d70]" /> Exclusivo para maiores de 18</span>
              <span className="inline-flex items-center gap-2"><LockKeyhole size={16} className="text-[#d94d70]" /> Respeito pela tua privacidade</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[550px]">
            <div className="absolute -left-5 top-14 z-10 hidden rounded-2xl border border-white/80 bg-white/95 p-4 shadow-xl shadow-[#583744]/10 sm:block">
              <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fff0f3] text-[#d94d70]"><Heart fill="currentColor" size={18}/></span><div><p className="text-sm font-extrabold">Uma nova ligação</p><p className="text-xs text-[#887980]">Pode começar aqui</p></div></div>
            </div>
            <div className="relative overflow-hidden rounded-[36px] border-[9px] border-white bg-[#f2dfe2] shadow-[0_35px_90px_rgba(87,50,64,.18)]">
              <img src="https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=1200&q=85" alt="Casal a conversar num momento descontraído" className="h-[430px] w-full object-cover sm:h-[540px]" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#291b22]/75 via-transparent to-[#291b22]/5" />
              <div className="absolute bottom-0 left-0 right-0 p-7 text-white sm:p-9">
                <p className="text-xs font-extrabold uppercase tracking-[.2em] text-white/75">Carametade Angola</p>
                <p className="mt-2 max-w-sm text-3xl font-black leading-tight tracking-tight sm:text-4xl">Conhece. Conversa. Descobre.</p>
                <p className="mt-3 max-w-sm text-sm leading-6 text-white/85">Cada pessoa tem uma história. Talvez esteja na hora de conhecer a próxima.</p>
              </div>
            </div>
            <div className="absolute -bottom-5 -right-2 flex items-center gap-3 rounded-2xl border border-white bg-white px-4 py-3 shadow-xl sm:-right-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fff0f3] text-[#d94d70]"><MessageCircle size={19}/></span>
              <div><p className="text-sm font-extrabold">Uma conversa pode mudar tudo</p><p className="text-xs text-[#887980]">Dá o primeiro passo</p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#eee3e6] bg-white">
        <div className="mx-auto grid max-w-7xl gap-7 px-5 py-9 sm:grid-cols-3 lg:px-10">
          <div className="flex items-center gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#fff0f3] text-[#d94d70]"><Users size={22}/></span><div><p className="font-extrabold">Novas pessoas</p><p className="mt-1 text-sm text-[#82747a]">Sai do teu círculo habitual</p></div></div>
          <div className="flex items-center gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#fff0f3] text-[#d94d70]"><Heart size={22}/></span><div><p className="font-extrabold">Interesses em comum</p><p className="mt-1 text-sm text-[#82747a]">Descobre o que vos aproxima</p></div></div>
          <div className="flex items-center gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#fff0f3] text-[#d94d70]"><MessageCircle size={22}/></span><div><p className="font-extrabold">Conversas privadas</p><p className="mt-1 text-sm text-[#82747a]">Conheçam-se ao vosso ritmo</p></div></div>
        </div>
      </section>

      <section id="como-funciona" className="bg-[#fffaf8]">
        <div className="mx-auto max-w-7xl px-5 py-24 lg:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-black uppercase tracking-[.2em] text-[#d94d70]">É mais simples do que parece</p>
            <h2 className="mt-4 text-4xl font-black tracking-[-.045em] sm:text-5xl">O primeiro passo é conhecer.</h2>
            <p className="mt-5 text-base leading-7 text-[#786970]">Não precisas de saber como tudo vai acabar. Basta começares por descobrir quem está do outro lado.</p>
          </div>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {[
              { n: "01", icon: UserRoundCheck, title: "Cria o teu perfil", body: "Apresenta-te, indica onde estás e partilha um pouco dos teus interesses e daquilo que procuras." },
              { n: "02", icon: Search, title: "Descobre pessoas", body: "Explora perfis e conhece pessoas de diferentes províncias e municípios de Angola." },
              { n: "03", icon: MessageCircle, title: "Começa uma conversa", body: "Quando encontrares alguém interessante, dá o primeiro passo e deixa a ligação crescer naturalmente." },
            ].map((item) => (
              <article key={item.n} className="group rounded-[28px] border border-[#eee2e5] bg-white p-8 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#583744]/[.06]">
                <div className="flex items-center justify-between"><span className="text-sm font-black tracking-widest text-[#d94d70]">{item.n}</span><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff0f3] text-[#d94d70] transition group-hover:bg-[#d94d70] group-hover:text-white"><item.icon size={22}/></span></div>
                <h3 className="mt-9 text-xl font-black">{item.title}</h3>
                <p className="mt-3 text-sm leading-7 text-[#7c6e74]">{item.body}</p>
              </article>
            ))}
          </div>
          <div className="mt-10 text-center"><Link to="/criar-conta" className="inline-flex items-center gap-2 rounded-full bg-[#d94d70] px-7 py-4 font-extrabold text-white shadow-lg shadow-[#d94d70]/15 transition hover:bg-[#c83f62]">Quero criar o meu perfil <ArrowRight size={18}/></Link></div>
        </div>
      </section>

      <section id="sobre" className="overflow-hidden bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 lg:grid-cols-2 lg:px-10">
          <div className="relative order-2 lg:order-1">
            <div className="grid grid-cols-2 gap-4">
              <img src="https://images.unsplash.com/photo-1529330356437-77511a6b0f9a?auto=format&fit=crop&w=700&q=85" alt="Amigos a conversar e sorrir" className="mt-12 h-64 w-full rounded-[28px] object-cover sm:h-80"/>
              <img src="https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=700&q=85" alt="Casal a partilhar um momento" className="h-64 w-full rounded-[28px] object-cover sm:h-80"/>
            </div>
            <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 rounded-2xl border border-[#eee2e5] bg-white px-5 py-3 text-center shadow-lg"><p className="text-sm font-extrabold">Conexões com intenção</p><p className="mt-1 text-xs text-[#887980]">Ao teu ritmo, sem pressão</p></div>
          </div>
          <div className="order-1 lg:order-2">
            <p className="text-xs font-black uppercase tracking-[.2em] text-[#d94d70]">Mais do que deslizar perfis</p>
            <h2 className="mt-4 text-4xl font-black leading-[1.06] tracking-[-.05em] sm:text-5xl">Um espaço para conhecer pessoas com intenção.</h2>
            <p className="mt-6 text-base leading-8 text-[#786970]">As redes sociais aproximam-nos de quem já conhecemos. O Carametade foi pensado para facilitar novas descobertas: pessoas que talvez nunca encontrasses no teu dia a dia, mas com quem podes ter algo em comum.</p>
            <ul className="mt-8 space-y-4">
              {["Conhece pessoas de várias regiões de Angola", "Partilha os teus interesses e aquilo que procuras", "Constrói conversas sem pressa e com respeito", "Escolhe como e quando queres interagir"].map((line) => <li key={line} className="flex items-start gap-3 text-sm font-semibold text-[#51464a]"><CheckCircle2 size={19} className="mt-0.5 shrink-0 text-[#d94d70]"/>{line}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section id="seguranca" className="bg-[#2b2025] text-white">
        <div className="mx-auto max-w-7xl px-5 py-24 lg:px-10">
          <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-black uppercase tracking-[.2em] text-[#f3a9bb]">Respeito e confiança</p><h2 className="mt-4 text-4xl font-black tracking-[-.045em] sm:text-5xl">Conhecer alguém também deve ser seguro.</h2><p className="mt-5 leading-7 text-white/65">A tua tranquilidade importa. Usa as ferramentas disponíveis e mantém o controlo sobre as tuas interacções.</p></div>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            <div className="rounded-[26px] border border-white/10 bg-white/[.06] p-7"><ShieldCheck className="text-[#f3a9bb]" size={27}/><h3 className="mt-5 text-lg font-extrabold">Ferramentas de segurança</h3><p className="mt-3 text-sm leading-7 text-white/60">Podes bloquear e denunciar contas ou comportamentos inadequados.</p></div>
            <div className="rounded-[26px] border border-white/10 bg-white/[.06] p-7"><LockKeyhole className="text-[#f3a9bb]" size={27}/><h3 className="mt-5 text-lg font-extrabold">Privacidade</h3><p className="mt-3 text-sm leading-7 text-white/60">Partilha apenas aquilo com que te sentes confortável. Evita divulgar dados pessoais sensíveis.</p></div>
            <div className="rounded-[26px] border border-white/10 bg-white/[.06] p-7"><Heart className="text-[#f3a9bb]" size={27}/><h3 className="mt-5 text-lg font-extrabold">Respeito mútuo</h3><p className="mt-3 text-sm leading-7 text-white/60">Uma comunidade melhor começa com conversas honestas, consentimento e respeito pelos limites de cada pessoa.</p></div>
          </div>
        </div>
      </section>

      <section className="bg-[#fffaf8]">
        <div className="mx-auto max-w-7xl px-5 py-24 lg:px-10">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-black uppercase tracking-[.2em] text-[#d94d70]">Ideias para relações mais saudáveis</p>
              <h2 className="mt-4 text-4xl font-black tracking-[-.045em] sm:text-5xl">Conhecer também é aprender.</h2>
              <p className="mt-4 leading-7 text-[#786970]">Reflexões práticas para criar ligações com respeito, clareza e confiança.</p>
            </div>
            <Link to="/criar-conta" className="inline-flex items-center gap-2 self-start rounded-full border border-[#e8d9de] bg-white px-5 py-3 text-sm font-extrabold text-[#5d4e55] transition hover:border-[#d94d70] hover:text-[#c83f62] sm:self-auto">Fazer parte da comunidade <ArrowRight size={16}/></Link>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <article className="rounded-[26px] border border-[#eee2e5] bg-white p-7">
              <span className="text-xs font-black uppercase tracking-widest text-[#d94d70]">Comunicação</span>
              <h3 className="mt-4 text-xl font-black leading-snug">Como começar uma conversa sem parecer forçado?</h3>
              <p className="mt-3 text-sm leading-7 text-[#7c6e74]">Uma boa abordagem nasce da curiosidade genuína. Repara nos interesses da pessoa, faz perguntas abertas e respeita o ritmo da resposta.</p>
            </article>
            <article className="rounded-[26px] border border-[#eee2e5] bg-white p-7">
              <span className="text-xs font-black uppercase tracking-widest text-[#d94d70]">Segurança</span>
              <h3 className="mt-4 text-xl font-black leading-snug">Cuidados importantes ao conhecer alguém online</h3>
              <p className="mt-3 text-sm leading-7 text-[#7c6e74]">Protege os teus dados, desconfia de pedidos de dinheiro, confirma a identidade com calma e escolhe locais públicos para um primeiro encontro.</p>
            </article>
            <article className="rounded-[26px] border border-[#eee2e5] bg-white p-7">
              <span className="text-xs font-black uppercase tracking-widest text-[#d94d70]">Compatibilidade</span>
              <h3 className="mt-4 text-xl font-black leading-snug">O que procurar para além da primeira impressão?</h3>
              <p className="mt-3 text-sm leading-7 text-[#7c6e74]">Valores, disponibilidade emocional, objectivos e capacidade de diálogo dizem muito mais sobre uma ligação do que uma fotografia isolada.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="bg-[#f8e9ed]">
        <div className="mx-auto max-w-5xl px-5 py-20 text-center lg:px-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#d94d70] shadow-sm"><Heart size={25} fill="currentColor"/></span>
          <h2 className="mx-auto mt-6 max-w-3xl text-4xl font-black leading-tight tracking-[-.05em] sm:text-5xl">A próxima boa conversa pode começar contigo.</h2>
          <p className="mx-auto mt-5 max-w-xl leading-7 text-[#796a70]">Cria o teu perfil no Carametade e começa a descobrir novas pessoas em Angola.</p>
          <Link to="/criar-conta" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#d94d70] px-8 py-4 font-extrabold text-white shadow-lg shadow-[#d94d70]/20 transition hover:-translate-y-1 hover:bg-[#c83f62]">Registar gratuitamente <ArrowRight size={18}/></Link>
          <p className="mt-4 text-xs font-semibold text-[#8b777f]">Plataforma destinada exclusivamente a maiores de 18 anos.</p>
        </div>
      </section>

      <footer className="border-t border-[#eee2e5] bg-[#fffaf8]">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-sm text-[#7c6e74] sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <Link to="/" className="flex items-center gap-2 font-black text-[#2b2025]"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#d94d70] text-white"><Heart size={16} fill="currentColor"/></span> carametade.</Link>
          <p>© {new Date().getFullYear()} Carametade Angola. Todos os direitos reservados.</p>
          <div className="flex gap-5 font-semibold"><Link to="/entrar" className="hover:text-[#d94d70]">Entrar</Link><Link to="/criar-conta" className="hover:text-[#d94d70]">Criar conta</Link></div>
        </div>
      </footer>
    </main>
  );
}
