import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
const scopes = ['bits:read', 'channel:read:subscriptions', 'channel:read:hype_train', 'moderator:read:followers'];
export const startTwitchConnect = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { authorizeAppUserOAuth } = await import('@/integrations/lovable/appUserConnector');
  const clientAPIKey = process.env['TWITCH_APP_USER_CONNECTOR_CLIENT_API_KEY'];
  if (!clientAPIKey) throw new Error('Primero configura la conexión de Twitch.');
  const request = getRequest();
  const url = new URL(request.url);
  const host = url.hostname === 'localhost' ? request.headers.get('x-forwarded-host') : null;
  return authorizeAppUserOAuth({ appUserId: context.userId, clientAPIKey, returnUrl: new URL('/api/public/oauth/twitch/return', host ? `https://${host}` : url.origin).toString(), scopes });
});
export const completeTwitchConnect = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ code: z.string().min(1).max(4096) })).handler(async ({ data, context }) => {
  const { exchangeAppUserOAuthCode } = await import('@/integrations/lovable/appUserConnector');
  const { saveConnectionKeyForUser } = await import('@/lib/appUserConnections.server');
  await saveConnectionKeyForUser(context.userId, await exchangeAppUserOAuthCode(data.code));
  return { ok: true };
});
export const twitchConnectionStatus = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { getConnectionKeyForUser } = await import('@/lib/appUserConnections.server');
  return { connected: !!(await getConnectionKeyForUser(context.userId)) };
});
export const subscribeTwitchEvents = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ sessionId: z.string().min(8).max(200), overlayId: z.uuid() })).handler(async ({ data, context }) => {
  const overlay = await context.supabase.from('overlays').select('settings').eq('id', data.overlayId).eq('owner_id', context.userId).single();
  if (overlay.error) throw overlay.error;
  const { getConnectionKeyForUser } = await import('@/lib/appUserConnections.server');
  const { callAsAppUser } = await import('@/integrations/lovable/appUserConnector');
  const key = await getConnectionKeyForUser(context.userId);
  if (!key) throw new Error('Autoriza tu cuenta de Twitch para activar las alertas.');
  async function call(path: string, init?: RequestInit) {
    const res = await callAsAppUser(key as string, path, scopes, init);
    if (!res.ok) {
      const text = await res.text();
      console.error('Twitch EventSub', res.status, text);
      if (res.status === 401) {
        let type = ''; try { type = (JSON.parse(text) as { type?: string }).type ?? ''; } catch { /* provider text */ }
        if (type.startsWith('credential_')) throw new Error('Vuelve a autorizar Twitch para renovar el acceso a las alertas.');
      }
      throw new Error(`Twitch [${res.status}]: ${text}`);
    }
    return res.json() as Promise<{ data: Array<{ id: string; login: string; display_name: string }> }>;
  }
  const users = await call('/users');
  const user = users.data[0];
  if (!user) throw new Error('Twitch no devolvió tu canal.');
  const settings = overlay.data.settings as Record<string, unknown>;
  if (String(settings['channel']).trim().toLowerCase() !== user.login.toLowerCase()) throw new Error(`La cuenta autorizada es ${user.login}. Ajusta el nombre del canal o autoriza la cuenta correcta.`);
  const subscriptions = [
    { type: 'channel.cheer', version: '1', condition: { broadcaster_user_id: user.id } },
    { type: 'channel.raid', version: '1', condition: { to_broadcaster_user_id: user.id } },
    { type: 'channel.subscribe', version: '1', condition: { broadcaster_user_id: user.id } },
    { type: 'channel.subscription.gift', version: '1', condition: { broadcaster_user_id: user.id } },
    { type: 'channel.follow', version: '2', condition: { broadcaster_user_id: user.id, moderator_user_id: user.id } },
    ...['begin', 'progress', 'end'].map(phase => ({ type: `channel.hype_train.${phase}`, version: '2', condition: { broadcaster_user_id: user.id } })),
  ];
  const failures: string[] = [];
  let subscribed = 0;
  // Twitch requires subscriptions immediately after session_welcome; parallel calls stay within its 10-second window.
  await Promise.all(subscriptions.map(async subscription => {
    try { await call('/eventsub/subscriptions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...subscription, transport: { method: 'websocket', session_id: data.sessionId } }) }); subscribed++; }
    catch (e) { failures.push(`${subscription.type}: ${e instanceof Error ? e.message : 'Error'}`); }
  }));
  return { subscribed, total: subscriptions.length, failures, channel: user.display_name };
});
