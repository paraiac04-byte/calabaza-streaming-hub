import { createFileRoute } from '@tanstack/react-router';
// Public callback carries only a one-time code. Credential exchange requires the opener's authenticated server function.
export const Route = createFileRoute('/api/public/oauth/twitch/return')({ server: { handlers: { GET: ({ request }) => {
  const url = new URL(request.url);
  const success = url.searchParams.get('success') === 'true';
  const code = url.searchParams.get('code');
  const result = { type: success && code ? 'twitchOAuthComplete' : 'twitchOAuthFailed', connectorId: url.searchParams.get('connector_id'), code: success ? code : null };
  const safe = JSON.stringify(result).replace(/</g, '\\u003c');
  return new Response(`<!doctype html><html lang="es"><head><title>Conexión de Twitch · Calabaza Live</title></head><body><p>${success && code ? 'Autorización recibida. Volviendo al panel…' : 'No se completó la conexión. Vuelve al panel e inténtalo de nuevo.'}</p><script>if(window.opener){window.opener.postMessage(${safe},window.location.origin)}window.close();</script></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
} } } });
