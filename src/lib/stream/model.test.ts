import { describe, expect, it } from "vitest";
import { canShowAlert, defaults, parseMessage, progress, visibleMessages } from "./model";
describe("Reglas del overlay", () => {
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
