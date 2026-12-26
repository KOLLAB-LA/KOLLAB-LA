// Members: one account per email. Character, KOLLAB coins, passport stamps, tier, RSVP and waitlist,
// friend invites, creator codes, rooms, votes, secret codes, Instagram posts and time spent.
// Rules follow "KOLLAB City Master Plan V3" and "KOLLAB City 1차 오픈" (Dec 19, 2026):
//   100 coins = $1. One pop-up pays at most COINS_POPUP_CAP (3,500 = $35). RSVP-period coins and purchases don't count toward it.
//   Coins are only given here, on the server, and each reason pays once (per pop-up or per account).
//   Amounts are proposals until KOLLAB confirms them (COINS_CONFIRMED).
// Storage: VISITORS KV. Every member key starts with the season prefix (MEMBER_SEASON) so a test season can be left
// behind without deleting anything. Personal data: never log it.
//   <s>user:<uid>  (metadata = small summary for dashboards)  <s>email:<sha>  <s>tok:<sha>  <s>code:<KC-XXXX>
//   <s>grant:<uid>:<id>  coins waiting for a member because of someone else (friend, order); paid in once on their next visit
//   <s>count:members  <s>count:rsvp   <s>creator:<CODE>  <s>pending:ig:<uid>:<n>

import { trialOn, ticketsEach, makeTickets } from './pass.js';
import { isOpen } from './villages.js';

// Look ids (storage keys only). A look is chosen once at the first check-in and stays; people are known by their own name.
export const CHARACTERS = ['mina', 'jun', 'sora', 'hana', 'dohyun', 'yuna'];
export const VILLAGE_IDS = ['seongsu', 'hongdae', 'euljiro', 'cheongdam', 'jeju'];
export const STAMPS = [...VILLAGE_IDS, 'live', 'friend', 'vote', 'opening', 'qr'];
const OPEN_VILLAGES = VILLAGE_IDS.filter(isOpen); // a stamp or coins only for a village people can visit
const ACTIVE_STAMPS = [...OPEN_VILLAGES, 'live', 'friend', 'vote', 'opening'];
const TIERS = [{ id: 'Explorer', visits: 0 }, { id: 'Insider', visits: 3 }, { id: 'VIP', visits: 8 }];

const enc = new TextEncoder();
export async function sha(s) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const rand = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; };
const token = () => [...rand(24)].map((b) => b.toString(16).padStart(2, '0')).join('');
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => 'KC-' + [...rand(4)].map((b) => ALPH[b % ALPH.length]).join('');
const laDay = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
const P = (env) => (env.MEMBER_SEASON ? env.MEMBER_SEASON + ':' : '');
export const cleanCode = (v, n = 16) => (typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, n) : '');

export function coinRules(env) {
  const n = (k, d) => Number(env[k] ?? d);
  return {
    sample: env.COINS_CONFIRMED !== 'yes',
    perDollar: 100,
    popupCap: n('COINS_POPUP_CAP', 3500),
    signup: n('COINS_SIGNUP', 300), calendar: n('COINS_CALENDAR', 50), sms: n('COINS_SMS', 100), igPost: n('COINS_IG_POST', 200),
    friendRsvp: n('COINS_FRIEND_RSVP', 100), friendRsvpMax: n('COINS_FRIEND_RSVP_MAX', 3),
    checkin: n('COINS_CHECKIN', 100), shop: n('COINS_SHOP', 20), village: n('COINS_VILLAGE', 100),
    live: n('COINS_LIVE', 50), liveMax: n('COINS_LIVE_MAX', 300), vote: n('COINS_VOTE', 20),
    // Bringing a friend is always the biggest single reward: 100 when they join + 400 when they walk into the city,
    // and 500 more on their first order.
    friendEnter: n('COINS_FRIEND_ENTER', 400), invite: n('COINS_INVITE', 500),
    together: n('COINS_TOGETHER', 50), togetherMax: n('COINS_TOGETHER_MAX', 3),
    // No limit on purchase coins, per order or per pop-up (Chloe, Dec 23).
    perDollarSpent: n('COINS_PER_DOLLAR_SPENT', 5), orders: !!env.SHOPIFY_WEBHOOK_SECRET,
    passport: n('COINS_PASSPORT', 200), passportAt: 5,
    founders: n('FOUNDERS_LIMIT', 100), waitlistBump: n('WAITLIST_BUMP', 20),
  };
}

