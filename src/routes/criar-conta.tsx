import { useMemo, useState, type FormEvent } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, Heart, Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/criar-conta")({
  component: CreateAccount,
});

const provinces = [
  "Bengo", "Benguela", "Bié", "Cabinda", "Cuando Cubango", "Cuanza Norte",
  "Cuanza Sul", "Cunene", "Huambo", "Huíla", "Icolo e Bengo", "Luanda",
  "Lunda Norte", "Lunda Sul", "Malanje", "Moxico", "Moxico Leste", "Namibe",
  "Uíge", "Zaire",
];

const genders = [
  { value: "feminino", label: "Feminino" },
  { value: "masculino", label: "Masculino" },
  { value: "outro", label: "Outro" },
] as const;

function calculateAge(date: string) {
  const birth = new Date(`${date}T00:00:00`);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

function CreateAccount() {
  const navigate = useNavigate({ from: "/criar-conta" });
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<"feminino" | "masculino" | "outro">("feminino");
  const [province, setProvince] = useState("Luanda");
  const [municipality, setMunicipality] = useState("Luanda");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const age = useMemo(() => (birthDate ? calculateAge(birthDate) : null), [birthDate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedMunicipality = municipality.trim();

    if (trimmedName.length < 2) return setError("Indica o teu nome.");
    if (!birthDate || age === null) return setError("Indica a tua data de nascimento.");
    if (age < 18) return setError("O Carametade é exclusivo para maiores de 18 anos.");
    if (age > 100) return setError("Confirma a tua data de nascimento.");
    if (!trimmedMunicipality) return setError("Indica o teu município.");
    if (!trimmedEmail || !/^\S+@\S+\.\S+$/.test(trimmedEmail)) return setError("Indica um e-mail válido.");
    if (password.length < 8) return setError("A palavra-passe deve ter pelo menos 8 caracteres.");
    if (password !== confirmPassword) return setError("As palavras-passe não coincidem.");
    if (!acceptedTerms) return setError("Aceita os Termos e a Política de Privacidade para continuar.");

    setLoading(true);

    const { data, error: signupError } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/criar-conta`,
        data: {
          name: trimmedName,
          birth_date: birthDate,
          gender,
          province,
          municipality: trimmedMunicipality,
        },
      },
    });

    if (signupError) {
      setLoading(false);
      setError(signupError.message || "Não foi possível criar a conta. Tenta novamente.");
      return;
    }

    setLoading(false);

    if (data.session) {
      await navigate({ to: "/" });
      return;
    }

    setSuccess(true);
  }

  if (success) {
    return (
      <main className="min-h-screen bg-[#fffaf8] px-5 py-10 text-[#251d20]">
        <div className="mx-auto flex min-h-[85vh] max-w-lg items-center justify-center">
          <section className="w-full rounded-[30px] border border-[#eadfe2] bg-white p-7 text-center shadow-[0_20px_70px_rgba(81,50,60,0.12)] sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#fff0f3] text-[#e94b73]"><Heart size={28} fill="currentColor" /></div>
            <h1 className="mt-6 text-3xl font-black tracking-tight">Conta criada! ❤️</h1>
            <p className="mt-3 leading-7 text-[#6f6267]">Enviámos uma mensagem de confirmação para <strong>{email}</strong>. Confirma o teu e-mail para concluir o registo.</p>
            <Link to="/" className="mt-7 inline-flex w-full items-center justify-center rounded-full bg-[#e94b73] px-5 py-3.5 font-bold text-white transition hover:bg-[#d93d65]">Voltar ao Carametade</Link>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fffaf8] px-5 py-6 text-[#251d20] sm:py-10">
      <div className="mx-auto grid max-w-6xl items-start gap-7 lg:grid-cols-[.82fr_1.18fr] lg:gap-10">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-[#65595e] transition hover:text-[#e94b73] lg:col-span-2"><ArrowLeft size={17} /> Voltar</Link>

        <aside className="rounded-[30px] bg-[#30232a] p-7 text-white shadow-xl shadow-[#39232c]/10 sm:p-9 lg:sticky lg:top-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-extrabold uppercase tracking-widest text-[#f5b9c8]"><Heart size={13} fill="currentColor"/> Carametade Angola</span>
          <h1 className="mt-8 text-4xl font-black leading-[1.05] tracking-[-.05em] sm:text-5xl">Uma nova ligação pode começar aqui.</h1>
          <p className="mt-5 text-sm leading-7 text-white/70">Cria o teu perfil, descobre pessoas de Angola e começa a conhecer alguém ao teu ritmo.</p>
          <div className="mt-9 space-y-4">
            <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 shrink-0 text-[#f3a9bb]" size={19}/><div><p className="text-sm font-extrabold">Um espaço para adultos</p><p className="mt-1 text-xs leading-5 text-white/60">Registo exclusivo para maiores de 18 anos.</p></div></div>
            <div className="flex items-start gap-3"><Heart className="mt-0.5 shrink-0 text-[#f3a9bb]" size={19}/><div><p className="text-sm font-extrabold">Conhecer sem pressão</p><p className="mt-1 text-xs leading-5 text-white/60">Amizade, conversa e possibilidade de uma relação.</p></div></div>
            <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 shrink-0 text-[#f3a9bb]" size={19}/><div><p className="text-sm font-extrabold">Privacidade e respeito</p><p className="mt-1 text-xs leading-5 text-white/60">Controla as tuas interacções e protege os teus dados.</p></div></div>
          </div>
          <p className="mt-10 border-t border-white/10 pt-5 text-xs leading-5 text-white/45">Não prometemos encontrar a pessoa perfeita. Criamos um espaço para que possas conhecer pessoas reais.</p>
        </aside>
        <div className="mt-0 rounded-[30px] border border-[#eadfe2] bg-white p-6 shadow-[0_20px_70px_rgba(81,50,60,0.10)] sm:p-9">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e94b73] text-white"><Heart size={20} fill="currentColor" /></span>
            <div><p className="text-lg font-black">Carametade</p><p className="text-xs text-[#817478]">Cria a tua conta</p></div>
          </div>

          <div className="mt-8">
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Vamos começar por ti.</h1>
            <p className="mt-2 text-[#74686d]">Cria o teu perfil para começares a conhecer pessoas em Angola.</p>
          </div>

          {error && <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold">Nome</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required placeholder="Como te chamam?" className="h-12 w-full rounded-2xl border border-[#ded4d7] bg-white px-4 outline-none transition focus:border-[#e94b73] focus:ring-4 focus:ring-[#e94b73]/10" /></label>
              <label className="block"><span className="mb-2 block text-sm font-bold">Data de nascimento</span><input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} required className="h-12 w-full rounded-2xl border border-[#ded4d7] bg-white px-4 outline-none transition focus:border-[#e94b73] focus:ring-4 focus:ring-[#e94b73]/10" />{age !== null && <span className={`mt-1.5 block text-xs ${age < 18 ? "text-red-600" : "text-[#817478]"}`}>{age < 18 ? "Precisas de ter 18 anos ou mais." : `${age} anos`}</span>}</label>
              <label className="block"><span className="mb-2 block text-sm font-bold">Género</span><select value={gender} onChange={(e) => setGender(e.target.value as typeof gender)} className="h-12 w-full rounded-2xl border border-[#ded4d7] bg-white px-4 outline-none transition focus:border-[#e94b73] focus:ring-4 focus:ring-[#e94b73]/10">{genders.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
              <label className="block"><span className="mb-2 block text-sm font-bold">Província</span><select value={province} onChange={(e) => setProvince(e.target.value)} className="h-12 w-full rounded-2xl border border-[#ded4d7] bg-white px-4 outline-none transition focus:border-[#e94b73] focus:ring-4 focus:ring-[#e94b73]/10">{provinces.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="block"><span className="mb-2 block text-sm font-bold">Município</span><input value={municipality} onChange={(e) => setMunicipality(e.target.value)} required placeholder="Ex.: Luanda" className="h-12 w-full rounded-2xl border border-[#ded4d7] bg-white px-4 outline-none transition focus:border-[#e94b73] focus:ring-4 focus:ring-[#e94b73]/10" /></label>
              <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold">E-mail</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required placeholder="o-teu-email@exemplo.com" className="h-12 w-full rounded-2xl border border-[#ded4d7] bg-white px-4 outline-none transition focus:border-[#e94b73] focus:ring-4 focus:ring-[#e94b73]/10" /></label>
              <label className="block"><span className="mb-2 block text-sm font-bold">Palavra-passe</span><div className="relative"><input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required minLength={8} placeholder="Mínimo 8 caracteres" className="h-12 w-full rounded-2xl border border-[#ded4d7] bg-white px-4 pr-12 outline-none transition focus:border-[#e94b73] focus:ring-4 focus:ring-[#e94b73]/10" /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Ocultar palavra-passe" : "Mostrar palavra-passe"} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#817478]">{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div></label>
              <label className="block"><span className="mb-2 block text-sm font-bold">Confirmar palavra-passe</span><div className="relative"><input type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" required minLength={8} placeholder="Repete a palavra-passe" className="h-12 w-full rounded-2xl border border-[#ded4d7] bg-white px-4 pr-12 outline-none transition focus:border-[#e94b73] focus:ring-4 focus:ring-[#e94b73]/10" /><button type="button" onClick={() => setShowConfirmPassword((value) => !value)} aria-label={showConfirmPassword ? "Ocultar confirmação" : "Mostrar confirmação"} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#817478]">{showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div></label>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-[#fffaf8] p-4 text-sm leading-6 text-[#665b5f]"><input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-1 h-4 w-4 accent-[#e94b73]" /><span>Tenho 18 anos ou mais e aceito os Termos de Uso e a Política de Privacidade do Carametade.</span></label>

            <button type="submit" disabled={loading} className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#e94b73] px-5 py-3.5 font-extrabold text-white shadow-lg shadow-[#e94b73]/20 transition hover:bg-[#d93d65] disabled:cursor-not-allowed disabled:opacity-60">{loading ? <><Loader2 size={18} className="animate-spin" /> A criar a tua conta...</> : "Criar a minha conta"}</button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#817478]"><ShieldCheck size={15} className="text-[#e94b73]" /> Os teus dados são tratados com privacidade.</div>
        </div>
      </div>
    </main>
  );
}
