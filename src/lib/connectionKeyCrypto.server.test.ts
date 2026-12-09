import { afterEach, describe, expect, it, vi } from "vitest";
import { Buffer } from "node:buffer";
import { decryptConnectionKey, encryptConnectionKey } from "./connectionKeyCrypto.server";

afterEach(() => vi.unstubAllEnvs());

describe("Cifrado de credenciales de conexión", () => {
  it("cifra y descifra una credencial con AES-256-GCM", () => {
    vi.stubEnv("APP_USER_CONNECTION_KEY_SECRET", Buffer.alloc(32, 7).toString("base64"));
    const encrypted = encryptConnectionKey("twitch-connection-secret");
    expect(encrypted).not.toContain("twitch-connection-secret");
    expect(decryptConnectionKey(encrypted)).toBe("twitch-connection-secret");
  });

  it("rechaza una clave ausente o de longitud incorrecta", () => {
    vi.stubEnv("APP_USER_CONNECTION_KEY_SECRET", "");
    expect(() => encryptConnectionKey("secret")).toThrow(/no está configurada/);
    vi.stubEnv("APP_USER_CONNECTION_KEY_SECRET", Buffer.alloc(16, 1).toString("base64"));
    expect(() => encryptConnectionKey("secret")).toThrow(/32 bytes/);
  });

  it("rechaza un ciphertext truncado o manipulado", () => {
    vi.stubEnv("APP_USER_CONNECTION_KEY_SECRET", Buffer.alloc(32, 9).toString("base64"));
    expect(() => decryptConnectionKey("AAAA")).toThrow(/incompleta/);

    const encrypted = Buffer.from(encryptConnectionKey("credential"), "base64");
    encrypted[encrypted.length - 1] ^= 1;
    expect(() => decryptConnectionKey(encrypted.toString("base64"))).toThrow();
  });
});
