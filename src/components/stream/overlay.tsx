import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Crown,
  ShieldCheck,
  Star,
  Diamond,
  MessageSquare,
  Flame,
  Trophy,
  Pin,
  Sparkles,
  Users,
  Target,
  Gem,
  Gift,
  Heart,
  Smile,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import emblem from "@/assets/stream-emblem.asset.json";
import {
  progress,
  highlightLabels,
  type HighlightKind,
  canShowAlert,
  visibleMessages,
  chatReaction,
  type StreamReaction,
  type Settings,
  type Message,
} from "@/lib/stream/model";
import { useChat } from "@/lib/stream/use-chat";
import { useOverlayEvents } from "@/lib/stream/use-events";
import { ReactionLayer } from "./reaction-layer";
import { emoteUrl, playSound, runEffect } from "@/lib/stream/fx";
import { useHighlights } from "@/lib/stream/use-highlights";
const highlightIcons: Record<HighlightKind, typeof Gem> = { topBits: Gem, topSubs: Gift, lastSub: Star, lastBits: Diamond, topChatter: MessageSquare, topEmote: Smile };
const roles = {
  vip: { icon: Diamond, label: "VIP" },
  sub: { icon: Star, label: "SUB" },
  mod: { icon: ShieldCheck, label: "MOD" },
  streamer: { icon: Crown, label: "STREAMER" },
  viewer: { icon: MessageSquare, label: "" },
};
export function Overlay({
  settings: s,
  layout = "horizontal",
  showBrand = true,
  preview = false,
  paused = false,
  onPin,
  overlayId,
  incomingEvents = [],
}: {
  settings: Settings;
  layout?: "vertical" | "horizontal";
  showBrand?: boolean;
  preview?: boolean;
  paused?: boolean;
  onPin?: (message: Message) => void;
  overlayId?: string;
  incomingEvents?: StreamReaction[];
}) {
  const [donor, setDonor] = useState(0);
  const [reminder, setReminder] = useState(false);
  const [welcome, setWelcome] = useState("");
  const chatList = useRef<HTMLDivElement>(null);
  const lastAlert = useRef(0);
  const seenUsers = useRef(new Set<string>());
  const seenReactions = useRef(new Set<string>());
  const lastGG = useRef(0);
  const [queue, setQueue] = useState<StreamReaction[]>([]);
  const [reaction, setReaction] = useState<StreamReaction | null>(null);
  const publicEvents = useOverlayEvents(preview ? undefined : overlayId);
  const { messages, status } = useChat(s.channel, s.twitch);
  const highlights = useHighlights(overlayId, preview, s.twitch, messages, incomingEvents);
  useEffect(() => {
    if (!s.reactions) { setQueue([]); setReaction(null); return; }
    const last = messages.at(-1);
    const fromChat = s.twitch && last ? chatReaction(last) : null;
    const candidates = [...incomingEvents, ...publicEvents, ...(fromChat && (fromChat.kind !== "bits" || !overlayId) ? [fromChat] : [])];
    const next: StreamReaction[] = [];
    for (const event of candidates) {
      if (seenReactions.current.has(event.id)) continue;
      seenReactions.current.add(event.id);
      if (event.kind === "gg" && !event.test) {
        if (Date.now() - lastGG.current < 3000) continue;
        lastGG.current = Date.now();
      }
      next.push(event);
    }
    if (seenReactions.current.size > 500) seenReactions.current = new Set([...seenReactions.current].slice(-100));
    if (next.length) setQueue(previous => [...previous, ...next].slice(-20));
  }, [messages, s.twitch, s.reactions, incomingEvents, publicEvents, overlayId]);
  useEffect(() => {
    if (reaction || !queue.length) return;
    const next = queue[0];
    if (!next) return;
    setReaction(next);
    setQueue(previous => previous.slice(1));
  }, [queue, reaction]);
  useEffect(() => {
    if (!reaction) return;
    const timer = setTimeout(() => setReaction(null), reaction.kind === "hype" ? 8500 : 6000);
    return () => clearTimeout(timer);
  }, [reaction]);
  useEffect(() => {
    if (chatList.current) chatList.current.scrollTop = chatList.current.scrollHeight;
  }, [messages, s.maxMessages, s.density]);
  useEffect(() => {
    if (paused || s.donorPaused) return;
    const t = setInterval(() => setDonor((i) => i + 1), s.rotation * 1000);
    return () => clearInterval(t);
  }, [s.rotation, paused, s.donorPaused]);
  useEffect(() => {
    if (!s.reminders) return;
    let hide: ReturnType<typeof setTimeout>;
    const t = setInterval(
      () => {
        if (!canShowAlert(Date.now(), lastAlert.current, s.alertSeconds)) return;
        lastAlert.current = Date.now();
        setReminder(true);
        hide = setTimeout(() => setReminder(false), 5000);
      },
      Math.max(1, s.reminderMinutes) * 60000,
    );
    return () => {
      clearInterval(t);
      clearTimeout(hide);
      setReminder(false);
    };
  }, [s.reminders, s.reminderMinutes, s.alertSeconds]);
  useEffect(() => {
    if (!s.welcome || !s.twitch) return;
    const last = messages.at(-1);
    if (!last) return;
    if (seenUsers.current.has(last.name)) return;
    seenUsers.current.add(last.name);
    if (!canShowAlert(Date.now(), lastAlert.current, s.alertSeconds)) return;
    lastAlert.current = Date.now();
    setWelcome(`${s.welcomeText} ${last.name}`);
    const t = setTimeout(() => setWelcome(""), Math.max(5, s.alertSeconds) * 1000);
    return () => clearTimeout(t);
  }, [messages, s.welcome, s.twitch, s.welcomeText, s.alertSeconds]);
  const [ann, setAnn] = useState(0);
  const notes = s.announcements.split("\n").map(x => x.trim()).filter(Boolean);
  useEffect(() => {
    if (!s.announceOn || notes.length < 2) return;
    const t = setInterval(() => setAnn(i => i + 1), Math.max(3, s.rotation) * 1000);
    return () => clearInterval(t);
  }, [s.announceOn, s.rotation, notes.length]);
  const emoteCd = useRef<Record<number, number>>({});
  const lastMsg = useRef("");
  useEffect(() => {
    if (!reaction || !s.sounds) return;
    const c = s.reactionFx[reaction.kind];
    if (!c) return;
    playSound(c.sound, s.soundVolume);
    runEffect(c.fx, { from: chatList.current?.getBoundingClientRect() });
  }, [reaction]);
  useEffect(() => {
    const m = messages.at(-1);
    if (!m || m.id === lastMsg.current || !s.sounds) return;
    lastMsg.current = m.id;
    const words = m.text.split(/\s+/);
    s.emoteSlots.forEach((slot, i) => {
      if (!slot.name || !words.includes(slot.name)) return;
      const now = Date.now();
      if (now - (emoteCd.current[i] ?? 0) < s.emoteCooldown * 1000) return;
      emoteCd.current[i] = now;
      const id = m.emotes?.find(e => e.name === slot.name)?.id;
      playSound(slot.sound, s.soundVolume);
      runEffect(slot.fx, { from: chatList.current?.getBoundingClientRect(), img: id ? emoteUrl(id) : undefined });
    });
  }, [messages]);
  const keys = [s.donors && highlights.length > 0 && "d", s.goal && "g", s.question && "q", s.announceOn && notes.length > 0 && "a"].filter(Boolean);
  const only = s.rotatePanels && keys.length > 1 ? keys[donor % keys.length] : null;
  const showP = (k: string) => !only || only === k;
  const hIndex = highlights.length ? donor % highlights.length : 0;
  const h = highlights[hIndex];
  const list = visibleMessages(messages, s);
  const vars = {
    "--overlay-width": `${layout === "vertical" ? 380 : 680}px`,
    "--overlay-height": `${layout === "vertical" ? 760 : 430}px`,
    "--overlay-opacity": `${s.opacity}%`,
    "--overlay-font": `${s.fontSize}px`,
    "--frame": s.frameMode === "none" ? "transparent" : s.frameColor,
    "--goal-progress": `${progress(s.goalCurrent, s.goalTarget)}%`,
  } as CSSProperties;
  return (
    <div
      className={`stream-overlay layout-${layout} ${!showBrand ? "hide-brand" : ""} ${s.frameMode !== "default" ? "custom-frame" : ""} ${preview ? "is-preview" : ""} ${s.density} ${s.animations ? "animated" : ""} ${s.color}`}
      style={vars}
    >
      <ReactionLayer reaction={reaction} animate={s.animations} />
      <i className="overlay-sheen" aria-hidden="true" />
      {showBrand && <header className="overlay-brand">
        <img src={emblem.url} alt="Emblema del canal" />
        <div>
          <strong>{s.channel}</strong>
          <span>LA COMUNIDAD NO PARA</span>
        </div>
        <Flame size={20} />
      </header>}
      <div className="overlay-side">
      {s.announceOn && notes.length > 0 && showP("a") && <section className="announce-banner" aria-live="polite"><p key={ann % notes.length}>{notes[ann % notes.length]}</p></section>}
      {s.donors && h && showP("d") && (
        <section className="highlight-banner" aria-live="polite">
          <div className="overline">
            <Trophy size={15} /> DESTACADOS DEL MES {!overlayId && <span className="demo-mini">DEMO</span>}
          </div>
          {(() => { const Icon = highlightIcons[h.kind]; return (
          <div className={`highlight-card highlight-${h.kind}`} key={`${h.kind}-${hIndex}`}>
            <div className="highlight-icon">{h.kind === "topEmote" && h.emoteId ? <img src={`https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(h.emoteId)}/default/dark/2.0`} alt={h.name} /> : <Icon size={24} />}</div>
            <div>
              <span>{highlightLabels[h.kind]}</span>
              <strong>{h.name}</strong>
            </div>
            {s.showAmounts && h.value > 0 && h.kind !== "lastSub" && (
              <b>{h.value.toLocaleString("es")}<small>{h.kind.includes("Bits") ? " bits" : h.kind === "topSubs" ? " subs" : h.kind === "topChatter" ? " msgs" : " usos"}</small></b>
            )}
            {h.kind === "lastSub" && <Heart className="highlight-heart" size={20} />}
          </div>); })()}
          <div className="rotation-dots">
            {highlights.map((v, i) => (
              <i key={v.kind} className={i === hIndex ? "active" : ""} />
            ))}
          </div>
        </section>
      )}
      {s.goal && showP("g") && (
        <section className="overlay-goal">
          <div>
            <span>
              <Target size={13} /> META DE COMUNIDAD
            </span>
            <small>{s.goalManual ? "MANUAL" : "DEMO · MANUAL"}</small>
          </div>
          <p>{s.goalText}</p>
          <div className="goal-track">
            <i />
          </div>
          <footer>
            <strong>
              {s.goalCurrent.toLocaleString("es")}{" "}
              <span>/ {s.goalTarget.toLocaleString("es")}</span>
            </strong>
            <b>{Math.round(progress(s.goalCurrent, s.goalTarget))}%</b>
          </footer>
        </section>
      )}
      {s.question && showP("q") && (
        <section className="overlay-question">
          <div className="overline">
            <Sparkles size={13} /> LA PREGUNTA DEL DIRECTO
          </div>
          <p>{s.questionText}</p>
        </section>
      )}
      </div>
      {s.chat && (
        <section className="overlay-chat">
          <div className="chat-heading">
            <span>
              <MessageSquare size={15} /> EL CHAT
            </span>
            <small>
              <i className={s.twitch ? "live-dot" : "demo-dot"} />
              {status === "Demo" ? "DEMO" : status.toUpperCase()}
            </small>
          </div>
          {s.pinned && (
            <div className="pinned-message">
              <Pin size={12} />
              {s.pinned}
            </div>
          )}
          <div className="chat-list" ref={chatList}>
            {!list.length && (
              <p className="empty-chat">
                {status === "Conectado"
                  ? "Esperando el primer mensaje…"
                  : status === "Conectando"
                    ? "Conectando con Twitch…"
                    : status}
              </p>
            )}
            {list.map((m) => {
              const r = roles[m.role];
              const Icon = r.icon;
              const led = !s.ledOn ? null : m.role === "mod" ? s.ledMod : m.role === "vip" ? s.ledVip : m.role === "streamer" ? s.ledStreamer : m.role === "sub" || m.subscriber ? s.ledSub : null;
              const special = s.featured
                .split(",")
                .map((n) => n.trim().toLowerCase())
                .includes(m.name.toLowerCase());
              return (
                <article
                  key={m.id}
                  style={led ? ({ "--led": led } as CSSProperties) : undefined}
                  className={`${led ? "led " : ""}chat-message role-${m.role} ${special ? "featured" : ""} ${m.role === "vip" || m.role === "sub" || m.subscriber ? "neon-ring" : ""}`}
                >
                  <div className="message-author">
                    {m.role !== "viewer" && <Icon size={13} />}
                    <strong>{m.name}</strong>
                    {r.label && <small>{r.label}</small>}
                    {special && <Star size={11} />}
                    <time>ahora</time>
                    {preview && onPin && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title={`Fijar mensaje de ${m.name}`}
                        onClick={() => onPin(m)}
                      >
                        <Pin />
                      </Button>
                    )}
                  </div>
                  <p>{m.text.split(/(\s+)/).map((w, k) => { const e = m.emotes?.find(x => x.name === w); return e ? <img key={k} className="chat-emote" src={emoteUrl(e.id)} alt={w} style={{ height: "1.5em", verticalAlign: "middle" }} /> : w; })}</p>
                  {m.detail && <span className="sub-detail">{m.detail}</span>}
                </article>
              );
            })}
          </div>
        </section>
      )}
      {(welcome || reminder) && (
        <div className="participation-note">{welcome || s.reminderText}</div>
      )}
      {s.community && (
        <footer className="overlay-community">
          <Users size={14} />
          <span>{s.badge}</span>
          <Flame size={13} />
          <strong>CALABAZA CREW</strong>
        </footer>
      )}
    </div>
  );
}
