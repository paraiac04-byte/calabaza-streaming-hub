import { describe, expect, it } from "vitest";
import { canShowAlert, defaults, parseMessage, progress, visibleMessages, chatReaction, eventReaction, normalizeSettings } from "./model";
describe("Reglas del overlay", () => {
  it("GG y gg activan confeti sin confundir palabras", () => {
    for (const text of ["gg", "GG", "¡GG!", "bien jugado gg 🎉"]) expect(chatReaction({ id: text, name: "Viewer", text, role: "viewer" })?.kind).toBe("gg");
    for (const text of ["egg", "ggwp", "fogg"]) expect(chatReaction({ id: text, name: "Viewer", text, role: "viewer" })).toBeNull();
  });
  it("los bits reales conservan su cantidad", () => {
    const message = parseMessage('@bits=500;display-name=Calabaza :calabaza!user@host PRIVMSG #yosoyelcalabaza :Cheer500 GG');
    expect(message?.bits).toBe(500);
    expect(message && chatReaction(message)?.kind).toBe("bits");
    expect(eventReaction("bits", "channel.cheer", { bits: 500, user_name: "Calabaza" })?.amount).toBe(500);
  });
  it("las raids entrantes conservan el canal y los espectadores", () => {
    expect(eventReaction("raid", "channel.raid", { from_broadcaster_user_name: "Visitante", viewers: 128 })).toMatchObject({ kind: "raid", name: "Visitante", amount: 128, test: false });
  });
  it("el tren muestra nivel y progreso real", () => {
    expect(eventReaction("hype", "channel.hype_train.progress", { level: 3, progress: 72, goal: 100 })).toMatchObject({ kind: "hype", level: 3, progress: 72 });
  });
  it("las metas y preguntas pueden apagarse independientemente", () => {
    expect(normalizeSettings({ ...defaults, goal: false, question: true })).toMatchObject({ goal: false, question: true });
    expect(normalizeSettings({ ...defaults, goal: true, question: false })).toMatchObject({ goal: true, question: false });
  });
  it("migra el formato anterior sin borrar información", () => {
    const settings = normalizeSettings({ width: 400, height: 800, opacity: 100, questionText: "¿Qué jugamos?", goalCurrent: 742 });
    expect(settings).toMatchObject({ width: 340, height: 560, opacity: 62, density: "compact", questionText: "¿Qué jugamos?", goalCurrent: 742 });
  });
  it("evita que dos alertas compitan durante el intervalo configurado", () => {
    expect(canShowAlert(24000, 10000, 15)).toBe(false);
    expect(canShowAlert(25000, 10000, 15)).toBe(true);
  });
  it("oculta comandos si el streamer lo activa", () => {
    const messages = [
      { id: "1", name: "a", text: "!discord", role: "viewer" as const },
      { id: "2", name: "b", text: "Hola", role: "viewer" as const },
    ];
    expect(
      visibleMessages(messages, { ...defaults, hideCommands: true }).map((m) => m.text),
    ).toEqual(["Hola"]);
    expect(visibleMessages(messages, { ...defaults, hideCommands: false })).toHaveLength(2);
  });
  it("respeta el límite de mensajes visibles", () =>
    expect(
      visibleMessages(
        Array.from({ length: 10 }, (_, i) => ({
          id: String(i),
          name: "a",
          text: String(i),
          role: "viewer" as const,
        })),
        { ...defaults, maxMessages: 3 },
      ).map((m) => m.id),
    ).toEqual(["7", "8", "9"]));
  it("muestra progreso manual y lo limita al objetivo", () => {
    expect(progress(742, 1000)).toBe(74.2);
    expect(progress(1200, 1000)).toBe(100);
    expect(progress(-5, 1000)).toBe(0);
  });
  it("identifica roles de Twitch con sus insignias", () => {
    for (const [badge, role] of [
      ["vip/1", "vip"],
      ["moderator/1", "mod"],
      ["subscriber/1", "sub"],
      ["broadcaster/1", "streamer"],
    ])
      expect(
        parseMessage(
          `@badges=${badge};display-name=Calabaza :calabaza!user@host PRIVMSG #yosoyelcalabaza :Hola`,
        )?.role,
      ).toBe(role);
  });
});
import { accumulateMonthly, emptyMonthlyState, monthlyHighlights } from "./model";
describe("Destacados del mes", () => {
  const ev = (id: string, kind: "bits" | "sub", name: string, amount: number, gifted = false) => ({ id, kind, name, amount, level: 1, progress: 0, test: false, gifted });
  it("calcula mayores donantes, últimos y chateador sin bots, sin contar dos veces", () => {
    const messages = [
      { id: "1", name: "Nightbot", text: "a", role: "viewer" as const }, { id: "2", name: "Nightbot", text: "b", role: "viewer" as const },
      { id: "3", name: "Ana", text: "Kappa", role: "viewer" as const, emotes: [{ id: "25", name: "Kappa", count: 2 }] },
    ];
    const events = [ev("a", "bits", "Leo", 100), ev("b", "bits", "Mia", 300), ev("c", "bits", "Leo", 250), ev("d", "sub", "Sam", 5, true), ev("e", "sub", "Eva", 1)];
    let state = accumulateMonthly(emptyMonthlyState(), messages, events);
    state = accumulateMonthly(state, messages, events);
    const h = Object.fromEntries(monthlyHighlights(state).map(x => [x.kind, x]));
    expect(h["topBits"]).toMatchObject({ name: "Leo", value: 350 });
    expect(h["lastBits"]).toMatchObject({ name: "Leo", value: 250 });
    expect(h["topSubs"]).toMatchObject({ name: "Sam", value: 5 });
    expect(h["lastSub"]?.name).toBe("Eva");
    expect(h["topChatter"]).toMatchObject({ name: "Ana", value: 1 });
    expect(h["topEmote"]).toMatchObject({ name: "Kappa", value: 2 });
  });
  it("lee los emotes que envía Twitch", () => {
    const m = parseMessage('@emotes=25:0-4,6-10;display-name=Ana :ana!u@h PRIVMSG #c :Kappa Kappa');
    expect(m?.emotes).toEqual([{ id: "25", name: "Kappa", count: 2 }]);
  });
});
