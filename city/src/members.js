// Members UI: character picker, "My KOLLAB" profile (Me · Coins · Explore · Live · Friends),
// coin toasts, friend invites and the door sound. Coins are only ever given by the server.
import * as THREE from 'three';
import { chibi } from './common.js';

// Six KOLLAB City characters, in brand colors (red, black, white, silver).
export const CHARACTERS = [
  { id: 'mina', name: 'Mina', title: 'The Trend Scout', village: 'Seongsu', likes: ['New pop-ups', 'Glass skin', 'Iced oat latte'], quote: 'First in line, every Saturday.',
    look: { seed: 7, shirt: 0xDC1F26, pants: 0x0A0A0A, hair: 0x2a1d16, long: true } },
  { id: 'jun', name: 'Jun', title: 'The Beat Hunter', village: 'Hongdae', likes: ['Vinyl', 'Street fashion', 'Late-night live sets'], quote: 'If there is a stage, I am there.',
    look: { seed: 11, shirt: 0x0A0A0A, pants: 0x3a3a3a, hair: 0x111111, cap: 0xDC1F26, headphones: true } },
  { id: 'sora', name: 'Sora', title: 'The Skin Nerd', village: 'Cheongdam', likes: ['Serums', 'Ingredient lists', 'Sheet-mask Sundays'], quote: 'Read the label, then fall in love.',
    look: { seed: 23, shirt: 0xffffff, pants: 0xD3D3D3, hair: 0x3b2a20, long: true, shoes: 0x0A0A0A } },
  { id: 'hana', name: 'Hana', title: 'The Island Soul', village: 'Jeju', likes: ['Camellia oil', 'Sunrise yoga', 'Green tea'], quote: 'Slow beauty, ocean air.',
    look: { seed: 31, shirt: 0xD3D3D3, pants: 0xffffff, hair: 0x1d1410, long: true, backpack: 0xDC1F26 } },
  { id: 'dohyun', name: 'Dohyun', title: 'The Collector', village: 'Euljiro', likes: ['Limited drops', 'Risograph prints', 'Vintage finds'], quote: 'The rare ones are worth the walk.',
    look: { seed: 43, shirt: 0x0A0A0A, pants: 0x0A0A0A, hair: 0x15100c, backpack: 0xD3D3D3, shoes: 0xDC1F26 } },
  { id: 'yuna', name: 'Yuna', title: 'The Live Host', village: 'Seongsu', likes: ['Going live', 'Lip tints', 'Meeting fans'], quote: 'Say hi in the chat!',
    look: { seed: 57, shirt: 0xDC1F26, pants: 0xffffff, hair: 0x5a3a26, long: true, shoes: 0xDC1F26 } },
];
export const charById = (id) => CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];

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

// ---------- character thumbnails (drawn once, offscreen) ----------
let thumbs = null;
function renderThumbs() {
  if (thumbs) return thumbs;
  thumbs = {};
  try {
    const W = 240, H = 300;
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(W, H); r.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc6c0, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(2, 3, 4); scene.add(sun);
    const cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 50); cam.position.set(0.9, 1.25, 4.6); cam.lookAt(0, 0.82, 0);
    for (const c of CHARACTERS) {
      const fig = chibi(c.look); fig.rotation.y = -0.35; scene.add(fig);
      r.render(scene, cam); thumbs[c.id] = r.domElement.toDataURL('image/png');
      scene.remove(fig); fig.traverse((o) => o.geometry && o.geometry.dispose());
    }
    r.dispose(); r.forceContextLoss?.();
  } catch { /* no WebGL: cards show initials */ }
  return thumbs;
}
function avatarImg(id, cls = 'av') {
  const t = renderThumbs()[id];
  if (t) { const i = el('img', cls); i.src = t; i.alt = ''; return i; }
  const d = el('span', cls + ' noimg', charById(id).name[0]); return d;
}

