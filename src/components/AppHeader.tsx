import { Link } from "@tanstack/react-router";
import { Bell, Compass, Heart, Home, Users, UserRound } from "lucide-react";
import { MessageNavLink } from "@/components/MessageNavLink";

type Section = "feed" | "descobrir" | "amigos" | "mensagens" | "perfil" | "notificacoes";

const links = [
  { to: "/feed", label: "Início", icon: Home, key: "feed" },
  { to: "/descobrir", label: "Descobrir", icon: Compass, key: "descobrir" },
  { to: "/amigos", label: "Amigos", icon: Users, key: "amigos" },
  { to: "/mensagens", label: "Mensagens", icon: Heart, key: "mensagens" },
  { to: "/notificacoes", label: "Notificações", icon: Bell, key: "notificacoes" },
  { to: "/perfil", label: "O meu perfil", icon: UserRound, key: "perfil" },
] as const;

export function AppHeader({ current }: { current: Section }) {
  return (
    <header className="sticky top-0 z-40 hidden border-b border-[#eee1e5] bg-white/95 shadow-[0_3px_18px_rgba(61,34,44,.035)] backdrop-blur-xl sm:block">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-8">
        <Link to="/feed" className="flex shrink-0 items-center gap-2.5 text-[#30232a]">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d94d70] text-white"><Heart size={19} fill="currentColor"/></span>
          <span className="text-[21px] font-black tracking-[-.05em]">carametade<span className="text-[#d94d70]">.</span></span>
        </Link>
        <nav className="flex items-center gap-1">
          {links.map(({to,label,icon:Icon,key}) => key === "mensagens" ? (
            <MessageNavLink key={key} active={current === key} compact />
          ) : (
            <Link key={key} to={to} className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-bold transition ${current === key ? "bg-[#fff0f3] text-[#c83f62]" : "text-[#76666d] hover:bg-[#faf3f5] hover:text-[#c83f62]"}`}>
              <Icon size={17}/>{label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
