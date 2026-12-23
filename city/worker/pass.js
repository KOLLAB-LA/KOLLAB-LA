// Trial pop-up entry (Chloe, Dec 23): you get in with a KOLLAB code or with a ticket from a friend, nothing else.
//   KOLLAB code   made on the admin page: up to `max` people, can be switched off or end at a time
//   everybody     at most TRIAL_MAX people come in, however they got in (number can be changed on the admin page)
//   friend ticket KT-XXXXXX: everyone who came in gets TICKETS_EACH (3) tickets, one friend per ticket
// Counting has to be exact when two people press Enter at the same moment, so each code or ticket has its own
// Durable Object (class Pass). It only keeps a scrambled form of the email, never the email itself.
import { DurableObject } from 'cloudflare:workers';

const P = (env) => (env.MEMBER_SEASON ? env.MEMBER_SEASON + ':' : '');
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const tidy = (v, n = 20) => (typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, n) : '');

export class Pass extends DurableObject {
  async setOwner(uid) { if (!(await this.ctx.storage.get('owner'))) await this.ctx.storage.put('owner', uid); }
  async look(who) {
    const s = this.ctx.storage;
    return { owner: (await s.get('owner')) || null, used: (await s.get('n')) || 0, mine: !!(who && (await s.get('u:' + who))) };
  }
  // The same person can come back with the same code; a new person needs a free place.
  async claim(who, max) {
    return this.ctx.storage.transaction(async (s) => {
      if (await s.get('u:' + who)) return true;
      const n = (await s.get('n')) || 0; if (n >= max) return false;
      await s.put({ n: n + 1, ['u:' + who]: Date.now() });
      return true;
    });
  }
  async release(who) {
    await this.ctx.storage.transaction(async (s) => { if (await s.get('u:' + who)) { await s.delete('u:' + who); await s.put('n', (await s.get('n')) - 1); } });
  }
  // The whole event: one seat per person, counted when they check in.
  async seats(normal, set) {
    if (set) await this.ctx.storage.put('max', set);
    return { max: (await this.ctx.storage.get('max')) || normal, used: (await this.ctx.storage.get('n')) || 0 };
  }
  async seat(who, normal) { return this.claim(who, (await this.ctx.storage.get('max')) || normal); }
  // Wrong guesses from one connection, forgotten after ten minutes.
  async misses(add) {
    const s = this.ctx.storage, n = ((await s.get('miss')) || 0) + (add ? 1 : 0);
    if (add) { await s.put('miss', n); if (!(await s.getAlarm())) await s.setAlarm(Date.now() + 10 * 60000); }
    return n;
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

export const trialOn = (env) => env.TRIAL_ENTRY === 'on';
export const ticketsEach = (env) => Number(env.TICKETS_EACH ?? 3);
const box = (env, kind, id) => env.PASSES.get(env.PASSES.idFromName(`${P(env)}${kind}:${id}`));
const isTicket = (code) => code.startsWith('KT-');

export const PASS_TEXT = {
  wrong: 'That code does not work. Check the spelling.',
  wrongTicket: 'That ticket does not work. Ask your friend to send it again.',
  used: 'Someone already used this ticket. Ask your friend for another one.',
  full: 'This code is full. A friend who is already in can send you a ticket.',
  ended: 'This code has ended. A friend who is already in can send you a ticket.',
  own: 'This is your own ticket. Send it to a friend.',
  sold: 'The trial pop-up is full right now. You can join the waitlist.',
  email: 'This email already came in. Use the same code or ticket as the first time.',
  slow: 'Too many tries. Please wait ten minutes.',
  need: 'You need a code or a ticket from a friend to come in.',
};

// Is this code or ticket good for this person? Changes nothing.
export async function checkPass(env, raw, who) {
  const code = tidy(raw); if (!code) return { ok: false, why: 'need' };
  if (isTicket(code)) {
    const t = await box(env, 'ticket', code).look(who);
    if (!t.owner) return { ok: false, why: 'wrongTicket' };
    if (t.used && !t.mine) return { ok: false, why: 'used' };
    return { ok: true, via: 'ticket', code, owner: t.owner, max: 1 };
  }
  let c = null; try { c = JSON.parse(await env.VISITORS.get(`${P(env)}pass:${code}`)); } catch { c = null; }
  if (!c) return { ok: false, why: 'wrong' };
  const b = await box(env, 'code', code).look(who), good = { ok: true, via: 'code', code, max: c.max };
  if (b.mine) return good;
  if (c.off || (c.until && Date.now() > Date.parse(c.until))) return { ok: false, why: 'ended' };
  return b.used >= c.max ? { ok: false, why: 'full' } : good;
}
// Takes the place for good. `p` is the answer of checkPass.
export async function usePass(env, p, who) {
  const b = box(env, p.via, p.code);
  if (!(await b.claim(who, p.max))) return { ok: false, why: p.via === 'ticket' ? 'used' : 'full' };
  if (await box(env, 'event', 'all').seat(who, normalMax(env))) return p;
  await b.release(who); // no seat left: the ticket stays good for later
  return { ok: false, why: 'sold' };
}
const normalMax = (env) => Math.max(1, Math.floor(Number(env.TRIAL_MAX)) || 300);
export async function eventSeats(env, set) {
  const n = Math.floor(Number(set));
  return box(env, 'event', 'all').seats(normalMax(env), n > 0 ? Math.min(n, 1000000) : 0);
}
export async function makeTickets(env, uid) {
  const codes = [...Array(ticketsEach(env))].map(() => 'KT-' + [...crypto.getRandomValues(new Uint8Array(6))].map((b) => ALPH[b % 32]).join(''));
  await Promise.all(codes.map((c) => box(env, 'ticket', c).setOwner(uid)));
  return codes;
}
// Guessing codes: after 30 wrong tries in ten minutes a connection has to wait.
export async function tooManyMisses(env, ip, add = false) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ip:' + (ip || '')));
  return (await box(env, 'try', [...new Uint8Array(d).slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('')).misses(add)) >= 30;
}

// ---------- admin ----------
export async function savePass(env, b) {
  const code = tidy(b.code) || 'KOLLAB-' + [...crypto.getRandomValues(new Uint8Array(4))].map((x) => ALPH[x % 32]).join('');
  if (code.length < 4 || isTicket(code)) return { error: 'Use 4 to 20 letters or numbers. KT- is kept for friend tickets.' };
  const rec = { note: String(b.note || '').slice(0, 60), max: Math.max(1, Math.min(100000, Math.floor(Number(b.max)) || 50)), until: Number.isFinite(Date.parse(b.until)) ? new Date(b.until).toISOString() : '', off: !!b.off };
  await env.VISITORS.put(`${P(env)}pass:${code}`, JSON.stringify(rec));
  return { code, ...rec };
}
export async function listPasses(env) {
  const pre = `${P(env)}pass:`, r = await env.VISITORS.list({ prefix: pre, limit: 100 });
  return Promise.all(r.keys.map(async (k) => {
    const code = k.name.slice(pre.length); let c = {}; try { c = JSON.parse(await env.VISITORS.get(k.name)) || {}; } catch { c = {}; }
    return { code, ...c, used: (await box(env, 'code', code).look()).used };
  }));
}
