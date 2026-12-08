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
