import { useCallback, useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { supabase } from '@/integrations/supabase/client';
import { completeTwitchConnect, startTwitchConnect, subscribeTwitchEvents, twitchConnectionStatus } from './twitch.functions';
import { eventReaction, type StreamReaction } from './model';
export function useOverlayEvents(overlayId?: string) {
  const [events, setEvents] = useState<StreamReaction[]>([]);
  useEffect(() => {
    if (!overlayId) return;
    let active = true, pending = false, initial = true;
    const seen = new Set<string>();
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const { data, error } = await supabase.rpc('read_overlay_events', { overlay_id: overlayId as string });
        if (!active || error || !Array.isArray(data)) return;
        const next: StreamReaction[] = [];
        for (const value of [...data].reverse()) {
          if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
          const id = value['id'];
          if (typeof id !== 'string' || seen.has(id)) continue;
          seen.add(id);
          if (!initial) next.push(value as unknown as StreamReaction);
        }
        initial = false;
        if (seen.size > 500) { const recent = [...seen].slice(-100); seen.clear(); recent.forEach(id => seen.add(id)); }
        if (next.length) setEvents(next);
      } finally { pending = false; }
    }
    void refresh();
    const timer = setInterval(() => void refresh(), 1000);
    return () => { active = false; clearInterval(timer); };
  }, [overlayId]);
  return events;
}
export function useTwitchEvents(userId: string, overlayId: string) {
  const start = useServerFn(startTwitchConnect);
  const complete = useServerFn(completeTwitchConnect);
  const statusFn = useServerFn(twitchConnectionStatus);
  const subscribe = useServerFn(subscribeTwitchEvents);
  const [authorized, setAuthorized] = useState(false);
  const [status, setStatus] = useState('Sin autorizar');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [running, setRunning] = useState(true);
  const [events, setEvents] = useState<StreamReaction[]>([]);
  const subscribeRef = useRef(subscribe);
  subscribeRef.current = subscribe;
  useEffect(() => {
    if (!userId) { setAuthorized(false); return; }
    let active = true;
    void statusFn().then(r => { if (active) setAuthorized(r.connected); }).catch(e => { if (active) setError(String(e)); });
    return () => { active = false; };
  }, [userId, statusFn]);
  const publish = useCallback(async (event: StreamReaction) => {
    setEvents([event]);
    if (!overlayId || !userId) return;
    const { error: writeError } = await supabase.from('stream_events').insert({ ...event, progress: Math.round(event.progress), overlay_id: overlayId });
    if (writeError && writeError.code !== '23505') setError(`No se pudo enviar la alerta a OBS: ${writeError.message}`);
  }, [overlayId, userId]);
  useEffect(() => {
    if (!authorized || !userId || !overlayId || !running) return;
    let active = true;
    let current: WebSocket | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    const seen = new Set<string>();
    void supabase.from('stream_events').delete().eq('overlay_id', overlayId).lt('created_at', new Date(Date.now() - 86400000).toISOString());
    const open = (url = 'wss://eventsub.wss.twitch.tv/ws', migrating = false) => {
      const ws = new WebSocket(url);
      if (!migrating) { current = ws; setStatus('Conectando alertas…'); }
      ws.onmessage = async message => {
        if (!active) return;
        try {
          const packet = JSON.parse(String(message.data)) as { metadata: { message_type: string; message_id: string; subscription_type?: string }; payload: { session?: { id: string; reconnect_url?: string; keepalive_timeout_seconds?: number }; subscription?: { type: string; status?: string }; event?: Record<string, unknown> } };
          const { metadata, payload } = packet;
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => { if (active) { ws.close(); setStatus('Reconectando…'); } }, ((payload.session?.keepalive_timeout_seconds ?? 20) + 10) * 1000);
          if (metadata.message_type === 'session_welcome' && payload.session) {
            if (migrating) { const old = current; current = ws; if (old) { old.onclose = null; old.close(); } setStatus('Alertas en vivo'); return; }
            const result = await subscribeRef.current({ data: { sessionId: payload.session.id, overlayId } });
            if (!active) return;
            setStatus(result.subscribed === result.total ? 'Alertas en vivo' : `${result.subscribed}/${result.total} alertas conectadas`);
            setError(result.failures.join('\n'));
          }
          if (metadata.message_type === 'session_reconnect' && payload.session?.reconnect_url) {
            const next = new URL(payload.session.reconnect_url);
            if (next.protocol === 'wss:' && next.hostname === 'eventsub.wss.twitch.tv') open(next.toString(), true);
          }
          if (metadata.message_type === 'revocation') { setStatus('Permiso revocado'); setError('Twitch ha revocado una alerta. Vuelve a autorizar la cuenta.'); }
          if (metadata.message_type === 'notification' && payload.event && !seen.has(metadata.message_id)) {
            seen.add(metadata.message_id);
            if (seen.size > 500) seen.delete([...seen][0] ?? '');
            const event = eventReaction(metadata.message_id, payload.subscription?.type ?? metadata.subscription_type ?? '', payload.event);
            if (event) await publish(event);
          }
        } catch (e) { if (active) setError(e instanceof Error ? e.message : 'No se pudo recibir la alerta.'); }
      };
      ws.onerror = () => { if (active) setStatus('Error de conexión'); };
      ws.onclose = () => { if (active) { setStatus('Reconectando…'); reconnectTimer = setTimeout(() => open(), 5000); } };
    };
    open();
    return () => { active = false; clearTimeout(timer); clearTimeout(reconnectTimer); if (current) { current.onclose = null; current.close(); } };
  }, [authorized, userId, overlayId, generation, running, publish]);
  async function connect() {
    if (!userId) { setError('Inicia sesión en el panel para autorizar Twitch.'); return; }
    const popup = window.open('', 'twitch-oauth', 'width=600,height=720');
    if (!popup) { setError('Permite ventanas emergentes para autorizar Twitch.'); return; }
    setBusy(true); setError('');
    let cleanup = () => {};
    try {
      const { authorizationUrl } = await start();
      const completion = new Promise<string>((resolve, reject) => {
        const onMessage = (event: MessageEvent) => {
          if (event.origin !== window.location.origin || event.source !== popup || event.data?.connectorId !== 'twitch') return;
          if (event.data.type === 'twitchOAuthComplete' && typeof event.data.code === 'string') { cleanup(); resolve(event.data.code); }
          if (event.data.type === 'twitchOAuthFailed') { cleanup(); reject(new Error('No se completó la autorización de Twitch.')); }
        };
        window.addEventListener('message', onMessage);
        const timer = setInterval(() => { if (popup.closed) { cleanup(); reject(new Error('Se cerró la autorización sin completarla.')); } }, 500);
        const timeout = setTimeout(() => { cleanup(); reject(new Error('La autorización ha caducado. Inténtalo otra vez.')); }, 180000);
        cleanup = () => { window.removeEventListener('message', onMessage); clearInterval(timer); clearTimeout(timeout); };
      });
      popup.location.href = authorizationUrl;
      await complete({ data: { code: await completion } });
      setAuthorized(true); setRunning(true); setGeneration(i => i + 1);
      setStatus('Twitch autorizado');
    } catch (e) { cleanup(); popup.close(); setError(e instanceof Error ? e.message : 'No se pudo conectar Twitch.'); }
    finally { setBusy(false); }
  }
  return { status: !running ? 'Alertas detenidas' : status, error, authorized, busy, events, connect, publish, running, toggleRunning: () => setRunning(v => !v) };
}
