// Members UI: one-time look picker, "My KOLLAB" profile (Me · Coins · Friends),
// coin toasts, friend invites and the door sound. Coins are only ever given by the server.

// Six looks in brand colors (red, black, white, silver). A look has no name or story of its own:
// everyone goes by the name they typed at the gate. The ids are only storage keys.
export const LOOKS = [
  { id: 'mina', alt: 'Long hair, red bow', look: { seed: 7, style: 'long', hair: 0x4a2f25, shirt: 0xDC1F26, skirt: 0xffffff, shoes: 0xDC1F26, bow: 0xDC1F26, skin: 0xffe0cc } },
  { id: 'jun', alt: 'Short hair, cap and headphones', look: { seed: 11, style: 'short', hair: 0x17120f, shirt: 0x141414, pants: 0x3a3a3a, cap: 0xDC1F26, headphones: 0xD3D3D3, hoodie: true, skin: 0xf7cfae, eyes: '#5a3a2a' } },
  { id: 'sora', alt: 'Bob hair, bear ears', look: { seed: 23, style: 'bob', hair: 0x241a17, shirt: 0xffffff, pants: 0xD3D3D3, hoodie: true, shoes: 0x141414, ears: 0xffffff, heart: 0xDC1F26, skin: 0xffe0cc } },
  { id: 'hana', alt: 'Two buns, red backpack', look: { seed: 31, style: 'buns', hair: 0x6b4330, shirt: 0xE9E9E9, skirt: 0xDC1F26, backpack: 0xDC1F26, skin: 0xf2c3a0 } },
  { id: 'dohyun', alt: 'Short hair, black beret', look: { seed: 43, style: 'short', hair: 0x7a5236, shirt: 0xffffff, pants: 0x141414, beret: 0x141414, backpack: 0xD3D3D3, shoes: 0xDC1F26, skin: 0xe0ab84, eyes: '#4a3426' } },
  { id: 'yuna', alt: 'Pigtails, heart clip', look: { seed: 57, style: 'twin', hair: 0x1d1513, shirt: 0x141414, skirt: 0xDC1F26, shoes: 0x141414, clip: 0xDC1F26, skin: 0xffd9bf } },
];
export const lookById = (id) => LOOKS.find((c) => c.id === id) || LOOKS[0];

const VILLAGE_META = {
  seongsu: { name: 'Seongsu', ko: '성수', note: 'Pop-up street by the river', x: 52, y: 58 },
  hongdae: { name: 'Hongdae', ko: '홍대', note: 'Busking stage on the hill', x: 16, y: 40 },
  euljiro: { name: 'Euljiro', ko: '을지로', note: 'Print shops under the old railway', x: 40, y: 22 },
  cheongdam: { name: 'Cheongdam', ko: '청담', note: 'Pro skincare and KOLLAB Academy', x: 80, y: 30 },
  jeju: { name: 'Jeju', ko: '제주', note: 'Island village by the sea', x: 78, y: 86 },
};
const STAMP_META = {
  seongsu: ['Seongsu', 'Visit Seongsu'], hongdae: ['Hongdae', 'Sail to Hongdae'], euljiro: ['Euljiro', 'Sail to Euljiro'],
  cheongdam: ['Cheongdam', 'Sail to Cheongdam'], jeju: ['Jeju', 'Sail to Jeju'], live: ['Live', 'Watch a live show'],
  friend: ['Friend', 'A friend joins with your code'], vote: ['Vote', 'Vote for the best shop'], opening: ['Opening Day', 'Enter on opening day'],
  qr: ['QR', 'Offline pop-up QR (coming soon)'],
};
const TIER_INFO = { Explorer: 'Joined KOLLAB City', Insider: '3 pop-up visits', VIP: '8 pop-up visits' };

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const dollars = (c) => '$' + (c / 100).toFixed(2);

// Pictures of the looks (public/looks, made with tools/looks.html; remake them when a look changes)
function avatarImg(id, cls = 'av') { const i = el('img', cls); i.src = `/looks/${lookById(id).id}.webp`; i.alt = ''; return i; }

