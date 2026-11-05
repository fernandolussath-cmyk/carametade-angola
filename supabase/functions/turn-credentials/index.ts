import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Método não permitido" }, 405);

  const authorization = req.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const turnKeyId = Deno.env.get("CLOUDFLARE_TURN_KEY_ID");
  const turnApiToken = Deno.env.get("CLOUDFLARE_TURN_API_TOKEN");

  if (!authorization || !supabaseUrl || !anonKey || !serviceKey) {
    return reply({ error: "Sessão inválida ou configuração Supabase incompleta." }, 401);
  }
  if (!turnKeyId || !turnApiToken) {
    return reply({ error: "TURN ainda não configurado no servidor." }, 503);
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return reply({ error: "Sessão inválida." }, 401);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: isPro, error: planError } = await admin.rpc("carametade_is_pro", {
    _uid: userData.user.id,
  });
  if (planError || isPro !== true) return reply({ error: "Plano Pro necessário para chamadas." }, 403);

  const turnResponse = await fetch(
    `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(turnKeyId)}/credentials/generate-ice-servers`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${turnApiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ttl: 86400 }),
    },
  );

  if (!turnResponse.ok) {
    const detail = await turnResponse.text();
    console.error("Cloudflare TURN credential error", turnResponse.status, detail);
    return reply({ error: "Não foi possível obter credenciais de ligação segura." }, 502);
  }

  const result = await turnResponse.json();
  if (!Array.isArray(result.iceServers) || result.iceServers.length === 0) {
    return reply({ error: "O serviço TURN não devolveu servidores ICE válidos." }, 502);
  }

  return reply({ iceServers: result.iceServers, expiresIn: 86400 });
});
