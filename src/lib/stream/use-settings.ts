import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { defaults, normalizeSettings, type Settings } from "./model";
export function useSettings(id?: string) {
  const [settings, setSettings] = useState<Settings>(defaults);
  const [overlayId, setOverlayId] = useState(id ?? "");
  const [userId, setUserId] = useState("");
  const [profile, setProfile] = useState("yosoyelcalabaza");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        let key = id;
        if (!key) {
          const { data } = await supabase.auth.getUser();
          if (data.user) {
            if (active) setUserId(data.user.id);
            const p = await supabase
              .from("profiles")
              .select("display_name")
              .eq("id", data.user.id)
              .maybeSingle();
            if (active && p.data?.display_name) setProfile(p.data.display_name);
            const row = await supabase
              .from("overlays")
              .select("id, settings")
              .eq("owner_id", data.user.id)
              .maybeSingle();
            if (row.error) throw row.error;
            if (row.data) {
              key = row.data.id;
              if (active) {
                setOverlayId(key);
                setSettings(normalizeSettings(row.data.settings));
              }
            }
          }
        } else {
          const row = await supabase.rpc("read_overlay_presentation", { overlay_id: key });
          if (row.error) throw row.error;
          if (!row.data) throw new Error("Este overlay no existe.");
          if (active) setSettings(normalizeSettings(row.data));
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "No se pudieron cargar los ajustes.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id]);
  useEffect(() => {
    if (!overlayId) return;
    if (id) {
      let active = true;
      let pending = false;
      const refresh = async () => {
        if (pending) return;
        pending = true;
        try {
          const { data, error: readError } = await supabase.rpc("read_overlay_presentation", {
            overlay_id: id,
          });
          if (!active) return;
          if (readError || !data) {
            setError("No se pudo actualizar el overlay. Comprobando la conexión…");
          } else {
            setError("");
            setSettings(normalizeSettings(data));
          }
        } finally {
          pending = false;
        }
      };
      const timer = setInterval(() => void refresh(), 3000);
      return () => {
        active = false;
        clearInterval(timer);
      };
    }
    const channel = supabase
      .channel(`overlay-${overlayId}-${Math.random()}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "overlays", filter: `id=eq.${overlayId}` },
        (payload) => setSettings(normalizeSettings(payload.new["settings"])),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [overlayId, id]);
  async function save() {
    setError("");
    if (!userId) throw new Error("Inicia sesión para guardar tu configuración.");
    const s = normalizeSettings(settings);
    const row = await supabase
      .from("overlays")
      .upsert(
        {
          owner_id: userId,
          settings: JSON.parse(JSON.stringify(s)),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "owner_id" },
      )
      .select("id")
      .single();
    if (row.error) throw row.error;
    const p = await supabase.from("profiles").upsert({ id: userId, display_name: profile });
    if (p.error) throw p.error;
    setOverlayId(row.data.id);
    setSettings(s);
    return row.data.id;
  }
  return { settings, setSettings, overlayId, userId, profile, setProfile, error, loading, save };
}