// ---------- door sound (made in the browser, no audio file) ----------
let actx = null;
export function unlockAudio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch { actx = null; }
}
export const audioCtx = () => actx;
export function doorSound() {
  if (!actx || localStorageSafe('kc.mute') === '1') return;
  const t0 = actx.currentTime + 0.05, out = actx.createGain(); out.gain.value = 0.55; out.connect(actx.destination);
  // 1) big wooden doors creaking open: filtered noise, pitch sliding down
  const len = 2.2, buf = actx.createBuffer(1, actx.sampleRate * len, actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / 90));
  const noise = actx.createBufferSource(); noise.buffer = buf;
  const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 9;
  bp.frequency.setValueAtTime(900, t0); bp.frequency.exponentialRampToValueAtTime(260, t0 + 1.9);
  const ng = actx.createGain(); ng.gain.setValueAtTime(0.0001, t0); ng.gain.exponentialRampToValueAtTime(0.5, t0 + 0.25); ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.1);
  noise.connect(bp).connect(ng).connect(out); noise.start(t0); noise.stop(t0 + len);
  // 2) a low wooden groan under it
  const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t0); o.frequency.linearRampToValueAtTime(52, t0 + 1.8);
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
  const og = actx.createGain(); og.gain.setValueAtTime(0.0001, t0); og.gain.exponentialRampToValueAtTime(0.18, t0 + 0.3); og.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.9);
  o.connect(lp).connect(og).connect(out); o.start(t0); o.stop(t0 + 2);
  // 3) welcome chime as the light comes through
  [784, 988, 1175, 1568].forEach((f, i) => {
    const s = t0 + 1.2 + i * 0.13, b = actx.createOscillator(), g = actx.createGain(); b.type = 'sine'; b.frequency.value = f;
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.22, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 1.6);
    b.connect(g).connect(out); b.start(s); b.stop(s + 1.7);
  });
}
function coinSound() {
  if (!actx || localStorageSafe('kc.mute') === '1') return;
  const t = actx.currentTime + 0.01;
  [1319, 1976].forEach((f, i) => {
    const o = actx.createOscillator(), g = actx.createGain(); o.type = 'square'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + i * 0.08); g.gain.exponentialRampToValueAtTime(0.06, t + i * 0.08 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + 0.25);
    o.connect(g).connect(actx.destination); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.3);
  });
}
let localStorageSafe = () => null;