// ---------- door sound (made in the browser, no audio file) ----------
let actx = null;
export function unlockAudio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch { actx = null; }
}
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
  const { store, $, openSheet, closeSheets, villages, sail, currentVillage, onCharacter, canSail } = deps;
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
  async function earn(type, ref) {
    const out = await api('/api/earn', { type, ref });
    if (!out || !out.me) return;
    setMe(out.me);
    const labels = { shop: 'New shop visited', village: `First trip to ${VILLAGE_META[ref]?.name || ref}`, live: 'Watched a live show', vote: 'Thanks for voting', secret: 'Secret code', calendar: 'Added to calendar' };
    if (out.coins > 0) { coinSound(); showToast(`+${fmt(out.coins)} coins`, labels[type]); }
    else if (out.stamped) showToast('New passport stamp', STAMP_META[type === 'live' ? 'live' : type === 'vote' ? 'vote' : ref]?.[0]);
    return out;
  }

  // ----- character picker -----
  let picked = store.get('kc.character') || 'mina', afterPick = null;
  function renderPicker() {
    const grid = $('charGrid'); grid.textContent = '';
    for (const c of CHARACTERS) {
      const b = el('button', 'char' + (c.id === picked ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-pressed', c.id === picked);
      b.append(avatarImg(c.id), el('b', null, c.name), el('small', null, c.title));
      b.addEventListener('click', () => { picked = c.id; renderPicker(); });
      grid.append(b);
    }
    const c = charById(picked), card = $('charCard'); card.textContent = '';
    card.append(infoCard(c));
    $('charGo').textContent = `Play as ${c.name}`;
  }
  function infoCard(c) {
    const wrap = el('div', 'info');
    const h = el('div', 'infohead'); h.append(el('b', null, c.name), el('span', null, c.title)); wrap.append(h);
    const dl = el('dl');
    const row = (k, v) => { dl.append(el('dt', null, k), el('dd', null, v)); };
    row('Favorite village', c.village); row('Likes', c.likes.join(' · '));
    wrap.append(dl, el('q', null, c.quote));
    return wrap;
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
    const m = await api('/api/me'); if (m) setMe(m);
  }
  function renderTab() {
    document.querySelectorAll('#meTabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab));
    const box = $('meBody'); box.textContent = ''; box.scrollTop = 0;
    if (!me) {
      box.append(el('p', 'empty', 'Check in at the gate to start your passport and earn KOLLAB coins.'));
      return;
    }
    ({ me: tabMe, coins: tabCoins, explore: tabExplore, live: tabLive, rooms: tabRooms, friends: tabFriends })[tab](box);
  }
  function section(box, title, sub) { const s = el('section', 'msec'); s.append(el('h3', null, title)); if (sub) s.append(el('p', 'sub', sub)); box.append(s); return s; }

  function tabMe(box) {
    const c = charById(me.character);
    const hero = el('div', 'mehero');
    const left = el('div', 'meav'); left.append(avatarImg(c.id, 'big'));
    const right = el('div', 'meinfo');
    const badges = el('div', 'badges'); badges.append(el('span', 'tier', me.tier));
    if (me.founder) badges.append(el('span', 'tier founder', 'Founders Member'));
    if (me.items.includes('gatekey')) badges.append(el('span', 'tier key', 'Gate Key'));
    right.append(badges, el('h3', null, me.name), el('p', 'sub', `${me.city || ''}${me.memberNo ? ' · Member #' + me.memberNo : ''} · since ${new Date(me.since).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`));
    right.append(infoCard(c));
    const change = el('button', 'ghost', 'Change character'); change.type = 'button';
    change.addEventListener('click', () => pickCharacter(async (id) => { const m = await api('/api/me', { character: id }); if (m) setMe(m); onCharacter(id); openSheet('meSheet'); tab = 'me'; renderTab(); }));
    right.append(change);
    hero.append(left, right); box.append(hero);

    const stats = el('div', 'stats');
    const stat = (n, l) => { const s = el('div', 'stat'); s.append(el('b', null, n), el('span', null, l)); stats.append(s); };
    stat(fmt(me.coins), 'KOLLAB coins'); stat(dollars(me.coins), 'Coin value'); stat(String(me.visits), 'Pop-up visits');
    stat(String(me.activeStamps.filter((s) => me.stamps[s]).length) + '/' + me.activeStamps.length, 'Stamps');
    box.append(stats);

    if (me.rsvp) {
      const w = section(box, 'Opening day waitlist', `You RSVP'd as #${fmt(me.rsvp.no)}. Each friend who joins with your code moves you up ${me.rules.waitlistBump} places${me.rules.sample ? ' (sample rule)' : ''}.`);
      const pl = el('div', 'invcode'); pl.append(el('span', null, 'Your place in line'), el('b', null, '#' + fmt(me.rsvp.place))); w.append(pl);
    }
    const t = section(box, 'Membership', me.nextTier ? `${me.nextTier.visitsLeft} more pop-up visit${me.nextTier.visitsLeft > 1 ? 's' : ''} to ${me.nextTier.id}.` : 'Top tier reached. VVIP opens later.');
    const tiers = el('ol', 'tiers');
    ['Explorer', 'Insider', 'VIP', 'VVIP'].forEach((id) => { const li = el('li', id === me.tier ? 'on' : ''); li.append(el('b', null, id), el('small', null, TIER_INFO[id] || 'Criteria coming soon')); tiers.append(li); });
    t.append(tiers);

    const p = section(box, 'Passport stamps', 'Collect stamps around KOLLAB City. Five stamps earn a coin bonus.');
    const grid = el('div', 'stamps');
    me.stampList.forEach((id) => {
      const got = me.stamps[id], soon = !me.activeStamps.includes(id);
      const s = el('div', 'stamp' + (got ? ' got' : '') + (soon ? ' soon' : ''));
      s.append(el('span', 'ring', got ? '✓' : STAMP_META[id][0][0]), el('b', null, STAMP_META[id][0]), el('small', null, got ? got : STAMP_META[id][1]));
      grid.append(s);
    });
    p.append(grid);

    const o = section(box, 'Past orders');
    if (!me.orders.length) o.append(el('p', 'empty', 'No orders yet. Orders show here once checkout connects to the KOLLAB Shopify store.'));
    else {
      const ul = el('ul', 'ledger');
      me.orders.forEach((x) => { const li = el('li'); li.append(el('span', null, `${x.name || 'Order'} · ${new Date(x.at).toLocaleDateString('en-US')}`), el('b', null, x.total || '')); ul.append(li); });
      o.append(ul);
    }
    box.append(el('p', 'fine', `Signed in as ${me.email}.`));
  }

  function tabCoins(box) {
    const w = el('div', 'wallet');
    w.append(el('span', 'coin big', 'K'));
    const v = el('div'); v.append(el('b', null, fmt(me.coins) + ' coins'), el('span', null, `worth ${dollars(me.coins)} · 100 coins = $1`)); w.append(v);
    box.append(w);
    const pct = Math.min(100, (me.popup.earned / me.popup.cap) * 100);
    const cap = section(box, 'This pop-up', `You can earn up to ${fmt(me.popup.cap)} coins (${dollars(me.popup.cap)}) per pop-up. Coins from purchases don't count toward this.`);
    const bar = el('div', 'bar'); const fill = el('i'); fill.style.width = pct + '%'; bar.append(fill);
    cap.append(bar, el('p', 'sub', `${fmt(me.popup.earned)} of ${fmt(me.popup.cap)} earned`));

    const sc = section(box, 'Secret code', 'Hosts say a secret code during live shows. Enter it here for bonus coins.');
    const form = el('form', 'secret'); const inp = el('input'); inp.placeholder = 'Enter the code'; inp.maxLength = 20; inp.autocapitalize = 'characters';
    const go = el('button', 'go', 'Redeem'); go.type = 'submit'; const msg = el('p', 'sub');
    form.append(inp, go); sc.append(form, msg);
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); if (!inp.value.trim()) return; go.disabled = true;
      const out = await earn('secret', inp.value.trim()); go.disabled = false;
      const m = out?.msg; msg.textContent = m === 'ok' ? 'Redeemed!' : m === 'used' ? 'You already used this code.' : m === 'expired' ? 'This code has expired.' : 'That code does not work. Check the spelling.';
      if (m === 'ok') inp.value = '';
    });
    const r = me.rules, ways = section(box, 'Ways to earn', r.sample ? 'Sample amounts. KOLLAB will confirm the final numbers.' : null);
    const ul = el('ul', 'ways');
    [[`RSVP and make your profile`, r.signup, 'once'], ['Turn on text alerts', r.sms, 'once'], ['Add the opening to your calendar', r.calendar, 'once'],
      ['Post the poster on Instagram (tag @kollab_la)', r.igPost, 'once, after KOLLAB checks it'], ['A friend RSVPs with your code', r.friendRsvp, `up to ${r.friendRsvpMax} friends`],
      ['Check in at a pop-up', r.checkin, 'each pop-up'], ['Vote for the best shop', r.vote, 'each pop-up'], ['Visit a new shop (10 seconds)', r.shop, 'each shop'],
      ['First ferry trip to a village', r.village, 'each village'], ['Watch a live show (5 minutes)', r.live, `up to ${fmt(r.liveMax)}`],
      [`Collect ${r.passportAt} passport stamps`, r.passport, 'once'], ['Invite a friend (after their first purchase)', r.invite, 'each friend']]
      .forEach(([k, n, note]) => { const li = el('li'); li.append(el('span', null, k), el('small', null, note), el('b', null, '+' + fmt(n))); ul.append(li); });
    ways.append(ul);
    ways.append(el('p', 'sub', 'Spending coins at checkout opens when the shops connect to Shopify.'));

    const h = section(box, 'History');
    const list = me.ledger.filter((x) => x.coins > 0);
    if (!list.length) h.append(el('p', 'empty', 'No coins yet.'));
    else {
      const ul2 = el('ul', 'ledger');
      list.forEach((x) => { const li = el('li'); li.append(el('span', null, x.note), el('small', null, new Date(x.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })), el('b', null, '+' + fmt(x.coins))); ul2.append(li); });
      h.append(ul2);
    }
  }

  function tabExplore(box) {
    const here = currentVillage();
    const s = section(box, 'Map of KOLLAB City', 'Tap a village to sail there. Your first trip to each village earns a stamp and coins.');
    const map = el('div', 'citymap');
    map.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M-5 70 C 20 62, 30 78, 50 70 S 80 55, 105 62" fill="none" stroke="#9fc8e6" stroke-width="9" stroke-linecap="round"/><path d="M60 100 C 70 92, 90 92, 105 96" fill="none" stroke="#9fc8e6" stroke-width="14"/></svg>';
    for (const [id, v] of Object.entries(VILLAGE_META)) {
      const b = el('button', 'pin' + (id === here ? ' here' : '') + (me.stamps[id] ? ' got' : '')); b.type = 'button';
      b.style.left = v.x + '%'; b.style.top = v.y + '%';
      b.append(el('b', null, v.name), el('small', null, id === here ? 'You are here' : me.stamps[id] ? 'Stamped' : 'Not visited'));
      b.disabled = id === here || !villages[id];
      b.addEventListener('click', () => { if (!canSail()) return; closeSheets(); sail(id); });
      map.append(b);
    }
    s.append(map);
    const ul = el('ul', 'vlist');
    for (const [id, v] of Object.entries(VILLAGE_META)) {
      const li = el('li'); li.append(el('b', null, `${v.name} ${v.ko}`), el('span', null, v.note));
      const go = el('button', 'ghost', id === here ? 'Here' : 'Sail'); go.type = 'button'; go.disabled = id === here;
      go.addEventListener('click', () => { if (!canSail()) return; closeSheets(); sail(id); });
      li.append(go); ul.append(li);
    }
    s.append(ul);
  }

  async function tabLive(box) {
    const s = section(box, 'Live now across KOLLAB City');
    const wait = el('p', 'empty', 'Loading live shows…'); s.append(wait);
    let data = null;
    try { const r = await fetch('/api/live', { cache: 'no-store' }); if (r.ok) data = await r.json(); } catch { /* offline */ }
    if (tab !== 'live') return;
    wait.remove();
    if (!data) { s.append(el('p', 'empty', 'Could not load live shows. Try again in a moment.')); return; }
    if (Object.values(data).some((v) => v.sample)) s.append(el('p', 'sub', 'Sample schedule until real live shows are set.'));
    const la = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' });
    let any = false;
    for (const [vid, v] of Object.entries(data)) {
      const names = Object.fromEntries((villages[vid]?.city.shops || []).map((x) => [x.id, x.name]));
      const rows = Object.entries(v.shops || {}).filter(([, l]) => l.status === 'live' || l.status === 'next')
        .sort((a, b) => (a[1].status === 'live' ? 0 : 1) - (b[1].status === 'live' ? 0 : 1));
      if (!rows.length) continue;
      any = true;
      const g = el('div', 'livegroup'); g.append(el('h4', null, VILLAGE_META[vid]?.name || vid));
      rows.forEach(([sid, l]) => {
        const row = el('div', 'liverow');
        row.append(el('span', l.status === 'live' ? 'pill live' : 'pill', l.status === 'live' ? 'LIVE' : 'NEXT'), el('b', null, names[sid] || sid),
          el('small', null, l.status === 'live' ? (l.endsAt ? 'until ' + la.format(new Date(l.endsAt)) + ' PT' : 'on air') : (l.startsAt ? la.format(new Date(l.startsAt)) + ' PT' : 'soon')));
        if (l.status === 'live' && l.url) { const a = el('a', 'watch', 'Watch'); a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; a.addEventListener('click', () => earn('live', sid)); row.append(a); }
        g.append(row);
      });
      s.append(g);
    }
    if (!any) s.append(el('p', 'empty', 'No live shows right now. Check back on Saturday.'));
    await dropsSection(box);
    voteSection(box);
    await boardsSection(box);
  }
  async function dropsSection(box) {
    const ev = await event();
    const s = section(box, `Drops at :${String(ev?.dropMinute ?? 6).padStart(2, '0')} every hour`, 'Limited products or pop-up prices open at 6 minutes past each hour on opening day.');
    const next = nextDrop(ev);
    const card = el('div', 'invcode'); card.append(el('span', null, next ? 'Next drop' : 'Drops'), el('b', 'dropT', next ? dropText(next) : (ev?.set ? 'Opening day is over' : 'Opening date coming soon')));
    s.append(card);
    const items = ev?.drops?.items || [];
    if (!items.length) s.append(el('p', 'sub', ev?.drops?.sample ? 'Drop products will be announced. (Sample)' : 'Drop products will be announced.'));
    else { const ul = el('ul', 'ledger'); items.forEach((d) => { const li = el('li'); li.append(el('span', null, d.title || ''), el('small', null, d.at ? new Date(d.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' }) + ' PT' : ''), el('b', null, d.note || '')); ul.append(li); }); s.append(ul); }
  }
  function voteSection(box) {
    const vid = currentVillage() || 'seongsu', shops = villages[vid]?.city.shops || [];
    const s = section(box, 'Vote: best shop today', me.vote ? 'Thanks for voting! You can change your vote.' : 'Pick your favorite shop. One vote per pop-up.');
    const grid = el('div', 'votes');
    shops.forEach((x) => {
      const b = el('button', 'vbtn' + (me.vote === x.id ? ' on' : ''), x.name); b.type = 'button';
      b.addEventListener('click', async () => { await earn('vote', x.id); renderTab(); });
      grid.append(b);
    });
    s.append(grid);
  }
  async function boardsSection(box) {
    let b = null; try { const r = await fetch('/api/boards', { cache: 'no-store' }); if (r.ok) b = await r.json(); } catch { /* offline */ }
    if (!b || tab !== 'live') return;
    const names = {}; Object.values(villages).forEach((v) => v.city.shops.forEach((x) => (names[x.id] = x.name)));
    const rank = (title, sub, rows) => {
      const s = section(box, title, sub); if (!rows.length) { s.append(el('p', 'empty', 'No entries yet.')); return; }
      const max = Math.max(...rows.map((r) => r[1]));
      const ol = el('ol', 'rank'); rows.slice(0, 8).forEach(([k, n]) => { const li = el('li'); const bar = el('i'); bar.style.width = (n / max) * 100 + '%'; li.append(el('span', null, k), el('b', null, fmt(n)), bar); ol.append(li); }); s.append(ol);
    };
    rank('Best shop ranking', 'Live votes from today\'s pop-up.', b.votes.map((v) => [names[v.shop] || v.shop, v.n]));
    rank('City battle', 'RSVPs by city. The top city goes up on the village board.', b.cities.map((c) => [c.city, c.n]));
    if (b.creators.length) rank('Founding Creators', 'RSVPs from each creator\'s code.', b.creators.map((c) => [c.handle ? `${c.name} (${c.handle})` : c.name, c.n]));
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

  async function tabRooms(box) {
    const intro = section(box, 'Invite-only rooms', 'Some rooms open only with a code.');
    const card = (title, open, how, render) => {
      const c = el('div', 'room' + (open ? ' open' : ''));
      c.append(el('span', 'tier', open ? 'Unlocked' : 'Locked'), el('h4', null, title));
      if (!open) c.append(el('p', 'sub', how)); else render(c);
      intro.append(c);
    };
    const fr = me.rooms.friends ? await api('/api/room?id=friends') : null;
    card('Friends Room', me.rooms.friends, 'Unlocks when at least one friend joins with your invite code. Early access to limited goods and a host Q&A.', (c) => {
      if (!fr || fr.sample) { c.append(el('p', 'sub', 'Limited goods pre-order and the host Q&A open here before the opening. (Sample: details coming soon.)')); return; }
      if (fr.note) c.append(el('p', 'sub', fr.note));
      (fr.items || []).forEach((it) => { const row = el('div', 'liverow'); row.append(el('span', 'pill live', 'LIMITED'), el('b', null, it.name), el('small', null, it.price || '')); if (/^https:\/\//.test(it.url || '')) { const a = el('a', 'watch', 'Pre-order'); a.href = it.url; a.target = '_blank'; a.rel = 'noopener'; row.append(a); } c.append(row); });
      if (fr.qa) { const q = el('p', 'sub', `Host Q&A: ${fr.qa.title || ''} ${fr.qa.at ? '· ' + new Date(fr.qa.at).toLocaleString('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric', minute: '2-digit' }) + ' PT' : ''}`); c.append(q); }
    });
    const cr = me.rooms.creator ? await api('/api/room?id=creator') : null;
    card('Creator Room', me.rooms.creator, 'Opens for fans who joined with a Founding Creator\'s code. Your creator goes live here.', (c) => {
      if (!cr || cr.sample) { c.append(el('p', 'sub', 'Your creator\'s live show appears here. (Sample)')); return; }
      c.append(el('p', 'sub', `${cr.name}${cr.handle ? ' · ' + cr.handle : ''}${cr.liveAt ? ' · live ' + new Date(cr.liveAt).toLocaleString('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric', minute: '2-digit' }) + ' PT' : ''}`));
      if (/^https:\/\//.test(cr.liveUrl || '')) { const a = el('a', 'watch', 'Watch the live'); a.href = cr.liveUrl; a.target = '_blank'; a.rel = 'noopener'; c.append(a); }
    });
  }

  function tabFriends(box) {
    const link = inviteLink(me.inviteCode);
    const s = section(box, 'Invite friends', `Share your code. When a friend joins and makes a first purchase, you get ${fmt(me.rules.invite)} coins${me.rules.sample ? ' (sample amount)' : ''}, and a Friend stamp when they join.`);
    const code = el('div', 'invcode'); code.append(el('span', null, 'Your code'), el('b', null, me.inviteCode)); s.append(code);
    const lk = el('input', 'invlink'); lk.readOnly = true; lk.value = link; s.append(lk);
    const row = el('div', 'invbtns');
    const copy = el('button', 'go', 'Copy link'); copy.type = 'button';
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(link); } catch { lk.select(); document.execCommand?.('copy'); } copy.textContent = 'Copied'; setTimeout(() => (copy.textContent = 'Copy link'), 1600); });
    row.append(copy);
    if (navigator.share) {
      const sh = el('button', 'ghost', 'Share'); sh.type = 'button';
      sh.addEventListener('click', () => navigator.share({ title: 'KOLLAB City', text: `Come shop with me in KOLLAB City. Use my code ${me.inviteCode}.`, url: link }).catch(() => {}));
      row.append(sh);
    }
    s.append(row);
    if (me.invitedBy) s.append(el('p', 'sub', `You joined with ${me.invitedBy}'s code.`));
    s.append(el('p', 'sub', `${Math.min(me.friendRsvps, me.rules.friendRsvpMax)} of ${me.rules.friendRsvpMax} friend bonuses earned (+${fmt(me.rules.friendRsvp)} coins each).`));
    const kit = el('a', 'ghost kitlink', 'Poster kit and more coins'); kit.href = '/rsvp' + '?from=city'; kit.target = '_blank'; kit.rel = 'noopener'; s.append(kit);
    const f = section(box, `Friends who joined (${me.invites.length})`);
    if (!me.invites.length) f.append(el('p', 'empty', 'No friends yet. Send your link to get started.'));
    else {
      const ul = el('ul', 'ledger');
      me.invites.forEach((x) => { const li = el('li'); li.append(el('span', null, x.name), el('small', null, `${x.city || ''} · ${new Date(x.at).toLocaleDateString('en-US')}`), el('b', 'pend', x.status === 'purchased' ? 'Coins earned' : 'Joined · coins after first purchase')); ul.append(li); });
      f.append(ul);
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
  setInterval(() => { if (me && currentVillage() && !document.hidden) api('/api/earn', { type: 'ping', ref: '' }); }, 60000);

  paintMeBtn();
  if (token()) api('/api/me').then(setMe);

  return {
    pickCharacter, earn, setMe, shopOpened, shopClosed, openProfile, items: () => me?.items || [],
    character: () => me?.character || store.get('kc.character') || 'mina',
    invite: () => invite,
    signedIn: (out) => { if (out.token) store.set('kc.token', out.token); setMe(out.me); },
  };
}
