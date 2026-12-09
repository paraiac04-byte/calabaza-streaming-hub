export type Settings = {
  channel: string;
  width: number;
  height: number;
  opacity: number;
  density: "compact" | "normal";
  animations: boolean;
  chat: boolean;
  donors: boolean;
  question: boolean;
  goal: boolean;
  community: boolean;
  welcome: boolean;
  reminders: boolean;
  questionText: string;
  goalText: string;
  goalCurrent: number;
  goalTarget: number;
  goalManual: boolean;
  donorPaused: boolean;
  period: "Semanal" | "Mensual" | "Histórico";
  rotation: number;
  showAmounts: boolean;
  hideCommands: boolean;
  maxMessages: number;
  featured: string;
  badge: string;
  welcomeText: string;
  reminderText: string;
  reminderMinutes: number;
  alertSeconds: number;
  pinned: string;
  twitch: boolean;
  color: "red" | "crimson";
  layoutVersion: number;
  reactions: boolean;
  sounds: boolean;
  soundVolume: number;
  emoteCooldown: number;
  reactionFx: Record<string, { fx: string; sound: string }>;
  emoteSlots: { name: string; fx: string; sound: string }[];
  announceOn: boolean;
  fontSize: number;
  frameMode: "default" | "color" | "none";
  frameColor: string;
  rotatePanels: boolean;
  ledOn: boolean;
  ledSub: string;
  ledVip: string;
  ledMod: string;
  ledStreamer: string;
  announcements: string;
};
export const defaults: Settings = {
  channel: "yosoyelcalabaza",
  width: 820,
  height: 460,
  opacity: 62,
  density: "compact",
  animations: true,
  chat: true,
  donors: true,
  question: true,
  goal: true,
  community: true,
  welcome: false,
  reminders: false,
  questionText: "¿Qué juego debería probar en el próximo directo? 👀",
  goalText: "¡Vamos a por los 1.000 seguidores!",
  goalCurrent: 742,
  goalTarget: 1000,
  goalManual: false,
  donorPaused: false,
  period: "Mensual",
  rotation: 8,
  showAmounts: true,
  hideCommands: true,
  maxMessages: 7,
  featured: "LunaPixel",
  badge: "Noche de ranked",
  welcomeText: "¡Bienvenido a la comunidad!",
  reminderText: "¿Qué juego estás jugando últimamente?",
  reminderMinutes: 10,
  alertSeconds: 15,
  pinned: "",
  twitch: false,
  color: "red",
  layoutVersion: 3,
  reactions: true,
  sounds: true,
  soundVolume: 60,
  emoteCooldown: 4,
  reactionFx: {
    gg: { fx: "confetti", sound: "pop" }, bits: { fx: "coins", sound: "coin" }, sub: { fx: "confetti", sound: "fanfare" },
    follow: { fx: "rain", sound: "pop" }, raid: { fx: "fireworks", sound: "horn" }, hype: { fx: "fireworks", sound: "tada" },
  },
  emoteSlots: Array.from({ length: 10 }, () => ({ name: "", fx: "none", sound: "none" })),
  announceOn: false,
  fontSize: 13,
  frameMode: "default",
  frameColor: "#ff2a3d",
  rotatePanels: false,
  ledOn: true,
  ledSub: "#a970ff",
  ledVip: "#ff4fd8",
  ledMod: "#2ee59d",
  ledStreamer: "#ffb020",
  announcements: "📣 Sígueme en twitch.tv/yosoyelcalabaza\n💬 Únete al Discord: !discord\n🔥 ¡Gracias por estar aquí, Calabaza Crew!",
};
export type Message = {
  id: string;
  name: string;
  text: string;
  role: "vip" | "sub" | "mod" | "streamer" | "viewer";
  detail?: string;
  bits?: number;
  subscriber?: boolean;
  emotes?: { id: string; name: string; count: number }[];
};
export const demoMessages: Message[] = [
  { id: "1", name: "PixelNinja", text: "¡Ya estamos aquí! Buenas, familia 🔥", role: "viewer" },
  { id: "2", name: "LunaPixel", text: "Ese clutch ha sido una locura 😮‍💨", role: "vip" },
  {
    id: "3",
    name: "DaniGG",
    text: "6 meses con la mejor comunidad ❤️",
    role: "sub",
    detail: "6 meses",
  },
  { id: "4", name: "ModRayo", text: "¡Bienvenidos! Hoy se viene un directazo.", role: "mod" },
  {
    id: "5",
    name: "yosoyelcalabaza",
    text: "Hoy ganamos. Lo siento en la calabaza 🎃",
    role: "streamer",
  },
  {
    id: "6",
    name: "SofiPlays",
    text: "Mi voto va para Resident Evil 🙌",
    role: "sub",
    detail: "Nivel 1",
  },
  { id: "7", name: "AlexByte", text: "Un poquito de Minecraft con la comunidad?", role: "viewer" },
];
export function progress(current: number, target: number) {
  return target > 0 ? Math.max(0, Math.min(100, (current / target) * 100)) : 0;
}
export function canShowAlert(now: number, last: number, seconds: number) {
  return now - last >= Math.max(5, seconds) * 1000;
}
export function visibleMessages(messages: Message[], settings: Settings) {
  return messages
    .filter((m) => !settings.hideCommands || !m.text.startsWith("!"))
    .slice(-settings.maxMessages);
}
export function parseMessage(line: string): Message | null {
  const match = line.match(/^(?:@([^ ]+) )?:([^! ]+)!\S+ PRIVMSG #[^ ]+ :(.+)$/);
  if (!match) return null;
  const tags = Object.fromEntries(
    (match[1] ?? "").split(";").map((t) => {
      const i = t.indexOf("=");
      return [t.slice(0, i), t.slice(i + 1)];
    }),
  );
  const badges = tags["badges"] ?? "";
  const name = tags["display-name"] || match[2] || "Usuario";
  const role = badges.includes("broadcaster/")
    ? "streamer"
    : badges.includes("moderator/")
      ? "mod"
      : badges.includes("vip/")
        ? "vip"
        : badges.includes("subscriber/")
          ? "sub"
          : "viewer";
  return {
    id: tags["id"] || crypto.randomUUID(),
    name,
    text: match[3] ?? "",
    role,
    ...((m => (m && Number(m[1]) > 0 ? { detail: `${m[1]} meses` } : {}))(/(?:subscriber|founder)\/(\d+)/.exec(tags["badge-info"] ?? ""))),
    subscriber: badges.includes("subscriber/") || badges.includes("founder/"),
    emotes: (tags["emotes"] ?? "").split("/").flatMap(entry => {
      const [id, positions] = entry.split(":");
      if (!id || !positions) return [];
      const ranges = positions.split(",");
      const [start, end] = (ranges[0] ?? "").split("-").map(Number);
      if (start === undefined || end === undefined || !Number.isFinite(start) || !Number.isFinite(end)) return [];
      return [{ id, name: Array.from(match[3] ?? "").slice(start, end + 1).join(""), count: ranges.length }];
    }),
    ...(Number(tags["bits"]) > 0 ? { bits: Number(tags["bits"]) } : {}),
    ...(tags["badge-info"]?.includes("subscriber/")
      ? { detail: `${tags["badge-info"].split("subscriber/")[1]} meses` }
      : {}),
  };
}
export function normalizeSettings(value: unknown): Settings {
  const s = { ...defaults, ...(value && typeof value === "object" ? value : {}) } as Settings;
  const legacy = !!value && typeof value === "object" && !("layoutVersion" in value);
  return {
    ...s,
    layoutVersion: 3,
    fontSize: Math.max(9, Math.min(28, Number(s.fontSize) || 13)),
    reactionFx: { ...defaults.reactionFx, ...(s.reactionFx ?? {}) },
    emoteSlots: Array.from({ length: 10 }, (_, i) => ({ ...defaults.emoteSlots[i]!, ...(s.emoteSlots?.[i] ?? {}) })),
    density: legacy ? "compact" : s.density,
    width: Math.max(280, Math.min(900, Number(s.layoutVersion < 3 && s.width === 340 ? 820 : legacy && s.width === 400 ? 340 : s.width) || 820)),
    height: Math.max(400, Math.min(2000, Number(s.layoutVersion < 3 && s.height === 560 ? 460 : legacy && s.height === 800 ? 560 : s.height) || 460)),
    goalCurrent: Math.max(0, Number(s.goalCurrent) || 0),
    goalTarget: Math.max(1, Number(s.goalTarget) || 1000),
    maxMessages: Math.max(1, Math.min(30, Number(s.maxMessages) || 7)),
    rotation: Math.max(3, Number(s.rotation) || 8),
    opacity: Math.max(0, Math.min(100, Number(legacy && s.opacity === 100 ? 62 : s.opacity) || 0)),
  };
}
export type ReactionKind = "gg" | "bits" | "raid" | "hype" | "sub" | "follow";
export type StreamReaction = {
  id: string;
  kind: ReactionKind;
  name: string;
  amount: number;
  level: number;
  progress: number;
  test: boolean;
  gifted?: boolean;
};
export function chatReaction(message: Message): StreamReaction | null {
  const kind = message.bits && message.bits > 0 ? "bits" : /(^|[^a-z0-9_])gg([^a-z0-9_]|$)/i.test(message.text) ? "gg" : null;
  return kind ? { id: message.id, kind, name: message.name, amount: message.bits ?? 0, level: 1, progress: 0, test: false } : null;
}
export function eventReaction(id: string, type: string, event: Record<string, unknown>): StreamReaction | null {
  const kind: ReactionKind | null = type === "channel.cheer" ? "bits" : type === "channel.raid" ? "raid" : type.startsWith("channel.hype_train.") ? "hype" : type === "channel.follow" ? "follow" : type === "channel.subscribe" || type === "channel.subscription.gift" ? "sub" : null;
  if (!kind) return null;
  const number = (key: string) => Math.max(0, Number(event[key]) || 0);
  return { id, kind, name: String(event["from_broadcaster_user_name"] ?? event["user_name"] ?? "La comunidad").slice(0, 80), amount: kind === "bits" ? number("bits") : kind === "raid" ? number("viewers") : type === "channel.subscribe" ? 1 : number("total"), level: Math.max(1, number("level")), progress: progress(number("progress"), number("goal")), test: false, gifted: type === "channel.subscription.gift" || event["is_gift"] === true };
}
export type HighlightKind = "topBits" | "topSubs" | "lastSub" | "lastBits" | "topChatter" | "topEmote";
export type Highlight = { kind: HighlightKind; name: string; value: number; emoteId?: string | null };
export const highlightLabels: Record<HighlightKind, string> = {
  topBits: "MAYOR DONANTE DE BITS DEL MES", topSubs: "MAYOR DONANTE DE SUBS DEL MES",
  lastSub: "ÚLTIMO SUSCRIPTOR", lastBits: "ÚLTIMO DONANTE DE BITS",
  topChatter: "CHATEADOR DEL MES", topEmote: "EMOTE MÁS USADO",
};
export const defaultBots = "nightbot, streamelements, streamlabs, moobot, fossabot, wizebot, sery_bot, soundalerts, botisimo, coebot, deepbot, xanbot, pretzelrocks";
type Counter = { name: string; value: number; emoteId?: string };
export type MonthlyState = {
  bits: Record<string, Counter>; subs: Record<string, Counter>; chatters: Record<string, Counter>;
  emotes: Record<string, Counter>; seen: string[]; lastSub: Counter | null; lastBits: Counter | null; bots: string;
};
export function emptyMonthlyState(): MonthlyState {
  return { bits: {}, subs: {}, chatters: {}, emotes: {}, seen: [], lastSub: null, lastBits: null, bots: defaultBots };
}
export function isBot(name: string, bots: string) {
  return `${defaultBots},${bots}`.split(",").some(bot => bot.trim().toLowerCase() === name.toLowerCase());
}
export function accumulateMonthly(state: MonthlyState, messages: Message[], events: StreamReaction[]): MonthlyState {
  const next = structuredClone(state);
  const seen = new Set(next.seen);
  function add(map: Record<string, Counter>, name: string, value: number, id?: string) {
    const key = name.toLowerCase();
    // Prefix keys so display names can never collide with Object prototype keys.
    const safe = `user:${id ?? key}`;
    map[safe] = { name, value: (map[safe]?.value ?? 0) + value, ...(id ? { emoteId: id } : {}) };
  }
  for (const m of messages) {
    const id = `chat:${m.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    if (isBot(m.name, next.bots)) continue;
    add(next.chatters, m.name, 1);
    for (const emote of m.emotes ?? []) add(next.emotes, emote.name, emote.count, emote.id);
  }
  for (const e of events) {
    const id = `event:${e.id}`;
    if (seen.has(id) || e.test) continue;
    seen.add(id);
    if (e.kind === "bits") { add(next.bits, e.name, e.amount); next.lastBits = { name: e.name, value: e.amount }; }
    if (e.kind === "sub") {
      if (e.gifted && e.amount > 0) add(next.subs, e.name, e.amount);
      if (!e.gifted) next.lastSub = { name: e.name, value: 1 };
    }
  }
  next.seen = [...seen].slice(-10000);
  return next;
}
export function monthlyHighlights(state: MonthlyState): Highlight[] {
  const top = (map: Record<string, Counter>, excludeBots = false) => Object.values(map)
    .filter(c => !excludeBots || !isBot(c.name, state.bots))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))[0];
  return ([
    ["topBits", top(state.bits)], ["topSubs", top(state.subs)], ["lastSub", state.lastSub],
    ["lastBits", state.lastBits], ["topChatter", top(state.chatters, true)], ["topEmote", top(state.emotes)],
  ] as const).map(([kind, counter]) => ({ kind, name: counter?.name ?? "Sin actividad aún", value: counter?.value ?? 0, ...(counter?.emoteId ? { emoteId: counter.emoteId } : {}) }));
}
export const demoHighlights: Highlight[] = [
  { kind: "topBits", name: "PixelNinja", value: 12500 }, { kind: "topSubs", name: "LunaPixel", value: 24 },
  { kind: "lastSub", name: "SofiPlays", value: 1 }, { kind: "lastBits", name: "DaniGG", value: 500 },
  { kind: "topChatter", name: "AlexByte", value: 842 }, { kind: "topEmote", name: "Kappa", emoteId: "25", value: 326 },
];
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · Calabaza Live` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · Calabaza Live` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