// ---------- event window (the opening day) ----------
// EVENT_OPEN_AT / EVENT_CLOSE_AT / EVENT_PREVIEW_AT are ISO times; empty = date not set yet.
export function eventInfo(env, now = Date.now()) {
  const t = (k) => (env[k] ? Date.parse(env[k]) : NaN);
  const open = t('EVENT_OPEN_AT'), close = t('EVENT_CLOSE_AT'), preview = t('EVENT_PREVIEW_AT');
  const set = Number.isFinite(open) && Number.isFinite(close);
  const pvEnd = Number.isFinite(t('EVENT_PREVIEW_END_AT')) ? t('EVENT_PREVIEW_END_AT') : open;
  let phase = 'unset';
  if (set) {
    if (now >= close) phase = 'after';
    else if (now >= open) phase = 'open';
    else if (Number.isFinite(preview) && now >= preview && now < pvEnd) phase = 'preview';
    else phase = 'before';
  }
  return {
    set, phase, name: env.EVENT_NAME || 'KOLLAB City Opening Day',
    openAt: set ? new Date(open).toISOString() : null, closeAt: set ? new Date(close).toISOString() : null,
    previewAt: Number.isFinite(preview) ? new Date(preview).toISOString() : null,
    previewEndAt: env.EVENT_PREVIEW_END_AT || null,
    dropMinute: Number(env.DROP_MINUTE ?? 6),
  };
}
const popupId = (env, now) => env.POPUP_ID || laDay(now);

// ---------- storage ----------
export async function getUser(env, uid) { const s = await env.VISITORS.get(`${P(env)}user:${uid}`); return s ? JSON.parse(s) : null; }
function summary(u) {
  // ≤1KB summary kept as KV metadata, so dashboards and leaderboards can list members without reading each one.
  const pops = Object.keys(u.popups || {}).filter((k) => u.popups[k].checkin).sort();
  const p = pops.length ? u.popups[pops[pops.length - 1]] : null;
  return {
    c: u.city || '', r: u.rsvpNo || 0, cr: u.creator || '', f: u.founder ? 1 : 0, inv: u.invitedBy ? 1 : 0, fr: u.friendRsvps || 0,
    v: pops.slice(-6), live: p && p.liveSeen ? 1 : 0, min: p ? Math.min(999, p.minutes || 0) : 0,
    ig: (u.igPosts || []).length, iga: (u.igPosts || []).filter((x) => x.status === 'approved').length,
    s: u.since ? u.since.slice(0, 10) : '', o: (u.orders || []).length, coins: u.coins || 0, p: u.pass ? u.pass.via : '',
  };
}
async function putUser(env, u) { await env.VISITORS.put(`${P(env)}user:${u.id}`, JSON.stringify(u), { metadata: summary(u) }); }
async function bump(env, key) { const k = `${P(env)}count:${key}`; const n = Number((await env.VISITORS.get(k)) || 0) + 1; await env.VISITORS.put(k, String(n)); return n; }
export async function userByEmail(env, email) { const uid = await lookup(env, 'email', await sha('email:' + email)); return uid ? getUser(env, uid) : null; }
async function lookup(env, kind, id) { return env.VISITORS.get(`${P(env)}${kind}:${id}`); }

