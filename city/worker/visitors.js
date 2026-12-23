// Visitor sign-in at the gate. Stores one record per sign-in in KV.
// Personal data: do not log request bodies.
export const PRIVACY_VERSION = '2026-12-18-draft';
export const CITIES = ['Los Angeles', 'New York', 'Atlanta', 'Dallas', 'Miami', 'Chicago', 'Seattle', 'Seoul', 'Somewhere else'];

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
const clean = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max) : '');

export function validate(body) {
  const name = clean(body.name, 24);
  const email = clean(body.email, 254).toLowerCase();
  const city = clean(body.city, 40);
  const phoneRaw = clean(body.phone, 30);
  const phone = phoneRaw.replace(/[^\d+]/g, '');
  const errors = {};
  if (name.length < 1) errors.name = 'Enter your name or ID.';
  if (!EMAIL.test(email)) errors.email = 'Enter a valid email.';
  if (!CITIES.includes(city)) errors.city = 'Choose your city.';
  if (phoneRaw && !/^\+?\d{7,15}$/.test(phone)) errors.phone = 'Enter a valid phone number or leave it empty.';
  if (phone && body.smsConsent !== true) errors.smsConsent = 'Check the box to get texts, or leave the phone empty.';
  if (body.privacyAccepted !== true) errors.privacy = 'Accept the Privacy Terms to enter.';
  return { ok: Object.keys(errors).length === 0, errors, data: { name, email, city, phone: phone || null, smsConsent: !!phone && body.smsConsent === true } };
}

export async function saveVisitor(env, data, request) {
  const at = new Date().toISOString();
  const id = crypto.randomUUID();
  const record = { ...data, privacyVersion: PRIVACY_VERSION, at, country: request.cf?.country || null };
  await env.VISITORS.put(`visitor:${at}:${id}`, JSON.stringify(record));
  return { id, at };
}
