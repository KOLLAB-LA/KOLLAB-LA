// Sunrise and sunset for a place and day (NOAA general solar position formulas, accurate to a minute or two).
const rad = Math.PI / 180;

export function sunTimes(dateMs, lat, lon) {
  // dateMs: any moment on the wanted UTC calendar day. Returns { sunrise, sunset } in ms (UTC).
  const d = new Date(dateMs);
  const day0 = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const doy = Math.round((day0 - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) + 1;
  const g = (2 * Math.PI / 365) * (doy - 1 + 0.5);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)) / rad;
  const rise = 720 - 4 * (lon + ha) - eqt, set = 720 - 4 * (lon - ha) - eqt; // minutes after UTC midnight
  return { sunrise: day0 + rise * 60000, sunset: day0 + set * 60000 };
}

// The evening (sunset) look runs from a while before sunset until sunrise.
// eveningStart: 'sunset' (follow the real sunset) or 'HH:MM' in Los Angeles time.
export const LA = { lat: 34.0522, lon: -118.2437 };

export function skyPlan(nowMs, { eveningStart = 'sunset', leadMinutes = 45, laOffsetMin = -480 } = {}) {
  // laOffsetMin: Los Angeles offset from UTC right now, in minutes (-480 PST, -420 PDT).
  const local = nowMs + laOffsetMin * 60000;
  const ld = new Date(local);
  const laMidnightUtc = Date.UTC(ld.getUTCFullYear(), ld.getUTCMonth(), ld.getUTCDate()) - laOffsetMin * 60000;
  const { sunrise, sunset } = sunTimes(laMidnightUtc + 12 * 3600000, LA.lat, LA.lon);
  let start;
  if (/^\d{1,2}:\d{2}$/.test(eveningStart)) {
    const [h, m] = eveningStart.split(':').map(Number);
    start = laMidnightUtc + (h * 60 + m) * 60000;
  } else start = sunset - leadMinutes * 60000;
  const evening = nowMs >= start || nowMs < sunrise;
  // Next switch: if day, at start; if evening after start, at tomorrow's sunrise; if before sunrise, at sunrise.
  let next;
  if (!evening) next = start;
  else if (nowMs < sunrise) next = sunrise;
  else next = sunTimes(laMidnightUtc + 36 * 3600000, LA.lat, LA.lon).sunrise;
  return { mode: evening ? 'evening' : 'day', sunrise, sunset, eveningStartsAt: start, nextSwitch: next };
}
