import { gateStatus } from './gate.js';
import { validate, saveVisitor } from './visitors.js';
import { cityState, CITY_SHOPS } from './city.js';
import { join, userFromRequest, publicMe, collectGrants, orderPaid, earn, eventInfo, canPreview, boards, recordVote,
  listMembers, stats, pendingIg, approveIg, saveCreator, creators, creatorFor, cleanCode } from './members.js';

import { shopProducts, product, createCart, verifyShopify } from './shop.js';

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
      const ev = eventInfo(env);
      status.event = ev;
      if (env.GATE_FORCE === 'open') { status.open = true; status.forced = true; }
      else if (env.GATE_FORCE === 'closed') status.open = false;
      else if (ev.set) {
        // Opening day: open between EVENT_OPEN_AT and EVENT_CLOSE_AT. During the Friday preview only
        // Founders Members and creators get in.
        status.open = ev.phase === 'open';
        if (ev.phase === 'preview') { const u = await userFromRequest(env, request); status.open = canPreview(u); status.previewOnly = true; }
        status.opensAt = ev.openAt; status.closesAt = ev.closeAt;
      }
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
      const m = await join(env, v.data, { character: body.character, invite: body.invite, creator: body.creator, village: body.village, source: 'gate' });
      return json({ ok: true, id: saved.id, name: v.data.name, city: v.data.city, token: m.token, me: publicMe(m.user, env) });
    }
    if (url.pathname === '/api/rsvp') {
      // Join the waitlist before the opening (same form as the gate, no 3D needed).
      if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
      if (!(request.headers.get('content-type') || '').includes('application/json')) return json({ error: 'json only' }, 415);
      if (Number(request.headers.get('content-length') || 0) > 4096) return json({ error: 'too large' }, 413);
      let body;
      try { body = await request.json(); } catch { return json({ error: 'bad json' }, 400); }
      const v = validate(body || {});
      if (!v.ok) return json({ ok: false, errors: v.errors }, 422);
      await saveVisitor(env, { ...v.data, source: 'rsvp' }, request);
      const m = await join(env, v.data, { character: body.character, invite: body.invite, creator: body.creator, source: 'rsvp' });
      return json({ ok: true, name: v.data.name, token: m.token, me: publicMe(m.user, env), isNew: m.isNew });
    }
    if (url.pathname === '/api/event') {
      if (request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
      const ev = eventInfo(env);
      let drops = null; try { drops = JSON.parse((await env.VISITORS.get('drops')) || 'null'); } catch { drops = null; }
      let rooms = null; try { rooms = JSON.parse((await env.VISITORS.get('rooms')) || 'null'); } catch { rooms = null; }
      return json({ ...ev, serverTime: new Date().toISOString(), drops: drops || { sample: true, items: [] }, rooms: rooms || { sample: true } });
    }
    if (url.pathname === '/api/boards') {
      if (request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
      return json(await boards(env));
    }
    if (url.pathname === '/api/creator') {
      if (request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
      const c = await creatorFor(env, cleanCode(url.searchParams.get('code') || ''));
      return c ? json({ name: c.name, handle: c.handle }) : json({ error: 'not found' }, 404);
    }
    if (url.pathname === '/api/room') {
      // Friends Room and Creator Room: only for members who unlocked them.
      const u = await userFromRequest(env, request);
      if (!u) return json({ error: 'sign in first' }, 401);
      const me = publicMe(u, env), which = url.searchParams.get('id');
      if (which === 'friends') {
        if (!me.rooms.friends) return json({ locked: true }, 403);
        let r = null; try { r = JSON.parse((await env.VISITORS.get('room:friends')) || 'null'); } catch { r = null; }
        return json(r || { sample: true });
      }
      if (which === 'creator') {
        if (!me.rooms.creator) return json({ locked: true }, 403);
        const c = await creatorFor(env, u.creator || u.creatorCode);
        return json(c ? { name: c.name, handle: c.handle, liveUrl: c.liveUrl, liveAt: c.liveAt } : { sample: true });
      }
      return json({ error: 'not found' }, 404);
    }
    if (url.pathname === '/api/ics') {
      const ev = eventInfo(env);
      if (!ev.set) return json({ error: 'date not set' }, 404);
      const f = (iso) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      const site = env.PUBLIC_URL || 'https://kollab-la.com/pages/city';
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KOLLAB//City//EN', 'BEGIN:VEVENT', `UID:kollab-city-${f(ev.openAt)}@kollab-la.com`,
        `DTSTAMP:${f(new Date().toISOString())}`, `DTSTART:${f(ev.openAt)}`, `DTEND:${f(ev.closeAt)}`, `SUMMARY:${ev.name}`,
        `DESCRIPTION:The Secret Gate opens. ${site}`, `URL:${site}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      return new Response(ics, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'attachment; filename="kollab-city.ics"' } });
    }
    if (url.pathname === '/api/city') {
      if (request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
      const id = url.searchParams.get('id') || 'seongsu';
      if (!CITY_SHOPS[id]) return json({ error: 'not found' }, 404);
      return json(await cityState(env, id));
    }
    if (url.pathname === '/api/me') {
      const u = await userFromRequest(env, request);
      if (!u) return json({ error: 'sign in at the gate' }, 401);
      // Read only: the look and the name come from the check-in form, so there is nothing to change here.
      if (request.method === 'GET') { const extra = await collectGrants(env, u); return json({ ...publicMe(u, env), extra }); }
      return json({ error: 'method not allowed' }, 405);
    }
    if (url.pathname === '/api/earn') {
      if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
      const u = await userFromRequest(env, request);
      if (!u) return json({ error: 'sign in at the gate' }, 401);
      let body; try { body = await request.json(); } catch { return json({ error: 'bad json' }, 400); }
      const type = String(body?.type || ''), ref = String(body?.ref || '').slice(0, 40);
      const shops = new Set(Object.values(CITY_SHOPS).flat().map((s) => (typeof s === 'string' ? s : s.id)));
      const r = await earn(env, u, type, ref, shops);
      if (!r.ok) return json({ error: 'unknown action' }, 422);
      if (type === 'vote') await recordVote(env, u, ref);
      return json({ ...r, me: publicMe(u, env) });
    }
    if (url.pathname === '/api/shop' || url.pathname === '/api/product') {
      if (request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
      try {
        const d = url.pathname === '/api/shop' ? await shopProducts(env, url.searchParams.get('id') || '') : await product(env, url.searchParams.get('handle') || '');
        return d ? json(d) : json({ error: 'not found' }, 404);
      } catch (e) { console.error('shop', e.message); return json({ error: 'The store is not answering. Try again in a moment.' }, 502); }
    }
    if (url.pathname === '/api/cart') {
      if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
      if (Number(request.headers.get('content-length') || 0) > 8192) return json({ error: 'too large' }, 413);
      let body; try { body = await request.json(); } catch { return json({ error: 'bad json' }, 400); }
      const u = await userFromRequest(env, request);
      try {
        const c = await createCart(env, body, u && u.inviteCode, request.headers.get('cf-connecting-ip'));
        return json(c, c.error ? 422 : 200);
      } catch (e) { console.error('cart', e.message); return json({ error: 'The store is not answering. Try again in a moment.' }, 502); }
    }
    if (url.pathname === '/api/shopify/order') {
      // Off until the Worker secret SHOPIFY_WEBHOOK_SECRET is set. Orders hold personal data: never log the body.
      if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
      const raw = await request.arrayBuffer();
      if (!(await verifyShopify(env.SHOPIFY_WEBHOOK_SECRET, raw, request.headers.get('x-shopify-hmac-sha256')))) return json({ error: 'not allowed' }, 401);
      let order; try { order = JSON.parse(new TextDecoder().decode(raw)); } catch { return json({ error: 'bad json' }, 400); }
      await orderPaid(env, order);
      return json({ ok: true });
    }
    if (url.pathname === '/api/live') {
      if (request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
      const ids = Object.keys(CITY_SHOPS);
      const all = await Promise.all(ids.map((id) => cityState(env, id)));
      return json(Object.fromEntries(ids.map((id, i) => [id, { sample: !!all[i].sample, shops: all[i].shops }])));
    }
    if (url.pathname.startsWith('/api/admin/')) {
      // KOLLAB team only: Worker secret ADMIN_KEY, sent as the x-admin-key header.
      if (!env.ADMIN_KEY || !same(request.headers.get('x-admin-key') || '', env.ADMIN_KEY)) return json({ error: 'not allowed' }, 401);
      const op = url.pathname.slice('/api/admin/'.length);
      let body = null; if (request.method === 'POST') { try { body = await request.json(); } catch { return json({ error: 'bad json' }, 400); } }
      if (op === 'stats') { const ms = await listMembers(env); return json({ ...stats(env, ms), event: eventInfo(env), creators: (await boards(env)).creators }); }
      if (op === 'ig') { if (body) return json({ ok: await approveIg(env, String(body.uid || ''), !!body.ok) }); return json(await pendingIg(env)); }
      if (op === 'creators') { if (body) return json(await saveCreator(env, body)); return json(await creators(env)); }
      const KV_DOCS = { drops: 'drops', rooms: 'room:friends', live: null };
      if (op === 'doc') {
        // small JSON documents the team edits: drops, friends room, live schedules per village, secret codes
        const key = String((body || {}).key || url.searchParams.get('key') || '');
        const ok = KV_DOCS[key] !== undefined || /^live:(seongsu|hongdae|euljiro|cheongdam|jeju)$/.test(key) || /^secret:[A-Z0-9-]{3,20}$/.test(key);
        if (!ok) return json({ error: 'unknown document' }, 422);
        const k = KV_DOCS[key] || key;
        if (body && 'value' in body) {
          if (body.value === null) await env.VISITORS.delete(k);
          else await env.VISITORS.put(k, JSON.stringify(body.value));
          return json({ ok: true });
        }
        const raw = await env.VISITORS.get(k); return json({ key, value: raw ? JSON.parse(raw) : null });
      }
      if (op === 'secrets') { const r = await env.VISITORS.list({ prefix: 'secret:', limit: 200 }); return json(r.keys.map((k) => k.name.slice(7))); }
      return json({ error: 'not found' }, 404);
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS.fetch(request);
  },
};