// ---------- coins & stamps ----------
function popupRec(u, env, now) {
  const pid = popupId(env, now);
  if (!u.popups) u.popups = {};
  return u.popups[pid] || (u.popups[pid] = { earned: 0, shops: [], live: 0, lastLive: 0, checkin: false, minutes: 0, lastPing: 0 });
}
// capped = counts toward the per-pop-up cap. RSVP-period coins are not capped.
function give(u, env, now, coins, type, note, { capped = true } = {}) {
  const rules = coinRules(env);
  let amt = coins;
  if (capped) { const p = popupRec(u, env, now); amt = Math.max(0, Math.min(coins, rules.popupCap - p.earned)); p.earned += amt; }
  if (amt <= 0) return 0;
  u.coins = (u.coins || 0) + amt;
  u.ledger = [{ at: new Date(now).toISOString(), type, coins: amt, note }, ...(u.ledger || [])].slice(0, 150);
  return amt;
}
function stamp(u, env, now, id) {
  if (!STAMPS.includes(id)) return false;
  u.stamps = u.stamps || {};
  if (u.stamps[id]) return false;
  u.stamps[id] = new Date(now).toISOString().slice(0, 10);
  const got = ACTIVE_STAMPS.filter((s) => u.stamps[s]).length, rules = coinRules(env);
  if (got >= rules.passportAt && !u.passportBonus) { u.passportBonus = true; give(u, env, now, rules.passport, 'passport', `${rules.passportAt} passport stamps`); }
  return true;
}

// ---------- coins that come from someone else ----------
// Two people's actions can land at the same second, so nobody ever writes into another member's record.
// Instead a small "grant" is left for them, and their own next visit pays it in exactly once.
async function leaveGrant(env, uid, id, g) { await env.VISITORS.put(`${P(env)}grant:${uid}:${id}`, JSON.stringify(g), { expirationTtl: 60 * 60 * 24 * 365 }); }
export async function collectGrants(env, u) {
  const pre = `${P(env)}grant:${u.id}:`, r = await env.VISITORS.list({ prefix: pre, limit: 50 });
  if (!r.keys.length) return [];
  const now = Date.now(), rules = coinRules(env), paid = [], add = (coins, type, note, o) => { const a = give(u, env, now, coins, type, note, o); if (a) paid.push({ coins: a, note }); };
  u.grants = u.grants || [];
  // friends first, so a friend's later steps find them in the list
  const old = [], keys = r.keys.sort((a, b) => b.name.includes(':join-') - a.name.includes(':join-'));
  for (const k of keys) {
    const id = k.name.slice(pre.length);
    // Already in the saved record: safe to throw away. (Deleting right after paying could lose it if two requests overlap.)
    if (u.grants.includes(id)) { old.push(k.name); continue; }
    let g; try { g = JSON.parse(await env.VISITORS.get(k.name)); } catch { g = null; }
    if (!g) continue;
    u.grants = [id, ...u.grants].slice(0, 1000);
    if (g.t === 'join') {
      u.invites = [{ id: g.id, name: g.name, city: g.city, at: g.at, ticket: g.ticket || '', status: u.grants.includes(`enter-${g.id}`) ? 'entered' : 'joined' }, ...(u.invites || [])].slice(0, 300);
      u.friendRsvps = (u.friendRsvps || 0) + 1;
      if (u.friendRsvps <= rules.friendRsvpMax) add(rules.friendRsvp, 'friend', `${g.name} joined with your ${g.ticket ? 'ticket' : 'code'}`, { capped: false });
      stamp(u, env, now, 'friend');
    } else if (g.t === 'enter') {
      const f = (u.invites || []).find((x) => x.id === g.id); if (f) f.status = 'entered';
      u.friendEnters = (u.friendEnters || 0) + 1;
      if (u.friendEnters <= rules.friendRsvpMax) add(rules.friendEnter, 'friend', `${g.name} walked into the city`);
    } else if (g.t === 'order') {
      u.orders = [{ name: g.name, total: g.total, at: g.at }, ...(u.orders || [])].slice(0, 50);
      add(g.coins, 'order', `Order ${g.name}`, { capped: false });
    } else if (g.t === 'friendorder') add(rules.invite, 'friend', `${g.name} made a first order`, { capped: false });
  }
  if (old.length < keys.length) await putUser(env, u);
  await Promise.all(old.map((n) => env.VISITORS.delete(n)));
  return paid;
}
// A paid Shopify order that was started inside the city (checked in worker/index.js).
export async function orderPaid(env, order) {
  const attr = (order.note_attributes || []).find((a) => a && a.name === 'KOLLAB City code');
  const uid = attr && (await lookup(env, 'code', cleanCode(attr.value, 8)));
  if (!uid || !order.id || order.test) return false;
  const rules = coinRules(env), spent = Math.max(0, Number(order.current_subtotal_price ?? order.subtotal_price) || 0);
  const at = new Date().toISOString();
  await leaveGrant(env, uid, `order-${order.id}`, { t: 'order', name: String(order.name || '').slice(0, 20), total: '$' + spent.toFixed(2), at, coins: Math.floor(spent * rules.perDollarSpent) });
  const u = await getUser(env, uid);
  if (u && u.invitedBy && spent > 0) await leaveGrant(env, u.invitedBy.id, `first-${uid}`, { t: 'friendorder', id: uid, name: u.name });
  return true;
}
// Friends in the city at the same time: both get coins, once per friend per pop-up.
const HERE_MS = 200000; // a ping comes every minute; storage can lag about a minute
async function together(env, u, p, now) {
  const rules = coinRules(env); p.together = p.together || [];
  const ids = [...(u.invitedBy ? [u.invitedBy.id] : []), ...(u.invites || []).map((x) => x.id)].filter((id) => id && !p.together.includes(id)).slice(0, 12);
  if (!ids.length || p.together.length >= rules.togetherMax) return [];
  const friends = await Promise.all(ids.map((id) => getUser(env, id))), out = [];
  for (const f of friends) {
    const last = f && f.popups && f.popups[popupId(env, now)]?.lastPing;
    if (!last || now - last > HERE_MS || p.together.length >= rules.togetherMax) continue;
    p.together.push(f.id);
    const note = `You and ${f.name} are here together`, a = give(u, env, now, rules.together, 'together', note);
    if (a) out.push({ coins: a, note });
  }
  return out;
}

