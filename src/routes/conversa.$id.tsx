import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Send, Mic, Square, ImagePlus, Phone, Video, PhoneOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { canSend, getQuota, quotaLabel, sendMessage, type Quota } from "@/lib/social";

export const Route = createFileRoute("/conversa/$id")({
  head: () => ({ meta: [{ title: "Conversa · Carametade" }, { name: "description", content: "A tua conversa na Carametade." }] }),
  component: ConversationPage,
});
type Msg = { id: string; sender_id: string; body: string; created_at: string; message_type?: "text" | "voice" | "photo"; media_path?: string | null; media_duration_seconds?: number | null; media_url?: string | null };
type MediaQuota = { pro: boolean; voice_used: number; photo_used: number; voice_limit: number | null; photo_limit: number | null };
type CallRow = { id: string; conversation_id: string; caller_id: string; callee_id: string; call_type: "audio" | "video"; status: string };
const db = supabase as any;
const ICE = [{ urls: "stun:stun.cloudflare.com:3478" }, { urls: "stun:stun.l.google.com:19302" }];

function ConversationPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [me, setMe] = useState<string | null>(null);
  const [partner, setPartner] = useState<{ id: string; name: string } | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [mediaQuota, setMediaQuota] = useState<MediaQuota | null>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [limitHit, setLimitHit] = useState(false);
  const [recording, setRecording] = useState(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [incomingCall, setIncomingCall] = useState<CallRow | null>(null);
  const [activeCall, setActiveCall] = useState<CallRow | null>(null);
  const [callStatus, setCallStatus] = useState("");
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [muted, setMuted] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const recordStream = useRef<MediaStream | null>(null);
  const reservation = useRef<string | null>(null);
  const pc = useRef<RTCPeerConnection | null>(null);
  const localStream = useRef<MediaStream | null>(null);
  const signalChannel = useRef<any>(null);
  const queuedIce = useRef<RTCIceCandidateInit[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  const refreshQuotas = useCallback(async () => {
    const [q, mq] = await Promise.all([
      getQuota().catch(() => null),
      db.rpc("conversation_media_quota").then(({ data, error: e }: any) => e ? null : data as MediaQuota),
    ]);
    if (q) { setQuota(q); setLimitHit(!canSend(q)); }
    if (mq) setMediaQuota(mq);
  }, []);

  const signedMessage = useCallback(async (row: Msg): Promise<Msg> => {
    if (!row.media_path) return { ...row, message_type: row.message_type ?? "text" };
    const { data } = await db.storage.from("conversation-media").createSignedUrl(row.media_path, 3600);
    return { ...row, media_url: data?.signedUrl ?? null };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { await navigate({ to: "/entrar" }); return; }
      const uid = auth.user.id;
      const { data: conv, error: convError } = await db.from("conversations").select("id,user_a,user_b").eq("id", id).maybeSingle();
      if (!active) return;
      if (convError || !conv) { setError("Conversa não encontrada."); setLoading(false); return; }
      if (![conv.user_a, conv.user_b].includes(uid)) { setError("Não tens acesso a esta conversa."); setLoading(false); return; }
      setMe(uid);
      await db.rpc("mark_conversation_read", { _conversation_id: id });
      const other = conv.user_a === uid ? conv.user_b : conv.user_a;
      const [{ data: p }, { data: rows }, q, mq] = await Promise.all([
        db.from("profiles").select("id,name").eq("id", other).maybeSingle(),
        db.from("messages").select("id,sender_id,body,created_at,message_type,media_path,media_duration_seconds").eq("conversation_id", id).order("created_at", { ascending: true }).limit(500),
        getQuota().catch(() => null),
        db.rpc("conversation_media_quota").then(({ data, error: e }: any) => e ? null : data as MediaQuota),
      ]);
      if (!active) return;
      setPartner(p ?? null);
      const hydrated = await Promise.all(((rows ?? []) as Msg[]).map(signedMessage));
      if (!active) return;
      setMsgs(hydrated); setQuota(q); setMediaQuota(mq); setLimitHit(!!q && !canSend(q)); setLoading(false);
    })();
    const messagesChannel = supabase.channel(`conv-${id}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` }, async (payload) => {
      const row = await signedMessage(payload.new as Msg);
      setMsgs((x) => x.some((y) => y.id === row.id) ? x : [...x, row]);
      void db.rpc("mark_conversation_read", { _conversation_id: id });
      void refreshQuotas();
    }).subscribe();
    return () => { active = false; supabase.removeChannel(messagesChannel); };
  }, [id, navigate, signedMessage, refreshQuotas]);

  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [msgs.length]);

  useEffect(() => {
    if (!me) return;
    const ch = supabase.channel(`incoming-calls-${me}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "calls", filter: `callee_id=eq.${me}` }, (payload) => {
      const row = payload.new as CallRow;
      if (row.conversation_id === id && row.status === "ringing") setIncomingCall(row);
    }).on("postgres_changes", { event: "UPDATE", schema: "public", table: "calls", filter: `conversation_id=eq.${id}` }, (payload) => {
      const row = payload.new as CallRow;
      if (activeCall?.id === row.id && ["ended", "rejected", "missed"].includes(row.status)) {
        cleanupCall(); setCallStatus("Chamada terminada.");
      }
    }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [me, id, activeCall?.id]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || sending || !canSend(quota)) return;
    setSending(true); setError("");
    try {
      const row = await sendMessage(id, text);
      setMsgs((x) => x.some((y) => y.id === row.id) ? x : [...x, { ...row, message_type: "text" }]);
      setText("");
      setQuota((q) => q ? { ...q, used: q.used + 1 } : q);
      if (quota && !quota.pro && quota.used + 1 >= (quota.limit ?? 10)) setLimitHit(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "LIMITE_DIARIO") { setLimitHit(true); setQuota((q) => q ? { ...q, used: q.limit ?? 10 } : q); }
      else setError(msg || "Não foi possível enviar a mensagem.");
    } finally { setSending(false); }
  }

  async function uploadMedia(file: File, kind: "voice" | "photo", duration?: number) {
    setMediaBusy(true); setError("");
    let reservationId: string | null = null;
    let uploadedPath: string | null = null;
    try {
      const { data: slot, error: reserveError } = await db.rpc("reserve_conversation_media", { _conversation_id: id, _media_type: kind });
      if (reserveError) throw reserveError;
      reservationId = slot.reservation_id as string;
      const prefix = slot.storage_prefix as string;
      const extension = file.name.split(".").pop()?.toLowerCase() || (kind === "voice" ? "webm" : "jpg");
      const fileName = `${kind}-${Date.now()}.${extension}`;
      const path = `${prefix}/${fileName}`;
      const { error: uploadError } = await db.storage.from("conversation-media").upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      uploadedPath = path;
      const { data: row, error: completeError } = await db.rpc("complete_conversation_media", { _reservation_id: reservationId, _file_name: fileName, _duration_seconds: duration ?? null });
      if (completeError) throw completeError;
      const hydrated = await signedMessage(row as Msg);
      setMsgs((x) => x.some((m) => m.id === hydrated.id) ? x : [...x, hydrated]);
      await refreshQuotas();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Não foi possível enviar o ficheiro.";
      setError(msg.includes("LIMITE_VITALICIO") ? (kind === "voice" ? "Já utilizaste os 2 áudios gratuitos desta conta." : "Já utilizaste a fotografia gratuita desta conta.") : msg);
      if (uploadedPath) await db.storage.from("conversation-media").remove([uploadedPath]).catch(() => null);
      if (reservationId) await db.rpc("cancel_conversation_media", { _reservation_id: reservationId }).catch(() => null);
    } finally { setMediaBusy(false); }
  }

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || !("MediaRecorder" in window)) { setError("Este navegador não permite gravar áudio."); return; }
    try {
      const { data: slot, error: reserveError } = await db.rpc("reserve_conversation_media", { _conversation_id: id, _media_type: "voice" });
      if (reserveError) throw reserveError;
      reservation.current = slot.reservation_id;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordStream.current = stream;
      const mime = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"].find((x) => MediaRecorder.isTypeSupported(x));
      const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recorder.current = mr;
      const chunks: BlobPart[] = [];
      const started = Date.now();
      mr.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      mr.onerror = () => setError("Ocorreu um erro durante a gravação.");
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const seconds = Math.max(1, Math.round((Date.now() - started) / 1000));
        const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
        const ext = blob.type.includes("ogg") ? "ogg" : blob.type.includes("mp4") ? "m4a" : "webm";
        const file = new File([blob], `voice-${Date.now()}.${ext}`, { type: blob.type });
        const held = reservation.current;
        reservation.current = null;
        let uploadedPath: string | null = null;
        if (held) {
          // The upload helper creates its own reservation; use the already reserved slot below.
          setMediaBusy(true);
          try {
            const prefix = `${id}/${me}/${held}`;
            const fileName = `voice-${Date.now()}.${ext}`;
            uploadedPath = `${prefix}/${fileName}`;
            const { error: upErr } = await db.storage.from("conversation-media").upload(uploadedPath, file, { contentType: file.type, upsert: false });
            if (upErr) throw upErr;
            const { data: row, error: doneErr } = await db.rpc("complete_conversation_media", { _reservation_id: held, _file_name: fileName, _duration_seconds: seconds });
            if (doneErr) throw doneErr;
            const hydrated = await signedMessage(row as Msg);
            setMsgs((x) => [...x, hydrated]); await refreshQuotas();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Não foi possível enviar o áudio.");
            if (uploadedPath) await db.storage.from("conversation-media").remove([uploadedPath]).catch(() => null);
            await db.rpc("cancel_conversation_media", { _reservation_id: held }).catch(() => null);
          } finally { setMediaBusy(false); }
        }
      };
      mr.start(); setRecording(true); setError("");
    } catch (err) {
      if (reservation.current) { await db.rpc("cancel_conversation_media", { _reservation_id: reservation.current }); reservation.current = null; }
      setError(err instanceof Error ? err.message : "Não foi possível iniciar a gravação.");
    }
  }

  function stopRecording() {
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
    setRecording(false);
  }

  async function choosePhoto(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Escolhe uma imagem JPG, PNG ou WebP."); return; }
    if (file.size > 15 * 1024 * 1024) { setError("A fotografia não pode ultrapassar 15 MB."); return; }
    await uploadMedia(file, "photo");
    if (fileInput.current) fileInput.current.value = "";
  }

  function cleanupCall() {
    signalChannel.current?.unsubscribe?.(); signalChannel.current = null;
    pc.current?.close(); pc.current = null;
    localStream.current?.getTracks().forEach((t) => t.stop()); localStream.current = null;
    setRemoteStream(null); setActiveCall(null); setIncomingCall(null); setMuted(false);
  }

  async function attachCallSignals(call: CallRow, isCaller: boolean) {
    if (!me) return;
    const channel = supabase.channel(`call-signals-${call.id}-${me}`);
    signalChannel.current = channel;
    channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "call_signals", filter: `call_id=eq.${call.id}` }, async (payload) => {
      const signal = payload.new as any;
      if (signal.sender_id === me) return;
      try {
        if (signal.signal_type === "answer" && isCaller && pc.current && !pc.current.currentRemoteDescription) {
          await pc.current.setRemoteDescription(new RTCSessionDescription(signal.payload));
          for (const candidate of queuedIce.current) await pc.current.addIceCandidate(new RTCIceCandidate(candidate));
          queuedIce.current = [];
          setCallStatus("Chamada ligada.");
        } else if (signal.signal_type === "offer" && !isCaller) {
          // The callee reads the initial offer when accepting the call.
        } else if (signal.signal_type === "ice") {
          const candidate = signal.payload as RTCIceCandidateInit;
          if (pc.current?.remoteDescription) await pc.current.addIceCandidate(new RTCIceCandidate(candidate));
          else queuedIce.current.push(candidate);
        } else if (signal.signal_type === "hangup") {
          cleanupCall(); setCallStatus("A outra pessoa terminou a chamada.");
        }
      } catch { setCallStatus("Não foi possível estabelecer a ligação."); }
    }).subscribe();
  }

  async function setupPeer(call: CallRow, isCaller: boolean, kind: "audio" | "video") {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: kind === "video" });
    localStream.current = stream;
    const { data: turnData, error: turnError } = await supabase.functions.invoke("turn-credentials");
    const iceServers = !turnError && Array.isArray(turnData?.iceServers) && turnData.iceServers.length
      ? turnData.iceServers
      : ICE;
    const connection = new RTCPeerConnection({ iceServers });
    pc.current = connection;
    stream.getTracks().forEach((track) => connection.addTrack(track, stream));
    connection.ontrack = (event) => setRemoteStream(event.streams[0]);
    connection.onicecandidate = (event) => {
      if (event.candidate && me) void db.from("call_signals").insert({ call_id: call.id, sender_id: me, recipient_id: isCaller ? call.callee_id : call.caller_id, signal_type: "ice", payload: event.candidate.toJSON() });
    };
    await attachCallSignals(call, isCaller);
    if (isCaller) {
      const offer = await connection.createOffer(); await connection.setLocalDescription(offer);
      const { error: signalError } = await db.from("call_signals").insert({ call_id: call.id, sender_id: me, recipient_id: call.callee_id, signal_type: "offer", payload: offer });
      if (signalError) throw signalError;
    }
  }

  async function startCall(kind: "audio" | "video") {
    if (!mediaQuota?.pro) { setError("As chamadas estão disponíveis apenas no plano Pro."); return; }
    try {
      setCallStatus("A iniciar chamada…");
      const { data: call, error: callError } = await db.rpc("start_pro_call", { _conversation_id: id, _call_type: kind });
      if (callError) throw callError;
      setActiveCall(call as CallRow);
      await setupPeer(call as CallRow, true, kind);
      setCallStatus("A chamar…");
    } catch (err) { cleanupCall(); setCallStatus(""); setError(err instanceof Error ? err.message : "Não foi possível iniciar a chamada."); }
  }

  async function acceptCall() {
    if (!incomingCall) return;
    try {
      const { error: responseError } = await db.rpc("respond_pro_call", { _call_id: incomingCall.id, _action: "accepted" });
      if (responseError) throw responseError;
      setActiveCall(incomingCall); setIncomingCall(null); setCallStatus("A ligar…");
      await setupPeer(incomingCall, false, incomingCall.call_type);
      const { data: signals } = await db.from("call_signals").select("signal_type,payload").eq("call_id", incomingCall.id).eq("recipient_id", me).in("signal_type", ["offer","ice"]).order("created_at", { ascending: true });
      const offer = signals?.find((signal: any) => signal.signal_type === "offer");
      if (offer?.payload && pc.current && !pc.current.currentRemoteDescription) {
        await pc.current.setRemoteDescription(new RTCSessionDescription(offer.payload));
        for (const signal of (signals ?? []).filter((item: any) => item.signal_type === "ice")) await pc.current.addIceCandidate(new RTCIceCandidate(signal.payload));
        for (const candidate of queuedIce.current) await pc.current.addIceCandidate(new RTCIceCandidate(candidate));
        queuedIce.current = [];
        const answer = await pc.current.createAnswer(); await pc.current.setLocalDescription(answer);
        const { error: answerError } = await db.from("call_signals").insert({ call_id: incomingCall.id, sender_id: me, recipient_id: incomingCall.caller_id, signal_type: "answer", payload: answer });
        if (answerError) throw answerError;
      }
    } catch (err) { cleanupCall(); setError(err instanceof Error ? err.message : "Não foi possível atender a chamada."); }
  }

  async function endCall() {
    if (!activeCall || !me) return;
    const other = activeCall.caller_id === me ? activeCall.callee_id : activeCall.caller_id;
    await db.from("call_signals").insert({ call_id: activeCall.id, sender_id: me, recipient_id: other, signal_type: "hangup", payload: {} });
    await db.rpc("respond_pro_call", { _call_id: activeCall.id, _action: "ended" });
    cleanupCall(); setCallStatus("Chamada terminada.");
  }

  useEffect(() => () => {
    if (reservation.current) {
      const held = reservation.current;
      reservation.current = null;
      void db.rpc("cancel_conversation_media", { _reservation_id: held });
    }
    if (recorder.current && recorder.current.state !== "inactive") {
      recorder.current.onstop = null;
      recorder.current.stop();
    }
    recordStream.current?.getTracks().forEach((track) => track.stop());
    localStream.current?.getTracks().forEach((track) => track.stop());
    pc.current?.close();
  }, []);

  function toggleMute() {
    const track = localStream.current?.getAudioTracks()[0];
    if (track) { track.enabled = !track.enabled; setMuted(!track.enabled); }
  }

  if (loading) return <main className="flex min-h-screen items-center justify-center bg-[#f7f5f5] text-[#e94b73]"><Loader2 className="animate-spin" /></main>;
  return <main className="flex min-h-screen flex-col bg-[#f7f5f5] text-[#251d20]">
    <AppHeader current="mensagens" />
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/95 backdrop-blur"><div className="mx-auto flex h-[60px] max-w-2xl items-center gap-3 px-4"><Link to="/mensagens" className="rounded-full p-2 text-[#6f6267]" aria-label="Voltar"><ArrowLeft size={21} /></Link>{partner ? <Link to="/perfil" search={{ user: partner.id }} className="font-black">{partner.name}</Link> : <span className="font-black">Conversa</span>}<span className="ml-auto text-xs font-bold text-[#8b7e83]">{quotaLabel(quota)}</span></div></header>
    <div className="mx-auto w-full max-w-2xl flex-1 space-y-2 px-3 py-4">
      {msgs.length === 0 && <p className="py-10 text-center text-sm text-[#8b7e83]">Deu Match! Diz olá.</p>}
      {msgs.map((m) => <div key={m.id} className={`flex ${m.sender_id === me ? "justify-end" : "justify-start"}`}><div className={`max-w-[84%] rounded-2xl px-4 py-3 text-sm ${m.sender_id === me ? "bg-[#e94b73] text-white" : "bg-white"}`}>
        {(m.message_type ?? "text") === "text" && <p className="whitespace-pre-wrap">{m.body}</p>}
        {m.message_type === "voice" && (m.media_url ? <div className="min-w-[220px]"><p className="mb-1 text-xs font-bold">Mensagem de voz · {m.media_duration_seconds ?? 0}s</p><audio controls src={m.media_url} className="max-w-full" /></div> : <p>Áudio indisponível</p>)}
        {m.message_type === "photo" && (m.media_url ? <a href={m.media_url} target="_blank" rel="noreferrer"><img src={m.media_url} alt="Fotografia enviada" className="max-h-80 max-w-full rounded-xl object-contain" /></a> : <p>Fotografia indisponível</p>)}
      </div></div>)}
      <div ref={end} />
    </div>

    <div className="sticky bottom-0 border-t border-black/5 bg-white"><div className="mx-auto max-w-2xl px-3 py-3">
      {error && <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {callStatus && <p className="mb-2 rounded-xl bg-[#fff0f3] px-3 py-2 text-sm font-semibold text-[#c83d60]">{callStatus}</p>}
      {mediaQuota && <p className="mb-2 text-center text-[11px] text-[#8b7e83]">{mediaQuota.pro ? "Pro: áudios e fotografias ilimitados" : `Áudios: ${mediaQuota.voice_used}/2 · Fotografias: ${mediaQuota.photo_used}/1 (limites vitalícios)`}</p>}
      {incomingCall && <div className="mb-3 flex items-center justify-between rounded-2xl bg-[#fff0f3] p-3"><div><p className="font-bold">Chamada de {partner?.name ?? "utilizador"}</p><p className="text-xs text-[#8b7e83]">{incomingCall.call_type === "video" ? "Videochamada" : "Chamada de voz"}</p></div><div className="flex gap-2"><button onClick={acceptCall} className="rounded-full bg-[#e94b73] px-4 py-2 text-xs font-bold text-white">Atender</button><button onClick={async () => { await db.rpc("respond_pro_call", { _call_id: incomingCall.id, _action: "rejected" }); setIncomingCall(null); }} className="rounded-full bg-[#eee] px-4 py-2 text-xs font-bold">Recusar</button></div></div>}
      {activeCall && <div className="mb-3 rounded-2xl bg-[#261d21] p-3 text-white"><div className="flex items-center justify-between"><p className="text-sm font-bold">{activeCall.call_type === "video" ? "Videochamada" : "Chamada de voz"} · {partner?.name}</p><div className="flex gap-2"><button onClick={toggleMute} className="rounded-full bg-white/15 px-3 py-2 text-xs">{muted ? "Activar microfone" : "Silenciar"}</button><button onClick={endCall} className="rounded-full bg-red-500 p-2" aria-label="Terminar chamada"><PhoneOff size={16} /></button></div></div>{activeCall.call_type === "video" ? <div className="mt-3 grid grid-cols-2 gap-2"><video autoPlay playsInline ref={(el) => { if (el && remoteStream) el.srcObject = remoteStream; }} className="aspect-video w-full rounded-lg bg-black" /><video autoPlay muted playsInline ref={(el) => { if (el && localStream.current) el.srcObject = localStream.current; }} className="aspect-video w-full rounded-lg bg-black" /></div> : <audio autoPlay ref={(el) => { if (el && remoteStream) el.srcObject = remoteStream; }} />}<p className="mt-2 text-xs text-white/65">{callStatus}</p></div>}
      {limitHit ? <div className="rounded-2xl bg-[#fff0f3] p-4 text-sm"><p className="font-black text-[#d43f64]">Atingiste o limite de 10 mensagens de hoje.</p><p className="mt-1 text-[#5f5559]">O contador reinicia à meia-noite (hora de Luanda). Com o Pro tens mensagens ilimitadas.</p><Link to="/" hash="pro" className="mt-3 inline-flex rounded-full bg-[#e94b73] px-4 py-2 text-xs font-black text-white">Conhecer o Pro</Link></div>
      : <form onSubmit={submit} className="flex gap-2"><input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Escreve uma mensagem..." className="min-w-0 flex-1 rounded-full border border-[#ddd2d6] px-4 py-2.5 text-sm outline-none focus:border-[#e94b73]" /><button disabled={!text.trim() || sending || mediaBusy} className="rounded-full bg-[#e94b73] px-4 text-white disabled:opacity-50" aria-label="Enviar">{sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}</button></form>}
      <div className="mt-2 flex items-center justify-between gap-2"><div className="flex gap-2"><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => void choosePhoto(e.target.files?.[0])} /><button disabled={mediaBusy || recording || (!mediaQuota?.pro && (mediaQuota?.photo_used ?? 0) >= 1)} onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-1 rounded-full border border-[#eadfe2] px-3 py-2 text-xs font-bold text-[#6f6267] disabled:opacity-40"><ImagePlus size={15} /> Foto</button><button disabled={mediaBusy || (!recording && !mediaQuota?.pro && (mediaQuota?.voice_used ?? 0) >= 2)} onClick={() => recording ? stopRecording() : void startRecording()} className={`inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-bold ${recording ? "bg-red-500 text-white" : "border border-[#eadfe2] text-[#6f6267]"} disabled:opacity-40`}>{recording ? <Square size={14} /> : <Mic size={15} />}{recording ? "Parar áudio" : "Gravar áudio"}</button></div><div className="flex gap-2"><button disabled={!!activeCall || !mediaQuota?.pro} title="Chamada de voz Pro" onClick={() => void startCall("audio")} className="rounded-full border border-[#eadfe2] p-2 text-[#6f6267] disabled:opacity-30"><Phone size={16} /></button><button disabled={!!activeCall || !mediaQuota?.pro} title="Videochamada Pro" onClick={() => void startCall("video")} className="rounded-full border border-[#eadfe2] p-2 text-[#6f6267] disabled:opacity-30"><Video size={16} /></button></div></div>
      {mediaBusy && <p className="mt-2 text-center text-xs text-[#8b7e83]"><Loader2 className="mr-1 inline animate-spin" size={12} /> A processar ficheiro…</p>}
    </div></div>
  </main>;
}
