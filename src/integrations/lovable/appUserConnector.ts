/** Server-only connector transport. Import only inside server handlers. */
function apiKey() {
  const key = process.env['LOVABLE_API_KEY'];
  if (!key) throw new Error('La conexión de Twitch no está configurada.');
  return key;
}
const base = 'https://connector-gateway.lovable.dev';
export async function authorizeAppUserOAuth(params: { appUserId: string; clientAPIKey: string; returnUrl: string; scopes: string[] }) {
  const res = await fetch(`${base}/api/v1/app-users/oauth2/authorize`, {
    method: 'POST', headers: { Authorization: `Bearer ${apiKey()}`, 'X-Client-Api-Key': params.clientAPIKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ connector_id: 'twitch', app_user_id: params.appUserId, return_url: params.returnUrl, credentials_configuration: { scopes: params.scopes } }),
  });
  if (!res.ok) { const text = await res.text(); console.error('Twitch OAuth', res.status, text); throw new Error(`Twitch [${res.status}]: ${text}`); }
  const body = await res.json() as { authorization_url?: string };
  if (!body.authorization_url) throw new Error('Twitch no devolvió una dirección de autorización.');
  return { authorizationUrl: body.authorization_url };
}
export async function exchangeAppUserOAuthCode(code: string) {
  const res = await fetch(`${base}/api/v1/app-users/oauth2/exchange`, { method: 'POST', headers: { Authorization: `Bearer ${apiKey()}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
  if (!res.ok) { const text = await res.text(); console.error('Twitch exchange', res.status, text); throw new Error(`Twitch [${res.status}]: ${text}`); }
  const body = await res.json() as { api_key?: string; connector_id?: string };
  if (!body.api_key || body.connector_id !== 'twitch') throw new Error('La autorización recibida no corresponde a Twitch.');
  return body.api_key;
}
export async function callAsAppUser(connectionAPIKey: string, path: string, scopes: string[], init?: RequestInit) {
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${apiKey()}`);
  headers.set('X-Connection-Api-Key', connectionAPIKey);
  headers.set('X-Lovable-Required-Scopes', scopes.join(' '));
  return fetch(`${base}/twitch${path}`, { ...init, headers });
}