// ---------- join (RSVP or gate check-in) ----------
// source 'rsvp' = joined the waitlist before the opening; 'gate' = checked in at the Secret Gate.
export async function join(env, data, { character, invite, creator, village, pass, source = 'gate' }) {
  const now = Date.now(), at = new Date(now).toISOString(), rules = coinRules(env), ev = eventInfo(env, now);
  const eh = await sha('email:' + data.email);
  let uid = await lookup(env, 'email', eh);
  let u = uid ? await getUser(env, uid) : null;
  const isNew = !u, notes = [];
  if (isNew) {
    uid = crypto.randomUUID();
    let code = newCode();
    for (let i = 0; i < 4 && (await lookup(env, 'code', code)); i++) code = newCode();
    u = { id: uid, since: at, inviteCode: code, coins: 0, ledger: [], orders: [], invites: [], stamps: {}, popups: {}, visits: 0, items: [], badges: [], igPosts: [] };
    await env.VISITORS.put(`${P(env)}email:${eh}`, uid);
    await env.VISITORS.put(`${P(env)}code:${code}`, uid);
    u.memberNo = await bump(env, 'members');
    give(u, env, now, rules.signup, 'signup', 'Joined KOLLAB City', { capped: false });
  }
  Object.assign(u, { name: data.name, email: data.email, city: data.city });
  // The look is picked once and never changes (Chloe, Dec 23).
  if (!u.character) u.character = CHARACTERS.includes(character) ? character : 'mina';

  // RSVP before the opening: waitlist number, Founders Member badge, RSVP avatar item.
  if (!u.rsvpNo && (source === 'rsvp' || ev.phase === 'before' || ev.phase === 'unset' || ev.phase === 'preview')) {
    u.rsvpNo = await bump(env, 'rsvp'); u.rsvpAt = at;
    if (!u.items.includes('gatekey')) u.items.push('gatekey');
    if (u.rsvpNo <= rules.founders && !u.founder) { u.founder = true; u.badges.push('founder'); notes.push('founder'); }
  }
  // Text alerts: coins once, only with consent (the form requires the box when a phone is given).
  if (data.phone && data.smsConsent && !u.sms) { u.sms = true; give(u, env, now, rules.sms, 'sms', 'Turned on text alerts', { capped: false }); }

  // Creator code: the creator's fan. Counts once, for a new member only.
  const cc = cleanCode(creator);
  if (isNew && cc) {
    const c = await lookup(env, 'creator', cc);
    if (c) u.creator = cc;
  }
  // First time in the trial pop-up: remember how they came in and give them their own tickets for friends.
  if (pass && !u.pass) {
    u.pass = { via: pass.via, code: pass.code, at };
    u.tickets = await makeTickets(env, uid);
    if (pass.via === 'ticket' && !u.enterPaid) {
      const inv = await getUser(env, pass.owner);
      if (inv) {
        u.invitedBy = { id: inv.id, name: inv.name };
        await leaveGrant(env, inv.id, `join-${uid}`, { t: 'join', id: uid, name: data.name, city: data.city, at, ticket: pass.code });
      }
    }
  }
  // Friend's invite code (used when the trial is off): counts once, for a new member only, and never for yourself.
  const code = cleanCode(invite, 8);
  if (isNew && code && !trialOn(env)) {
    const inviterId = await lookup(env, 'code', code);
    if (inviterId && inviterId !== uid) {
      const inv = await getUser(env, inviterId);
      if (inv) {
        u.invitedBy = { id: inv.id, name: inv.name };
        await leaveGrant(env, inv.id, `join-${uid}`, { t: 'join', id: uid, name: data.name, city: data.city, at });
      }
    }
  }
  if (source === 'gate') {
    const p = popupRec(u, env, now);
    if (!p.checkin) {
      give(u, env, now, rules.checkin, 'checkin', 'Pop-up check-in');
      p.checkin = true; u.visits = (u.visits || 0) + 1;
    }
    // The friend really came in: now the person who invited them gets the big reward.
    if (u.invitedBy && !u.enterPaid) { u.enterPaid = true; await leaveGrant(env, u.invitedBy.id, `enter-${uid}`, { t: 'enter', id: uid, name: data.name }); }
    if (ev.phase === 'open' || ev.phase === 'preview') stamp(u, env, now, 'opening');
    if (OPEN_VILLAGES.includes(village)) stamp(u, env, now, village);
  }
  await putUser(env, u);
  const tok = token();
  await env.VISITORS.put(`${P(env)}tok:${await sha('tok:' + tok)}`, uid, { expirationTtl: 60 * 60 * 24 * 180 });
  return { token: tok, user: u, isNew, notes };
}

