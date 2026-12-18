// Decides whether the Secret Gate is open, from server time in a given time zone.

const DOW = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

// Wall-clock parts of an instant in a time zone.
export function zonedParts(ms, timeZone) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', weekday: 'short',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = {};
  for (const { type, value } of f.formatToParts(new Date(ms))) p[type] = value;
  return {
    y: +p.year, m: +p.month, d: +p.day,
    h: +p.hour, min: +p.minute, s: +p.second,
    dow: DOW[p.weekday],
  };
}

// The instant when the wall clock in timeZone reads y-m-d h:00.
export function zonedTime(y, m, d, h, timeZone) {
  const target = Date.UTC(y, m - 1, d, h, 0, 0);
  let guess = target;
  for (let i = 0; i < 3; i++) {
    const p = zonedParts(guess, timeZone);
    const seen = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
    guess += target - seen;
  }
  return guess;
}

export function gateStatus(nowMs, cfg) {
  const { timeZone, day, openHour, closeHour } = cfg;
  const now = zonedParts(nowMs, timeZone);
  let ahead = (day - now.dow + 7) % 7;
  if (ahead === 0 && now.h >= closeHour) ahead = 7;
  const base = new Date(Date.UTC(now.y, now.m - 1, now.d + ahead));
  const y = base.getUTCFullYear(), m = base.getUTCMonth() + 1, d = base.getUTCDate();
  const opensAt = zonedTime(y, m, d, openHour, timeZone);
  const closesAt = zonedTime(y, m, d, closeHour, timeZone);
  return {
    open: nowMs >= opensAt && nowMs < closesAt,
    opensAt: new Date(opensAt).toISOString(),
    closesAt: new Date(closesAt).toISOString(),
    serverTime: new Date(nowMs).toISOString(),
    timeZone,
  };
}
