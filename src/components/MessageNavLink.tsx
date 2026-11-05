import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export function MessageNavLink({ active = false, compact = false }: { active?: boolean; compact?: boolean }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data, error } = await (supabase as any).rpc("unread_message_count");
      if (alive && !error) setCount(Number(data) || 0);
    };
    void refresh();
    const channel = supabase.channel("unread-message-badge")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => { void refresh(); })
      .subscribe();
    const onFocus = () => { void refresh(); };
    window.addEventListener("focus", onFocus);
    return () => { alive = false; window.removeEventListener("focus", onFocus); void supabase.removeChannel(channel); };
  }, []);
  return <Link to="/mensagens" className={`relative ${compact ? "inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px]" : "flex flex-col items-center gap-1 py-1"} ${active ? "text-[#c83f62]" : "text-[#766b6f]"}`}>
    <span className="relative"><MessageCircle size={compact ? 17 : 20}/>{count > 0 && <span className="absolute -right-2 -top-2 flex min-h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#d94d70] px-1 text-[9px] font-black leading-none text-white">{count > 99 ? "99+" : count}</span>}</span>
    <span className={compact ? "font-bold" : `text-[10px] ${active ? "font-black" : "font-bold"}`}>Mensagens</span>
  </Link>;
}