export async function userFromRequest(env, request) {
  const m = /^Bearer ([a-f0-9]{48})$/.exec(request.headers.get('authorization') || '');
  if (!m) return null;
  const uid = await lookup(env, 'tok', await sha('tok:' + m[1]));
  return uid ? getUser(env, uid) : null;
}
// Early entry during the Friday preview: Founders Members and creators.
export const canPreview = (u) => !!(u && (u.founder || u.role === 'creator'));

// ---------- things that happen ----------
//   shop:<id> panel open 10s+ · village:<id> arrival · live:<shop> 5 min watching · calendar · vote:<shop>
//   secret:<CODE> said by the host on a live · igpost:<url> Instagram post (waits for KOLLAB's OK) · ping (time spent)
export async function earn(env, u, type, ref, validShops) {
  // RSVP only, not inside the trial yet: nothing in the city counts.
  if (trialOn(env) && !u.pass && !['calendar', 'igpost'].includes(type)) return { ok: false };
  const now = Date.now(), rules = coinRules(env), p = popupRec(u, env, now);
  let got = 0, stamped = false, msg = '', extra = [];
  if (type === 'shop') {
    if (!validShops.has(ref)) return { ok: false };
    if (!p.shops.includes(ref)) { p.shops.push(ref); got = give(u, env, now, rules.shop, 'shop', 'Visited a new shop'); }
  } else if (type === 'village') {
    if (!OPEN_VILLAGES.includes(ref)) return { ok: false };
    stamped = stamp(u, env, now, ref);
    u.villagesPaid = u.villagesPaid || [];
    if (!u.villagesPaid.includes(ref) && ref !== 'seongsu') { u.villagesPaid.push(ref); got = give(u, env, now, rules.village, 'village', `First trip to ${ref[0].toUpperCase() + ref.slice(1)}`); }
  } else if (type === 'live') {
    if (!validShops.has(ref)) return { ok: false };
    stamped = stamp(u, env, now, 'live'); p.liveSeen = true;
    if (now - (p.lastLive || 0) >= 5 * 60000 - 5000 && p.live < rules.liveMax) {
      p.lastLive = now; const a = give(u, env, now, Math.min(rules.live, rules.liveMax - p.live), 'live', 'Watched a live show (5 min)'); p.live += a; got = a;
    }
  } else if (type === 'calendar') {
    if (!u.calendar) { u.calendar = true; got = give(u, env, now, rules.calendar, 'calendar', 'Added the opening to a calendar', { capped: false }); }
  } else if (type === 'vote') {
    if (!validShops.has(ref)) return { ok: false };
    const pid = popupId(env, now);
    u.votes = u.votes || {};
    const first = !u.votes[pid];
    u.votes[pid] = ref;
    if (first) { stamped = stamp(u, env, now, 'vote'); got = give(u, env, now, rules.vote, 'vote', 'Voted for the best shop'); }
    msg = first ? 'voted' : 'changed';
  } else if (type === 'secret') {
    const code = cleanCode(ref, 20);
    const raw = code && (await env.VISITORS.get(`secret:${code}`));
    if (!raw) return { ok: true, coins: 0, msg: 'wrong' };
    let s; try { s = JSON.parse(raw); } catch { return { ok: true, coins: 0, msg: 'wrong' }; }
    if (s.until && now > Date.parse(s.until)) return { ok: true, coins: 0, msg: 'expired' };
    u.secrets = u.secrets || [];
    if (u.secrets.includes(code)) return { ok: true, coins: 0, msg: 'used' };
    u.secrets.push(code);
    got = give(u, env, now, Math.min(400, Number(s.coins) || 0), 'secret', 'Secret code from a live show'); msg = 'ok';
  } else if (type === 'igpost') {
    const url = String(ref || '').trim();
    if (!/^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._/?=&-]{3,200}$/.test(url)) return { ok: true, coins: 0, msg: 'badurl' };
    u.igPosts = u.igPosts || [];
    if (u.igPosts.some((x) => x.status !== 'rejected')) return { ok: true, coins: 0, msg: 'already' };
    u.igPosts.push({ url, at: new Date(now).toISOString(), status: 'pending' });
    await env.VISITORS.put(`${P(env)}pending:ig:${u.id}`, url);
    msg = 'pending';
  } else if (type === 'ping') {
    // one ping a minute while the city is open on screen; used for "average time spent"
    if (now - (p.lastPing || 0) >= 50000) { p.lastPing = now; p.minutes = (p.minutes || 0) + 1; extra = await together(env, u, p, now); }
  } else return { ok: false };
  await putUser(env, u);
  if (type === 'ping') extra = extra.concat(await collectGrants(env, u));
  return { ok: true, coins: got, stamped, msg, extra };
}

