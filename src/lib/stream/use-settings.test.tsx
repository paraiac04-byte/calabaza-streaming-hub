import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  from: vi.fn(),
  getUser: vi.fn(),
  channel: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: mocks.rpc,
    from: mocks.from,
    auth: { getUser: mocks.getUser },
    channel: mocks.channel,
  },
}));
import { useSettings } from "./use-settings";
describe("Acceso público del overlay", () => {
  beforeEach(() => vi.clearAllMocks());
  it("consulta solo el overlay exacto y no lee tablas privadas", async () => {
    mocks.rpc.mockResolvedValue({
      data: { channel: "yosoyelcalabaza", questionText: "Pregunta pública" },
      error: null,
    });
    const { result, unmount } = renderHook(() =>
      useSettings("11111111-1111-4111-8111-111111111111"),
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mocks.rpc).toHaveBeenCalledWith("read_overlay_presentation", {
      overlay_id: "11111111-1111-4111-8111-111111111111",
    });
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(mocks.channel).not.toHaveBeenCalled();
    expect(result.current.settings.questionText).toBe("Pregunta pública");
    unmount();
  });
  it("rechaza un enlace que no corresponde a ningún overlay", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: null });
    const { result, unmount } = renderHook(() =>
      useSettings("22222222-2222-4222-8222-222222222222"),
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("Este overlay no existe.");
    expect(mocks.from).not.toHaveBeenCalled();
    unmount();
  });
});
