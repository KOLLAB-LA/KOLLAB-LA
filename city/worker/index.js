import { gateStatus } from './gate.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

// Constant-time comparison for the preview key.
function same(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/gate') {
      if (request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
      const status = gateStatus(Date.now(), {
        timeZone: env.GATE_TIMEZONE || 'America/Los_Angeles',
        day: Number(env.GATE_DAY ?? 6),
        openHour: Number(env.GATE_OPEN_HOUR ?? 10),
        closeHour: Number(env.GATE_CLOSE_HOUR ?? 22),
      });
      const preview = url.searchParams.get('preview');
      if (preview === 'open' && env.PREVIEW_KEY && same(url.searchParams.get('key') || '', env.PREVIEW_KEY)) {
        status.open = true; status.preview = 'open';
      } else if (preview === 'closed') {
        status.open = false; status.preview = 'closed';
      }
      return json(status);
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS.fetch(request);
  },
};