// ---------- lists (leaderboards and the admin dashboard) ----------
// Lists member summaries from KV metadata: 1,000 per call.
export async function listMembers(env, max = 20000) {
  const out = []; let cursor;
  do {
    const r = await env.VISITORS.list({ prefix: `${P(env)}user:`, cursor, limit: 1000 });
    for (const k of r.keys) out.push({ id: k.name.slice(`${P(env)}user:`.length), ...(k.metadata || {}) });
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor && out.length < max);
  return out;
}
export async function creators(env) {
  const r = await env.VISITORS.list({ prefix: `${P(env)}creator:`, limit: 200 });
  const all = await Promise.all(r.keys.map(async (k) => { try { return { code: k.name.split(':').pop(), ...JSON.parse(await env.VISITORS.get(k.name)) }; } catch { return null; } }));
  return all.filter(Boolean);
}
// Public boards: city battle, creator ranking, best-shop vote. Cached for a minute.
export async function boards(env) {
  const key = `${P(env)}cache:boards`;
  const hit = await env.VISITORS.get(key, { cacheTtl: 60 });
  if (hit) { const b = JSON.parse(hit); if (Date.now() - Date.parse(b.at) < 60000) return b; }
  const ms = await listMembers(env);
  const cities = {}, byCreator = {};
  for (const m of ms) { if (m.r) { cities[m.c || 'Somewhere else'] = (cities[m.c || 'Somewhere else'] || 0) + 1; } if (m.cr) byCreator[m.cr] = (byCreator[m.cr] || 0) + 1; }
  const cr = await creators(env);
  const votes = await voteCounts(env);
  const b = {
    at: new Date().toISOString(), rsvps: ms.filter((m) => m.r).length,
    cities: Object.entries(cities).map(([city, n]) => ({ city, n })).sort((a, b2) => b2.n - a.n),
    creators: cr.filter((c) => c.public !== false).map((c) => ({ name: c.name, handle: c.handle || '', n: byCreator[c.code] || 0 })).sort((a, b2) => b2.n - a.n).slice(0, 20),
    votes,
  };
  await env.VISITORS.put(key, JSON.stringify(b), { expirationTtl: 300 });
  return b;
}
async function voteCounts(env) {
  // votes live inside each member record; summarize from the members who voted this pop-up
  const pid = popupId(env, Date.now()), counts = {};
  const r = await env.VISITORS.list({ prefix: `${P(env)}vote:${pid}:`, limit: 1000 });
  for (const k of r.keys) { const shop = k.metadata && k.metadata.s; if (shop) counts[shop] = (counts[shop] || 0) + 1; }
  return Object.entries(counts).map(([shop, n]) => ({ shop, n })).sort((a, b) => b.n - a.n);
}
export async function recordVote(env, u, shop) {
  const pid = popupId(env, Date.now());
  await env.VISITORS.put(`${P(env)}vote:${pid}:${u.id}`, '1', { metadata: { s: shop } });
}

