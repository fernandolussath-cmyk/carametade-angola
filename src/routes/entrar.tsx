import { useState, type FormEvent } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, Heart, Loader2, LogIn, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/entrar")({
  component: Login,
});

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sendingLink, setSendingLink] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function getEmail() {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Introduz um e-mail válido.");
      return null;
    }
    return trimmedEmail;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const trimmedEmail = getEmail();
    if (!trimmedEmail) return;
    if (!password) return setError("Introduz a tua palavra-passe.");

    setLoading(true);
    try {
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (loginError) {
        const message = loginError.message.toLowerCase();
        if (message.includes("email not confirmed")) {
          setError("O teu e-mail ainda não foi confirmado. Confirma-o antes de entrar.");
        } else if (message.includes("invalid login credentials")) {
          setError("Os dados de entrada não foram aceites. Podes redefinir a palavra-passe ou entrar pelo link enviado para o teu e-mail.");
        } else {
          setError(loginError.message);
        }
        return;
      }

      if (!data.session) {
        setError("Não foi possível iniciar a sessão. Tenta novamente.");
        return;
      }

      // A full document navigation starts the authenticated area with the
      // persisted Supabase session, avoiding a stale client-side route state.
      window.location.assign("/feed");
    } catch (cause) {
      console.error("Carametade login failed:", cause);
      setError("Não foi possível concluir a entrada. Verifica a ligação à internet e tenta novamente.");
    } finally {
      setLoading(false);
    }
  }

  async function handleMagicLink() {
    setError("");
    setNotice("");
    const trimmedEmail = getEmail();
    if (!trimmedEmail) return;

    setSendingLink(true);
    const { error: linkError } = await supabase.auth.signInWithOtp({
      email: trimmedEmail,
      options: { shouldCreateUser: false },
    });
    setSendingLink(false);

    if (linkError) {
      setError(linkError.message);
      return;
    }

    setNotice("Enviámos um link de entrada para o teu e-mail. Abre-o para entrares sem precisar da palavra-passe.");
  }

  async function handleForgotPassword() {
    setError("");
    setNotice("");
    const trimmedEmail = getEmail();
    if (!trimmedEmail) return;

    setSendingLink(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmedEmail);
    setSendingLink(false);

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setNotice("Enviámos as instruções para redefinir a tua palavra-passe para o teu e-mail.");
  }

  return (
    <main className="min-h-screen bg-[#fffaf8] px-4 py-8 text-[#251d20] sm:px-6">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-14">
        <aside className="hidden max-w-xl lg:block">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#efd1d9] bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-[.13em] text-[#c84b6c]"><Heart size={14} fill="currentColor"/> Carametade Angola</div>
          <h1 className="mt-7 text-6xl font-black leading-[.98] tracking-[-.065em] text-[#30232a]">As boas conversas não precisam de acabar.</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-[#786970]">Entra na tua conta para continuares a descobrir pessoas, retomar conversas e construir novas ligações.</p>
          <div className="mt-9 grid max-w-lg grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#eee2e5] bg-white p-4"><Heart className="text-[#d94d70]" size={20}/><p className="mt-3 text-sm font-extrabold text-[#382a31]">Novas ligações</p><p className="mt-1 text-xs leading-5 text-[#887980]">Descobre pessoas e interesses em comum.</p></div>
            <div className="rounded-2xl border border-[#eee2e5] bg-white p-4"><Mail className="text-[#d94d70]" size={20}/><p className="mt-3 text-sm font-extrabold text-[#382a31]">Conversas privadas</p><p className="mt-1 text-xs leading-5 text-[#887980]">Continua a conversar ao teu ritmo.</p></div>
          </div>
        </aside>
        <section className="w-full rounded-[30px] border border-[#eadfe2] bg-white p-6 shadow-[0_20px_70px_rgba(81,50,60,0.10)] sm:p-8">
          <div className="mb-8 flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#6c5f64] hover:text-[#e94b73]"><ArrowLeft size={17} /> Voltar</Link>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e94b73] text-white"><Heart size={19} fill="currentColor" /></span>
          </div>
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#fff0f3] px-3 py-1.5 text-xs font-bold text-[#c83d60]"><LogIn size={14} /> Carametade</div>
            <h1 className="text-3xl font-black tracking-tight">Bem-vindo de volta.</h1>
            <p className="mt-2 text-sm leading-6 text-[#766b6f]">Entra na tua conta para continuares a conhecer pessoas e criar conexões.</p>
          </div>
          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            <label className="block"><span className="mb-2 block text-sm font-bold text-[#51464a]">E-mail</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="o-teu@email.com" className="w-full rounded-2xl border border-[#ded4d7] px-4 py-3.5 text-sm outline-none focus:border-[#e94b73] focus:ring-4 focus:ring-[#e94b73]/10" disabled={loading || sendingLink} /></label>
            <label className="block"><span className="mb-2 block text-sm font-bold text-[#51464a]">Palavra-passe</span><div className="relative"><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" placeholder="A tua palavra-passe" className="w-full rounded-2xl border border-[#ded4d7] px-4 py-3.5 pr-12 text-sm outline-none focus:border-[#e94b73] focus:ring-4 focus:ring-[#e94b73]/10" disabled={loading || sendingLink} /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[#8b7e83]" aria-label={showPassword ? "Ocultar palavra-passe" : "Mostrar palavra-passe"} disabled={loading || sendingLink}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
            {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700" role="alert">{error}</div>}
            {notice && <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-5 text-emerald-700" role="status">{notice}</div>}
            <button type="submit" disabled={loading || sendingLink} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#e94b73] px-6 py-3.5 font-bold text-white shadow-lg shadow-[#e94b73]/20 hover:bg-[#d93d65] disabled:opacity-60">{loading ? <Loader2 size={18} className="animate-spin" /> : <LogIn size={18} />}{loading ? "A entrar..." : "Entrar"}</button>
          </form>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={handleMagicLink} disabled={loading || sendingLink} className="inline-flex items-center justify-center gap-2 rounded-full border border-[#e7dadd] px-4 py-3 text-sm font-bold text-[#5f5257] hover:border-[#e94b73] hover:text-[#e94b73] disabled:opacity-60"><Mail size={16} /> Entrar por e-mail</button>
            <button type="button" onClick={handleForgotPassword} disabled={loading || sendingLink} className="rounded-full border border-transparent px-4 py-3 text-sm font-bold text-[#e94b73] hover:underline disabled:opacity-60">Esqueci a palavra-passe</button>
          </div>
          <div className="mt-7 border-t border-[#eee5e7] pt-6 text-center text-sm text-[#766b6f]">Ainda não tens uma conta? <Link to="/criar-conta" className="font-bold text-[#e94b73] hover:underline">Criar conta</Link></div>
        </section>
      </div>
    </main>
  );
}
