// Live state of a village: which shops are on air, the pop-up end time and the day/evening sky plan.
// Operators set it per village in KV under "live:<city>" (see docs in wrangler.jsonc). Until then a
// clearly marked sample is returned.
import { zonedParts, zonedTime, gateStatus } from './gate.js';
import { skyPlan } from './sun.js';

const TZ = 'America/Los_Angeles';
export const CITY_SHOPS = {
  seongsu: ['skincare', 'makeup', 'hair', 'fragrance', 'body', 'wellness', 'cafe', 'popup', 'creator', 'gifts', 'vendors', 'sound'],
  hongdae: ['liveclub', 'vinyl', 'karaoke', 'makeupwear', 'streetwear', 'records', 'nail', 'coffee', 'guitar'],
};

function laOffsetMin(ms) {
  const p = zonedParts(ms, TZ);
  return Math.round((Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(ms / 1000) * 1000) / 60000);
}

function nextAt(now, hour) {
  const p = zonedParts(now, TZ);
  let t = zonedTime(p.y, p.m, p.d, hour, TZ);
  if (t <= now) { const b = new Date(Date.UTC(p.y, p.m - 1, p.d + 1)); t = zonedTime(b.getUTCFullYear(), b.getUTCMonth() + 1, b.getUTCDate(), hour, TZ); }
  return t;
}

function sample(now, cityId) {
  const step = 5 * 60000, r = (t) => Math.ceil(t / step) * step;
  const iso = (t) => new Date(t).toISOString();
  const gate = gateStatus(now, { timeZone: TZ, day: 6, openHour: 13, closeHour: 17 });
  return {
    sample: true,
    popupEndsAt: gate.closesAt,
    shops: cityId === 'hongdae' ? {
      liveclub: { status: 'live', endsAt: iso(r(now + 60 * 60000)), url: '' },
      makeupwear: { status: 'live', endsAt: iso(r(now + 35 * 60000)), url: '' },
      karaoke: { status: 'next', startsAt: iso(nextAt(now, 15)), url: '' },
      streetwear: { status: 'next', startsAt: iso(nextAt(now, 16)), url: '' },
    } : {
      makeup: { status: 'live', endsAt: iso(r(now + 90 * 60000)), url: '' },
      skincare: { status: 'live', endsAt: iso(r(now + 45 * 60000)), url: '' },
      fragrance: { status: 'next', startsAt: iso(nextAt(now, 15)), url: '' },
      cafe: { status: 'next', startsAt: iso(nextAt(now, 17)), url: '' },
    },
  };
}

// Only keep known fields so whatever is stored can't leak into the page.
function clean(raw, cityId) {
  const out = { sample: !!raw.sample, popupEndsAt: null, shops: {} };
  if (typeof raw.popupEndsAt === 'string' && !Number.isNaN(Date.parse(raw.popupEndsAt))) out.popupEndsAt = new Date(raw.popupEndsAt).toISOString();
  for (const id of CITY_SHOPS[cityId] || []) {
    const s = raw.shops && raw.shops[id];
    if (!s || (s.status !== 'live' && s.status !== 'next')) continue;
    const o = { status: s.status };
    if (typeof s.endsAt === 'string' && !Number.isNaN(Date.parse(s.endsAt))) o.endsAt = new Date(s.endsAt).toISOString();
    if (typeof s.startsAt === 'string' && !Number.isNaN(Date.parse(s.startsAt))) o.startsAt = new Date(s.startsAt).toISOString();
    if (typeof s.url === 'string' && /^https:\/\/(www\.|m\.)?tiktok\.com\//.test(s.url) && s.url.length < 300) o.url = s.url;
    // A live show whose end time has passed is shown as off.
    if (o.status === 'live' && o.endsAt && Date.parse(o.endsAt) < Date.now()) continue;
    out.shops[id] = o;
  }
  return out;
}

export async function cityState(env, cityId, now = Date.now()) {
  let raw = null;
  if (env.VISITORS) {
    try { raw = await env.VISITORS.get('live:' + cityId, 'json'); } catch { raw = null; }
  }
  const live = clean(raw || sample(now, cityId), cityId);
  const sky = skyPlan(now, {
    eveningStart: env.SKY_EVENING_START || 'sunset',
    leadMinutes: Number(env.SKY_LEAD_MINUTES ?? 45),
    laOffsetMin: laOffsetMin(now),
  });
  const iso = (t) => new Date(t).toISOString();
  return {
    city: cityId, serverTime: iso(now), ...live,
    sky: { mode: sky.mode, sunrise: iso(sky.sunrise), sunset: iso(sky.sunset), eveningStartsAt: iso(sky.eveningStartsAt), nextSwitch: iso(sky.nextSwitch) },
  };
}
