import { gateStatus } from './gate.js';
import { validate, saveVisitor } from './visitors.js';
import { cityState, CITY_SHOPS } from './city.js';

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
        openHour: Number(env.GATE_OPEN_HOUR ?? 13),
        closeHour: Number(env.GATE_CLOSE_HOUR ?? 17),
      });
      // GATE_FORCE="open" keeps the gate open for everyone (no Saturday countdown); "closed" keeps it shut;
      // empty = follow the Saturday schedule.
      if (env.GATE_FORCE === 'open') { status.open = true; status.forced = true; }
      else if (env.GATE_FORCE === 'closed') status.open = false;
      const preview = url.searchParams.get('preview');
      if (preview === 'open' && env.PREVIEW_KEY && same(url.searchParams.get('key') || '', env.PREVIEW_KEY)) {
        status.open = true; status.preview = 'open';
      } else if (preview === 'closed') {
        status.open = false; status.preview = 'closed';
      }
      status.openHour = Number(env.GATE_OPEN_HOUR ?? 13); status.closeHour = Number(env.GATE_CLOSE_HOUR ?? 17);
      return json(status);
    }
    if (url.pathname === '/api/visitors') {
      if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
      if (!(request.headers.get('content-type') || '').includes('application/json')) return json({ error: 'json only' }, 415);
      if (Number(request.headers.get('content-length') || 0) > 4096) return json({ error: 'too large' }, 413);
      let body;
      try { body = await request.json(); } catch { return json({ error: 'bad json' }, 400); }
      const v = validate(body || {});
      if (!v.ok) return json({ ok: false, errors: v.errors }, 422);
      const saved = await saveVisitor(env, v.data, request);
      return json({ ok: true, id: saved.id, name: v.data.name, city: v.data.city });
    }
    if (url.pathname === '/api/city') {
      if (request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
      const id = url.searchParams.get('id') || 'seongsu';
      if (!CITY_SHOPS[id]) return json({ error: 'not found' }, 404);
      return json(await cityState(env, id));
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS.fetch(request);
  },
};
