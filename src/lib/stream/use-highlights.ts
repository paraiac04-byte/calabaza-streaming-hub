import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { accumulateMonthly, demoHighlights, emptyMonthlyState, monthlyHighlights, type Highlight, type Message, type MonthlyState, type StreamReaction } from "./model";
const month = () => new Date().toISOString().slice(0, 7);
/** Owner preview accumulates and saves; public OBS reads only the six allowlisted highlights. */
export function useHighlights(overlayId: string | undefined, owner: boolean, live: boolean, messages: Message[], events: StreamReaction[]) {
  const [highlights, setHighlights] = useState<Highlight[]>(demoHighlights);
  const state = useRef<MonthlyState | null>(null);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!overlayId) { setHighlights(demoHighlights); return; }
    let active = true;
    if (owner) {
      void supabase.from("stream_monthly_stats").select("state").eq("overlay_id", overlayId).eq("month", month()).maybeSingle().then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error("No se pudieron cargar los destacados mensuales.", error);
          setReady(false);
          return;
        }
        state.current = { ...emptyMonthlyState(), ...((data?.state as unknown as MonthlyState | null) ?? {}) };
        setHighlights(monthlyHighlights(state.current));
        setReady(true);
      }).catch((error: unknown) => {
        if (!active) return;
        console.error("No se pudieron cargar los destacados mensuales.", error);
        setReady(false);
      });
      return () => { active = false; };
    }
    const read = async () => {
      const { data, error } = await supabase.rpc("read_overlay_highlights", { overlay_id: overlayId });
      if (error) {
        console.error("No se pudieron consultar los destacados públicos.", error);
        return;
      }
      if (active && Array.isArray(data) && data.length) setHighlights(data as unknown as Highlight[]);
      else if (active && Array.isArray(data)) setHighlights(monthlyHighlights(emptyMonthlyState()));
    };
    void read();
    const timer = setInterval(() => void read(), 10000);
    return () => { active = false; clearInterval(timer); };
  }, [overlayId, owner]);

  useEffect(() => {
    if (!owner || !overlayId || !ready || !state.current) return;
    const next = accumulateMonthly(state.current, live ? messages : [], events);
    if (next.seen.length === state.current.seen.length) return;
    state.current = next;
    const list = monthlyHighlights(next);
    setHighlights(list);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void supabase.from("stream_monthly_stats").upsert({
        overlay_id: overlayId,
        month: month(),
        state: next as unknown as NonNullable<Json>,
        highlights: list as unknown as NonNullable<Json>,
        updated_at: new Date().toISOString(),
      }).then(({ error }) => {
        if (error) console.error("No se pudieron guardar los destacados mensuales.", error);
      }).catch((error: unknown) => {
        console.error("No se pudieron guardar los destacados mensuales.", error);
      });
    }, 2000);
    return () => clearTimeout(saveTimer.current);
  }, [owner, overlayId, ready, live, messages, events]);

  return highlights;
}
