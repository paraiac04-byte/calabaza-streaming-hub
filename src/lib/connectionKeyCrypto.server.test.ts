import { afterEach, describe, expect, it } from "vitest";
import { decryptConnectionKey, encryptConnectionKey } from "./connectionKeyCrypto.server";

const originalSecret = process.env["APP_USER_CONNECTION_KEY_SECRET"];

afterEach(() => {
  if (originalSecret === undefined) delete process.env["APP_USER_CONNECTION_KEY_SECRET"];
  else process.env["APP_USER_CONNECTION_KEY_SECRET"] = originalSecret;
});

describe("Cifrado de credenciales de conexión", () => {
  it("cifra y descifra una credencial con AES-256-GCM", () => {
    process.env["APP_USER_CONNECTION_KEY_SECRET"] = Buffer.alloc(32, 7).toString("base64");
    const encrypted = encryptConnectionKey("twitch-connection-secret");
    expect(encrypted).not.toContain("twitch-connection-secret");
    expect(decryptConnectionKey(encrypted)).toBe("twitch-connection-secret");
  });

  it("rechaza una clave ausente o de longitud incorrecta", () => {
    delete process.env["APP_USER_CONNECTION_KEY_SECRET"];
    expect(() => encryptConnectionKey("secret")).toThrow(/no está configurada/);
    process.env["APP_USER_CONNECTION_KEY_SECRET"] = Buffer.alloc(16, 1).toString("base64");
    expect(() => encryptConnectionKey("secret")).toThrow(/32 bytes/);
  });

  it("rechaza un ciphertext truncado o manipulado", () => {
    process.env["APP_USER_CONNECTION_KEY_SECRET"] = Buffer.alloc(32, 9).toString("base64");
    expect(() => decryptConnectionKey("AAAA")).toThrow(/incompleta/);

    const encrypted = Buffer.from(encryptConnectionKey("credential"), "base64");
    encrypted[encrypted.length - 1] ^= 1;
    expect(() => decryptConnectionKey(encrypted.toString("base64"))).toThrow();
  });
});