// ---------- what the member's own page shows ----------
const maskEmail = (e) => { const [a, d] = String(e || '').split('@'); return a && d ? `${a[0]}${'•'.repeat(Math.max(2, Math.min(6, a.length - 1)))}@${d}` : ''; };
export function publicMe(u, env) {
  const rules = coinRules(env), now = Date.now(), p = (u.popups || {})[popupId(env, now)] || { earned: 0 };
  const visits = u.visits || 0;
  const tier = [...TIERS].reverse().find((t) => visits >= t.visits);
  const next = TIERS.find((t) => t.visits > visits);
  // Waitlist place: your RSVP number, moved up for each friend who joins with your code (sample rule).
  const place = u.rsvpNo ? Math.max(1, u.rsvpNo - rules.waitlistBump * Math.min(u.friendRsvps || 0, 50)) : null;
  return {
    name: u.name, email: maskEmail(u.email), city: u.city, character: u.character, since: u.since, memberNo: u.memberNo || null,
    coins: u.coins || 0, dollars: (u.coins || 0) / rules.perDollar, ledger: (u.ledger || []).slice(0, 40), rules,
    popup: { earned: p.earned || 0, cap: rules.popupCap, checkin: !!p.checkin, shops: (p.shops || []).length, live: p.live || 0, together: (p.together || []).length },
    tier: tier.id, visits, nextTier: next ? { id: next.id, visitsLeft: next.visits - visits } : null,
    stamps: u.stamps || {}, stampList: STAMPS, activeStamps: ACTIVE_STAMPS,
    orders: u.orders || [], invites: (u.invites || []).map((i) => ({ name: i.name, city: i.city, at: i.at, status: i.status })),
    trial: trialOn(env), pass: u.pass ? u.pass.via : null, ticketsEach: ticketsEach(env),
    tickets: (u.tickets || []).map((code) => { const f = (u.invites || []).find((i) => i.ticket === code); return { code, by: f ? f.name : null }; }),
    inviteCode: u.inviteCode, invitedBy: u.invitedBy ? u.invitedBy.name : null,
    rsvp: u.rsvpNo ? { no: u.rsvpNo, at: u.rsvpAt, place } : null,
    founder: !!u.founder, badges: u.badges || [], items: u.items || [],
    friendRsvps: u.friendRsvps || 0, friendEnters: u.friendEnters || 0, calendar: !!u.calendar, sms: !!u.sms,
    igPosts: (u.igPosts || []).map((x) => ({ url: x.url, at: x.at, status: x.status })),
    creator: u.creator || null, role: u.role || null,
    rooms: { friends: (u.friendRsvps || 0) >= 1 || u.role === 'creator', creator: !!u.creator || u.role === 'creator' },
    vote: (u.votes || {})[popupId(env, now)] || null,
  };
}

