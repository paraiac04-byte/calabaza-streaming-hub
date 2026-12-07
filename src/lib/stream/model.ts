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
};
export const defaults: Settings = {
  channel: "yosoyelcalabaza",
  width: 400,
  height: 800,
  opacity: 100,
  density: "normal",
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
};
export type Message = {
  id: string;
  name: string;
  text: string;
  role: "vip" | "sub" | "mod" | "streamer" | "viewer";
  detail?: string;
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
export const demoDonors = [
  { name: "ShadowKing", amount: 125, rank: 1 },
  { name: "LunaPixel", amount: 85, rank: 2 },
  { name: "DaniGG", amount: 50, rank: 3 },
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
    ...(tags["badge-info"]?.includes("subscriber/")
      ? { detail: `${tags["badge-info"].split("subscriber/")[1]} meses` }
      : {}),
  };
}
export function normalizeSettings(value: unknown): Settings {
  const s = { ...defaults, ...(value && typeof value === "object" ? value : {}) } as Settings;
  return {
    ...s,
    width: Math.max(280, Math.min(900, Number(s.width) || 400)),
    height: Math.max(400, Math.min(2000, Number(s.height) || 800)),
    goalCurrent: Math.max(0, Number(s.goalCurrent) || 0),
    goalTarget: Math.max(1, Number(s.goalTarget) || 1000),
    maxMessages: Math.max(1, Math.min(30, Number(s.maxMessages) || 7)),
    rotation: Math.max(3, Number(s.rotation) || 8),
    opacity: Math.max(0, Math.min(100, Number(s.opacity) || 0)),
  };
}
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