// ---------- setup ----------
export function setupMembers(deps) {
  const { store, $, openSheet, closeSheets, currentVillage } = deps;
  localStorageSafe = (k) => store.get(k);
  let me = null;
  const token = () => store.get('kc.token');
  const invite = (() => {
    const q = new URLSearchParams(location.search).get('invite');
    if (q) store.set('kc.invite', q.toUpperCase().slice(0, 8));
    return store.get('kc.invite') || '';
  })();

  // ----- coin toast -----
  const toast = el('div', 'cointoast'); toast.hidden = true; document.body.append(toast);
  let toastT = 0;
  function showToast(text, sub) {
    toast.textContent = ''; const c = el('span', 'coin', 'K'); const b = el('b', null, text); toast.append(c, b); if (sub) toast.append(el('small', null, sub));
    toast.hidden = false; toast.classList.remove('pop'); void toast.offsetWidth; toast.classList.add('pop');
    clearTimeout(toastT); toastT = setTimeout(() => (toast.hidden = true), 3200);
  }
  const meBtn = $('meBtn');
  function paintMeBtn() {
    meBtn.textContent = '';
    meBtn.append(avatarImg(me?.character || store.get('kc.character') || 'mina', 'mini'));
    meBtn.append(el('span', 'coins', me ? fmt(me.coins) : 'Me'));
  }

  async function api(path, body) {
    const t = token(); if (!t) return null;
    try {
      const r = await fetch(path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + t, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
      if (r.status === 401) { store.set('kc.token', ''); return null; }
      if (r.status === 403) return { locked: true };
      return r.ok ? r.json() : null;
    } catch { return null; }
  }
  function setMe(m) { if (!m) return; const before = me ? me.coins : null; me = m; paintMeBtn(); if (!$('meSheet').hidden) renderTab(); return before; }
  // coins that arrived because of a friend or an order
  let queue = Promise.resolve();
  function announce(extra) {
    (extra || []).forEach((x) => { queue = queue.then(() => new Promise((ok) => { coinSound(); showToast(`+${fmt(x.coins)} coins`, x.note); setTimeout(ok, 2600); })); });
  }
  async function refresh() { const m = await api('/api/me'); if (m && !m.locked) { setMe(m); announce(m.extra); } return m; }
  async function earn(type, ref) {
    const out = await api('/api/earn', { type, ref });
    if (!out || !out.me) return;
    setMe(out.me); announce(out.extra);
    const labels = { shop: 'New shop visited', village: `First trip to ${VILLAGE_META[ref]?.name || ref}`, live: 'Watched a live show', vote: 'Thanks for voting', secret: 'Secret code', calendar: 'Added to calendar' };
    if (out.coins > 0) { coinSound(); showToast(`+${fmt(out.coins)} coins`, labels[type]); }
    else if (out.stamped) showToast('New passport stamp', STAMP_META[type === 'live' ? 'live' : type === 'vote' ? 'vote' : ref]?.[0]);
    return out;
  }

  // ----- look picker: shown once, before the first check-in. No names here; people type their own. -----
  let picked = store.get('kc.character') || LOOKS[0].id, afterPick = null;
  function renderPicker() {
    const grid = $('charGrid'); grid.textContent = '';
    for (const c of LOOKS) {
      const b = el('button', 'char' + (c.id === picked ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-pressed', c.id === picked); b.setAttribute('aria-label', c.alt);
      b.append(avatarImg(c.id));
      b.addEventListener('click', () => { picked = c.id; renderPicker(); });
      grid.append(b);
    }
  }
  $('charGo').addEventListener('click', () => {
    store.set('kc.character', picked); paintMeBtn();
    if (afterPick) { const f = afterPick; afterPick = null; f(picked); }
  });
  function pickCharacter(then) { afterPick = then; renderPicker(); openSheet('charSheet'); }

  // ----- profile -----
  let tab = 'me';
  document.querySelectorAll('#meTabs button').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; renderTab(); }));
  meBtn.addEventListener('click', openProfile);
  async function openProfile() {
    openSheet('meSheet'); renderTab();
    await refresh();
  }
  function renderTab() {
    document.querySelectorAll('#meTabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab));
    const box = $('meBody'); box.textContent = ''; box.scrollTop = 0;
    if (!me) {
      box.append(el('p', 'empty', 'Check in at the gate to start.'));
      return;
    }
    ({ me: tabMe, coins: tabCoins, friends: tabFriends })[tab] (box);
  }
  function section(box, title, sub) { const s = el('section', 'msec'); s.append(el('h3', null, title)); if (sub) s.append(el('p', 'sub', sub)); box.append(s); return s; }

  function tabMe(box) {
    const hero = el('div', 'mhero');
    const av = el('div', 'mav'); av.append(avatarImg(me.character, 'big'));
    const who = el('div', 'mwho');
    who.append(el('h3', null, me.name), el('p', 'msub', me.city));
    hero.append(av, who); box.append(hero);

    const got = me.stampList.filter((s) => me.stamps[s]).length;
    const tiles = el('div', 'tiles');
    const tile = (big, small, go) => { const t = el('button', 'tile'); t.type = 'button'; t.append(el('b', null, big), el('span', null, small)); if (typeof go === 'function') t.addEventListener('click', go); else if (go) t.addEventListener('click', () => { tab = go; renderTab(); }); else t.classList.add('static'); tiles.append(t); };
    tile(fmt(me.coins), `coins · ${dollars(me.coins)}`, 'coins');
    tile(`${got}/${me.stampList.length}`, 'stamps', () => box.querySelector('.pass')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    tile(me.rsvp ? '#' + fmt(me.rsvp.place) : String(me.visits), me.rsvp ? 'in line' : 'visits');
    box.append(tiles);

    box.append(el('h4', 'mh', `Passport · ${got}/${me.stampList.length}`));
    const ICON = { seongsu: '🌸', hongdae: '🎸', euljiro: '🖨️', cheongdam: '💎', jeju: '🍊', live: '🔴', friend: '👯', vote: '❤️', opening: '🔑', qr: '📷' };
    const grid = el('div', 'pass');
    me.stampList.forEach((id) => {
      const on = !!me.stamps[id], soon = !me.activeStamps.includes(id);
      const s = el('div', 'pst' + (on ? ' on' : '') + (soon ? ' soon' : ''));
      s.append(el('span', 'ic', ICON[id] || '★'), el('small', null, STAMP_META[id][0]));
      s.title = STAMP_META[id][1];
      grid.append(s);
    });
    box.append(grid);
    if (me.orders.length) {
      box.append(el('h4', 'mh', 'Orders'));
      const ul = el('ul', 'ledger');
      me.orders.forEach((x) => { const li = el('li'); li.append(el('span', null, x.name || 'Order'), el('small', null, new Date(x.at).toLocaleDateString('en-US')), el('b', null, x.total || '')); ul.append(li); });
      box.append(ul);
    }
  }
  function tabCoins(box) {
    const w = el('div', 'wallet2');
    w.append(el('span', 'coin big', 'K'));
    const v = el('div'); v.append(el('b', null, fmt(me.coins)), el('span', null, `coins = ${dollars(me.coins)}`)); w.append(v);
    box.append(w);
    const lv = el('div', 'level');
    lv.append(el('span', null, `Today ${fmt(me.popup.earned)} / ${fmt(me.popup.cap)}`));
    const bar = el('div', 'bar'); const f = el('i'); f.style.width = Math.max(2, (me.popup.earned / me.popup.cap) * 100) + '%'; bar.append(f); lv.append(bar);
    box.append(lv);

    const form = el('form', 'secret'); const inp = el('input'); inp.placeholder = 'Secret code'; inp.maxLength = 20; inp.autocapitalize = 'characters';
    const go = el('button', 'go', 'Redeem'); go.type = 'submit'; const msg = el('p', 'msub');
    form.append(inp, go); box.append(form, msg);
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); if (!inp.value.trim()) return; go.disabled = true;
      const out = await earn('secret', inp.value.trim()); go.disabled = false;
      const m = out?.msg; msg.textContent = m === 'ok' ? 'Redeemed!' : m === 'used' ? 'Already used.' : m === 'expired' ? 'Code expired.' : 'Wrong code.';
      if (m === 'ok') inp.value = '';
    });

    const r = me.rules;
    const P = me.popup, open = ['seongsu', 'hongdae', 'euljiro', 'cheongdam', 'jeju'].filter((v) => me.activeStamps.includes(v)), vil = open.filter((v) => me.stamps[v]).length;
    const ig = me.igPosts.some((x) => x.status === 'approved') ? 'done' : me.igPosts.some((x) => x.status === 'pending') ? 'Checking' : '';
    // [icon, coins, name, done?, progress note]
    const F = r.friendRsvpMax, friendAll = r.friendRsvp + r.friendEnter;
    const missions = [
      ['👯', friendAll, 'Bring a friend', me.friendEnters >= F, `${Math.min(me.friendEnters, F)}/${F} friends came in`, 'best'],
      ['🤝', r.together, 'Be here with a friend', P.together >= r.togetherMax, `${P.together}/${r.togetherMax} · you both get coins`],
      ['🛒', `${r.perDollarSpent} per $1`, 'Buy something', false, r.orders ? 'No limit' : 'No limit · starts soon'],
      ['🎟️', r.checkin, 'Check in today', P.checkin, ''],
      ...(open.length > 1 ? [['🌸', r.village, `Visit all ${open.length} villages`, vil >= open.length, `${vil}/${open.length}`]] : []),
      ['🛍️', r.shop, 'Open a new shop', false, P.shops ? `${P.shops} so far` : 'Every shop'],
      ['🔴', r.live, 'Watch a live show', P.live >= r.liveMax, P.live ? `${P.live}/${r.liveMax} coins` : '5 min'],
      ['❤️', r.vote, 'Vote best shop', !!me.vote, ''],
      ['📅', r.calendar, 'Add to calendar', me.calendar, ''],
      ['📸', r.igPost, 'Post on Instagram', ig === 'done', ig === 'Checking' ? 'Checking' : ''],
    ];
    const todo = missions.filter((m) => !m[3]), done = missions.filter((m) => m[3]);
    const row = ([ic, n, t, ok, note, cls]) => {
      const d = el('div', 'mis' + (ok ? ' done' : cls ? ' ' + cls : ''));
      d.append(el('span', 'ic', ic));
      const tx = el('div', 'mt'); tx.append(el('b', null, t)); if (note && !ok) tx.append(el('small', null, note)); d.append(tx);
      d.append(ok ? el('span', 'ok', '✓ Completed') : el('span', 'amt', '+' + (typeof n === 'number' ? fmt(n) : n)));
      if (cls && !ok) { d.setAttribute('role', 'button'); d.tabIndex = 0; d.addEventListener('click', () => { tab = 'friends'; renderTab(); }); }
      return d;
    };
    box.append(el('h4', 'mh', `Missions · ${done.length}/${missions.length} done` + (r.sample ? ' · sample' : '')));
    const grid = el('div', 'missions');
    todo.forEach((m) => grid.append(row(m)));
    if (done.length) { grid.append(el('p', 'mdiv', 'Completed')); done.forEach((m) => grid.append(row(m))); }
    box.append(grid);

    const list = me.ledger.filter((x) => x.coins > 0).slice(0, 5);
    if (list.length) {
      box.append(el('h4', 'mh', 'Recent'));
      const ul = el('ul', 'ledger');
      list.forEach((x) => { const li = el('li'); li.append(el('span', null, x.note), el('b', null, '+' + fmt(x.coins))); ul.append(li); });
      box.append(ul);
    }
  }
  let evCache = null, evAt = 0;
  async function event() {
    if (evCache && Date.now() - evAt < 60000) return evCache;
    try { const r = await fetch('/api/event', { cache: 'no-store' }); if (r.ok) { evCache = await r.json(); evAt = Date.now(); evCache.skew = Date.parse(evCache.serverTime) - Date.now(); } } catch { /* offline */ }
    return evCache;
  }
  function nextDrop(ev) {
    if (!ev || !ev.set) return null;
    const now = Date.now() + (ev.skew || 0), open = Date.parse(ev.openAt), close = Date.parse(ev.closeAt);
    if (now >= close) return null;
    const start = Math.max(now, open), d = new Date(start); d.setUTCSeconds(0, 0);
    d.setUTCMinutes(ev.dropMinute); if (d.getTime() < start) d.setUTCHours(d.getUTCHours() + 1);
    return d.getTime() < close ? d.getTime() : null;
  }
  function dropText(at) {
    const ev = evCache, left = at - (Date.now() + (ev?.skew || 0));
    const t = new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' }) + ' PT';
    if (left > 3600000 * 3) return t;
    const m = Math.floor(left / 60000), sec = Math.floor((left % 60000) / 1000);
    return `${t} · in ${m}:${String(sec).padStart(2, '0')}`;
  }



  function inviteBox(box) {
    const link = inviteLink(me.inviteCode);
    const big = el('div', 'invbig');
    big.append(el('small', null, 'Your invite code'), el('b', null, me.inviteCode));
    box.append(big);
    const row = el('div', 'invbtns');
    const copy = el('button', 'go', 'Copy link'); copy.type = 'button';
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(link); } catch { prompt('Copy your link', link); } copy.textContent = 'Copied!'; setTimeout(() => (copy.textContent = 'Copy link'), 1600); });
    row.append(copy);
    if (navigator.share) {
      const sh = el('button', 'ghost', 'Share'); sh.type = 'button';
      sh.addEventListener('click', () => navigator.share({ title: 'KOLLAB City', text: `Join me in KOLLAB City. Code ${me.inviteCode}`, url: link }).catch(() => {}));
      row.append(sh);
    }
    box.append(row);
  }
  // Trial pop-up: three tickets, one friend each.
  function tickets(box) {
    const left = me.tickets.filter((t) => !t.by).length;
    if (!me.tickets.length) { box.append(el('p', 'empty', 'Come in with a code or a ticket to get your own tickets.')); return; }
    const h = el('div', 'tkhead'); h.append(el('b', null, `${left} ticket${left === 1 ? '' : 's'} left`), el('span', null, 'One friend per ticket')); box.append(h);
    me.tickets.forEach((t) => {
      const c = el('div', 'ticket' + (t.by ? ' used' : '')), tx = el('div');
      tx.append(el('small', null, 'KOLLAB City · Admit one'), el('b', null, t.code)); c.append(tx);
      if (t.by) c.append(el('span', 'by', `${t.by} ✓`));
      else {
        const b = el('button', null, 'Send'); b.type = 'button'; b.setAttribute('aria-label', `Send ticket ${t.code}`);
        const url = `${location.origin}/?ticket=${t.code}`, text = `I have a ticket for you to the KOLLAB City trial pop-up. Your ticket: ${t.code}`;
        b.addEventListener('click', async () => {
          if (navigator.share) { navigator.share({ title: 'KOLLAB City', text, url }).catch(() => {}); return; }
          try { await navigator.clipboard.writeText(`${text}\n${url}`); b.textContent = 'Copied!'; setTimeout(() => (b.textContent = 'Send'), 1600); } catch { prompt('Copy your ticket link', url); }
        });
        c.append(b);
      }
      box.append(c);
    });
  }
  async function tabFriends(box) {
    if (me.trial) tickets(box); else inviteBox(box);
    const R = me.rules, n = Math.min(me.friendEnters, R.friendRsvpMax);
    const dots = el('div', 'dots');
    for (let i = 0; i < R.friendRsvpMax; i++) dots.append(el('i', i < n ? 'on' : ''));
    const d = el('div', 'level'); d.append(el('span', null, `+${fmt(R.friendRsvp + R.friendEnter)} coins per friend`)); if (!me.trial) d.append(dots); box.append(d);
    const steps = el('div', 'fsteps');
    [['Joins', R.friendRsvp], ['Walks in', R.friendEnter], ['First order' + (R.orders ? '' : ' (soon)'), R.invite], ['Here together', R.together]]
      .forEach(([t, c]) => { const x = el('div'); x.append(el('b', null, '+' + fmt(c)), el('small', null, t)); steps.append(x); });
    box.append(steps);
    if (R.sample) box.append(el('p', 'msub', 'Sample amounts'));

    box.append(el('h4', 'mh', 'Rooms'));
    const rooms = el('div', 'rooms2');
    const room = (name, open, how) => { const r = el('div', 'r2' + (open ? ' on' : '')); r.append(el('span', 'ic', open ? '🔓' : '🔒'), el('b', null, name), el('small', null, open ? 'Open' : how)); rooms.append(r); return r; };
    const fr = room('Friends Room', me.rooms.friends, 'Invite 1 friend');
    if (me.rooms.creator || me.creator) room('Creator Room', me.rooms.creator, 'Creator code');
    box.append(rooms);
    if (me.rooms.friends) {
      const data = await api('/api/room?id=friends');
      if (data && !data.sample && !data.locked && tab === 'friends') (data.items || []).forEach((it) => { const a = el(/^https:\/\//.test(it.url || '') ? 'a' : 'div', 'roomitem'); if (a.tagName === 'A') { a.href = it.url; a.target = '_blank'; a.rel = 'noopener'; } a.append(el('b', null, it.name), el('span', null, it.price || '')); fr.append(a); });
    }
    if (me.invites.length) {
      box.append(el('h4', 'mh', `Friends (${me.invites.length})`));
      const ul = el('ul', 'ledger');
      me.invites.forEach((x) => { const li = el('li'); li.append(el('span', null, x.name), el('small', null, x.city || ''), el('b', 'st', x.status === 'entered' ? 'Came in' : 'Joined')); ul.append(li); });
      box.append(ul);
    }
  }
  // the RSVP page joins the friend and works before and during the opening
  function inviteLink(code) { return `${location.origin}/rsvp?invite=${encodeURIComponent(code)}`; }

  // ----- shop & live timers -----
  let shopT = 0, liveT = 0;
  function shopOpened(id, live) {
    clearTimeout(shopT); clearInterval(liveT);
    shopT = setTimeout(() => { if (!$('shopPanel').hidden) earn('shop', id); }, 10000);
    if (live) liveT = setInterval(() => { if ($('shopPanel').hidden) clearInterval(liveT); else earn('live', id); }, 5 * 60 * 1000);
  }
  function shopClosed() { clearTimeout(shopT); clearInterval(liveT); }

  // ----- opening day: closing countdown, drop alerts, time spent -----
  const banner = el('div', 'closebar'); banner.hidden = true; document.body.append(banner);
  let lastDropShown = 0;
  setInterval(async () => {
    const ev = await event(); if (!ev || !ev.set) return;
    const now = Date.now() + (ev.skew || 0), close = Date.parse(ev.closeAt), left = close - now;
    if (ev.phase === 'open' || (left > 0 && now > Date.parse(ev.openAt))) {
      banner.hidden = !(left > 0 && left <= 30 * 60000);
      if (!banner.hidden) { const m = Math.floor(left / 60000), sec = Math.floor((left % 60000) / 1000); banner.textContent = `The gate closes in ${m}:${String(sec).padStart(2, '0')}`; }
      const d = new Date(now);
      if (d.getUTCMinutes() === ev.dropMinute && now - lastDropShown > 120000) { lastDropShown = now; coinSound(); showToast('The drop is open', 'Limited items for the next hour'); }
    } else banner.hidden = true;
  }, 1000);
  setInterval(() => { if (me && currentVillage() && !document.hidden) earn('ping', ''); }, 60000);

  paintMeBtn();
  if (token()) refresh();

  return {
    pickCharacter, earn, refresh, buysPay: () => !!me?.rules?.orders, shopOpened, shopClosed, openProfile, items: () => me?.items || [],
    vote: async (shopId) => { if (!me) return null; const out = await earn('vote', shopId); return out; },
    votedFor: () => me?.vote || null, coins: () => me?.coins, checkedIn: () => !!me?.popup?.checkin,
    character: () => me?.character || store.get('kc.character') || 'mina',
    invite: () => invite,
    signedIn: (out) => { if (out.token) store.set('kc.token', out.token); setMe(out.me); },
  };
}