// ---------- admin ----------
export async function approveIg(env, uid, ok) {
  const u = await getUser(env, uid); if (!u) return false;
  const post = (u.igPosts || []).find((x) => x.status === 'pending'); if (!post) return false;
  post.status = ok ? 'approved' : 'rejected';
  if (ok) give(u, env, Date.now(), coinRules(env).igPost, 'igpost', 'Shared the KOLLAB City poster on Instagram', { capped: false });
  await putUser(env, u);
  await env.VISITORS.delete(`${P(env)}pending:ig:${uid}`);
  return true;
}
export async function pendingIg(env) {
  const r = await env.VISITORS.list({ prefix: `${P(env)}pending:ig:`, limit: 500 });
  return Promise.all(r.keys.map(async (k) => {
    const uid = k.name.split(':').pop(), u = await getUser(env, uid);
    return { uid, url: await env.VISITORS.get(k.name), name: u ? u.name : '', city: u ? u.city : '' };
  }));
}
export async function saveCreator(env, c) {
  const code = cleanCode(c.code, 16); if (!code) return null;
  const rec = { name: String(c.name || code).slice(0, 40), handle: String(c.handle || '').slice(0, 40), liveUrl: /^https:\/\//.test(c.liveUrl || '') ? c.liveUrl : '', liveAt: c.liveAt || '', public: c.public !== false };
  await env.VISITORS.put(`${P(env)}creator:${code}`, JSON.stringify(rec));
  return { code, ...rec };
}
export async function creatorFor(env, code) {
  const raw = code && (await lookup(env, 'creator', code));
  try { return raw ? { code, ...JSON.parse(raw) } : null; } catch { return null; }
}
export function stats(env, ms) {
  const now = Date.now(), pid = popupId(env, now), d14 = 14 * 864e5;
  const visitors = ms.filter((m) => (m.v || []).includes(pid));
  const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
  const returned = ms.filter((m) => { const v = (m.v || []).map((x) => Date.parse(x)); return v.some((a, i) => v.some((b, j) => j > i && b - a > 0 && b - a <= d14)); }).length;
  const byCity = {}; for (const m of ms) if (m.r) byCity[m.c || '—'] = (byCity[m.c || '—'] || 0) + 1;
  return {
    popupId: pid, members: ms.length, rsvps: ms.filter((m) => m.r).length, founders: ms.filter((m) => m.f).length,
    visitorsToday: visitors.length,
    liveViewersPct: pct(visitors.filter((m) => m.live).length, visitors.length),
    avgMinutes: visitors.length ? Math.round((visitors.reduce((s, m) => s + (m.min || 0), 0) / visitors.length) * 10) / 10 : 0,
    byCode: ms.filter((m) => m.p === 'code').length, byTicket: ms.filter((m) => m.p === 'ticket').length,
    invitedPct: pct(ms.filter((m) => m.inv).length, ms.length),
    igPosts: ms.reduce((s, m) => s + (m.ig || 0), 0), igApproved: ms.reduce((s, m) => s + (m.iga || 0), 0),
    returned14Pct: pct(returned, ms.filter((m) => (m.v || []).length).length),
    orders: ms.reduce((s, m) => s + (m.o || 0), 0),
    coinsOut: ms.reduce((s, m) => s + (m.coins || 0), 0),
    byCity: Object.entries(byCity).map(([city, n]) => ({ city, n })).sort((a, b) => b.n - a.n),
  };
}
