import * as THREE from 'three';
import { createGate } from './gate.js';
import { chibi, animateChibi, addNameTag, applyEnvironment } from './common.js';
import { CITY as SEONGSU } from './cities/seongsu.js';
import { CITY as HONGDAE } from './cities/hongdae.js';
import { CITY as EULJIRO } from './cities/euljiro.js';
import { CITY as CHEONGDAM } from './cities/cheongdam.js';
import { CITY as JEJU } from './cities/jeju.js';
import { player, setPlayer } from './state.js';
import { gateStatus } from '../worker/gate.js';
import { setupMembers, charById, doorSound, unlockAudio } from './members.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const isTouch = matchMedia('(pointer: coarse)').matches;
// Browsers can block storage for a page shown inside another site (the kollab-la.com page frames the city).
// Never let that stop the city: fall back to memory.
const store = (() => {
  const mem = new Map();
  let ls = null; try { ls = window.localStorage; ls.getItem('kc.test'); } catch { ls = null; }
  return {
    get(k) { try { return ls ? ls.getItem(k) : (mem.has(k) ? mem.get(k) : null); } catch { return mem.has(k) ? mem.get(k) : null; } },
    set(k, v) { mem.set(k, v); try { ls && ls.setItem(k, v); } catch { /* blocked: memory only */ } },
  };
})();
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));

const gate = createGate();
applyEnvironment(renderer, gate.scene, 0.4);
let active = gate; // the scene object being shown
let village = null, me = null;
let camera = gate.camera;

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  gate.resize(w, h);
  if (village) village.fit(w, h);
}
addEventListener('resize', resize); resize();

// ---------- sheets ----------
function openSheet(id) { document.querySelectorAll('.sheet,.panel').forEach((s) => (s.hidden = s.id !== id)); }
function closeSheets() { document.querySelectorAll('.sheet,.panel').forEach((s) => (s.hidden = true)); if (village) village.focusOn(null); members?.shopClosed(); }
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeSheets));
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheets(); });

// ---------- gate status from the server ----------
let status = null, clockOffset = 0;
const params = new URLSearchParams(location.search);
// Villages that are open. Each one is its own module, loaded when the visitor gets there.
const VILLAGES = {
  seongsu: { city: SEONGSU, ko: '\uc131\uc218', title: 'Seongsu', load: () => import('./seongsu/index.js').then((m) => m.createSeongsu) },
  hongdae: { city: HONGDAE, ko: '\ud64d\ub300', title: 'Hongdae', load: () => import('./hongdae/index.js').then((m) => m.createHongdae) },
  cheongdam: { city: CHEONGDAM, ko: '\uccad\ub2f4', title: 'Cheongdam', load: () => import('./cheongdam/index.js').then((m) => m.createCheongdam) },
  jeju: { city: JEJU, ko: '\uc81c\uc8fc', title: 'Jeju', load: () => import('./jeju/index.js').then((m) => m.createJeju) },
  euljiro: { city: EULJIRO, ko: '\uc744\uc9c0\ub85c', title: 'Euljiro', load: () => import('./euljiro/index.js').then((m) => m.createEuljiro) },
};
let villageId = VILLAGES[params.get('village')] ? params.get('village') : 'seongsu';
// RSVP avatar item: a small red Gate Key charm worn on the chest
function addGateKey(m) {
  const red = new THREE.MeshStandardMaterial({ color: 0xDC1F26, metalness: 0.4, roughness: 0.35, emissive: 0x3a0005 });
  const key = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 18), red); ring.position.y = 0.05; key.add(ring);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.11, 0.018), red); shaft.position.y = -0.04; key.add(shaft);
  const bit = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.02, 0.018), red); bit.position.set(0.018, -0.085, 0); key.add(bit);
  key.position.set(0.06, 0.86, 0.13); m.add(key);
}
function makeMe(charId) {
  const m = chibi(charById(charId).look);
  m.scale.setScalar(1.15);
  if (members && members.items().includes('gatekey')) addGateKey(m);
  if (player.name) addNameTag(m, player.name);
  return m;
}
// the browser only lets a page play sound after a tap
addEventListener('pointerdown', unlockAudio, { capture: true });
const members = setupMembers({
  store, $, openSheet, closeSheets, villages: VILLAGES,
  currentVillage: () => (active === gate ? null : villageId),
  canSail: () => active !== gate && !riding,
  sail: (id) => { const v = CITY.villages.find((x) => x.id === id) || { id, name: id.toUpperCase(), note: '', open: true }; sailTo({ ...v, open: true }); },
  onCharacter: (id) => {
    if (!me) return;
    const parent = me.parent, pos = me.position.clone(), ry = me.rotation.y;
    if (parent) parent.remove(me);
    me = makeMe(id); me.position.copy(pos); me.rotation.y = ry;
    if (parent) parent.add(me);
  },
});
let CITY = VILLAGES[villageId].city;
async function loadStatus() {
  const q = new URLSearchParams();
  if (params.get('preview')) q.set('preview', params.get('preview'));
  if (params.get('key')) q.set('key', params.get('key'));
  try {
    const tok = store.get('kc.token');
    const r = await fetch('/api/gate' + (q.toString() ? '?' + q : ''), { cache: 'no-store', headers: tok ? { authorization: 'Bearer ' + tok } : {} });
    if (!r.ok) throw new Error('status ' + r.status);
    status = await r.json();
  } catch {
    // No server (plain static preview): work it out here, always as closed unless preview=open.
    status = gateStatus(Date.now(), { timeZone: 'America/Los_Angeles', day: 6, openHour: 13, closeHour: 17 });
    status.openHour = 13; status.closeHour = 17;
    if (params.get('preview') === 'open') { status.open = true; status.preview = 'open'; }
    if (params.get('preview') === 'closed') { status.open = false; status.preview = 'closed'; }
  }
  clockOffset = Date.parse(status.serverTime) - Date.now();
  const ev = status.event && status.event.set ? status.event : null;
  const laDate = (iso) => new Date(iso).toLocaleString('en-US', { timeZone: 'America/Los_Angeles', weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  $('gsText').textContent = ev ? (ev.phase === 'preview' ? 'Preview night: Founders Members and creators only.' : ev.phase === 'after' ? 'Opening day is over. Thank you for coming!' : `Opens ${laDate(ev.openAt)} PT.`) : `Opens Saturday ${hourLabel(status.openHour)} PT.`;
  $('previewChip').hidden = !status.preview;
  if (status.preview) $('previewChip').textContent = status.preview === 'open' ? 'Preview: open' : 'Preview: closed';
  $('hint').textContent = status.open ? 'Tap the gate to enter' : 'Tap the gate';
}

const hourLabel = (h) => `${h % 12 || 12}${h < 12 ? 'AM' : 'PM'}`;
const pad = (n) => String(n).padStart(2, '0');
function untilText(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return { board: d > 0 ? `${d}D ${pad(h)}:${pad(m)}` : `${pad(h)}:${pad(m)}:${pad(sec)}`, long: `${d ? d + 'd ' : ''}${pad(h)}h ${pad(m)}m ${pad(sec)}s` };
}
let lastBoard = '';
function tickCountdown() {
  if (!status) return;
  const now = Date.now() + clockOffset;
  if (!status.preview && status.open && status.closesAt && now >= Date.parse(status.closesAt)) { loadStatus(); return; }
  if (!status.preview && !status.open && status.opensAt && now >= Date.parse(status.opensAt)) { loadStatus(); return; }
  let board, sub;
  if (status.open && status.forced) { board = 'OPEN NOW'; sub = 'WELCOME TO KOLLAB CITY'; }
  else if (status.open && status.event && status.event.set) { board = 'OPEN NOW'; sub = 'OPENING DAY'; }
  else if (status.open) { board = 'OPEN NOW'; sub = `SATURDAY ${hourLabel(status.openHour ?? 13)}–${hourLabel(status.closeHour ?? 17)} PT`; }
  else if (status.event && status.event.set && status.event.phase === 'after') { board = 'SEE YOU SOON'; sub = 'RSVP FOR THE NEXT POP-UP'; }
  else { const t = untilText(Date.parse(status.opensAt) - now); board = t.board; sub = `OPENS SATURDAY ${hourLabel(status.openHour ?? 13)} PT`; $('gsCount').textContent = t.long; }
  if (board !== lastBoard) { gate.setCountdown(board, sub); lastBoard = board; }
}

// ---------- tapping ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let down = null, pressTimer = null, longPressed = false;
function pick(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(active.pickables, false)[0] || null;
}
const walking = () => village && village.follow.on;
let lookDrag = null, lastLook = -1e9;
// fingers on the screen: one finger turns (walk) or slides (map) the view, two fingers pinch to zoom
const touches = new Map();
let pinch = null;
const pinchDist = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
const pinchMid = () => { const [a, b] = [...touches.values()]; return { clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }; };
function groundAt(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const p = new THREE.Vector3();
  return ray.ray.intersectPlane(groundPlane, p) ? p : null;
}
// zoom by a factor (k > 1 = farther), in walk view or map view
function zoomBy(k, e) {
  if (!village) return;
  if (walking()) { const f = village.follow; f.distGoal = THREE.MathUtils.clamp(f.distGoal * k, 3.2, 16); }
  else village.zoomMap(k, e ? groundAt(e) : null);
}
canvas.addEventListener('pointerdown', (e) => {
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touches.size === 2 && active !== gate) {
    pinch = { d: pinchDist() }; clearTimeout(pressTimer); down = null; lookDrag = null; return;
  }
  if (touches.size > 2) return;
  down = { x: e.clientX, y: e.clientY }; longPressed = false;
  if (active !== gate) { lookDrag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); }
  if (active !== gate && e.pointerType !== 'mouse') {
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => { const h = pick(e); if (h && h.object.userData.shop) { longPressed = true; setHover(h.object.userData.shop); } }, 450);
  }
});
const lift = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; };
canvas.addEventListener('pointercancel', (e) => { lift(e); lookDrag = null; down = null; });
canvas.addEventListener('pointerup', (e) => {
  lift(e);
  clearTimeout(pressTimer);
  if (lookDrag && lookDrag.id === e.pointerId) lookDrag = null;
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  down = null;
  if (longPressed) { setTimeout(() => setHover(null), 1400); return; }
  if (moved > 10) return;
  const hit = pick(e);
  if (active === gate) { if (hit) onGateTap(); return; }
  if (!hit) { if (walking()) walkToGround(e); return; }
  const u = hit.object.userData;
  if (u.shop) goToShop(u.shop);
  else if (u.boardRow) goToShop(u.boardRow);
  else if (u.board) openBoard();
  else if (u.dock) goToDock();
});
canvas.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && touches.size === 2) {
    const d = pinchDist(); if (d > 10 && pinch.d > 10) zoomBy(pinch.d / d, pinchMid());
    pinch.d = d; return;
  }
  if (lookDrag && lookDrag.id === e.pointerId && village) {
    const dx = e.clientX - lookDrag.x, dy = e.clientY - lookDrag.y;
    lookDrag.x = e.clientX; lookDrag.y = e.clientY;
    if (Math.hypot(e.clientX - down?.x, e.clientY - down?.y) > 8 || !down) {
      clearTimeout(pressTimer);
      if (walking()) {
        // gentle turn: slower than before and eased in the camera, so it never whips around
        const f = village.follow;
        f.yawGoal -= dx * 0.0042;
        f.pitchGoal = THREE.MathUtils.clamp(f.pitchGoal + dy * 0.003, 0.1, 0.9);
        lastLook = performance.now();
      } else if (village.mapZoom < 0.999) {
        // map view zoomed in: slide the map under the finger
        const a = groundAt({ clientX: e.clientX - dx, clientY: e.clientY - dy }), b = groundAt(e);
        if (a && b) village.panMap(a.x - b.x, a.z - b.z);
      }
    }
  }
  if (active === gate || e.pointerType !== 'mouse') return;
  const h = pick(e), u = h && h.object.userData;
  setHover(u && u.shop ? u.shop : null);
  canvas.style.cursor = u && (u.shop || u.board || u.boardRow || u.dock) ? 'pointer' : '';
});

// tap on open ground: walk there
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), gp = new THREE.Vector3();
function walkToGround(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (riding) return;
  if (village.groundHit) { const p = village.groundHit(ray); if (!p) return; gp.copy(p); }
  else if (!ray.ray.intersectPlane(groundPlane, gp)) return;
  const [x, z] = village.nav.nearestFree(gp.x, gp.z);
  showMarker(x, z);
  walkTo(new THREE.Vector3(x, 0, z));
}
let marker = null;
function showMarker(x, z) {
  if (!marker) {
    marker = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 32), new THREE.MeshBasicMaterial({ color: 0xDC1F26, transparent: true, depthWrite: false }));
    marker.rotation.x = -Math.PI / 2; village.scene.add(marker);
  }
  marker.position.set(x, (village.heightAt ? village.heightAt(x, z) : 0) + 0.06, z); marker.userData.t = 0; marker.visible = true;
}
// wheel zoom
canvas.addEventListener('wheel', (e) => {
  if (!village || active === gate) return;
  e.preventDefault();
  // trackpads send many small steps, mouse wheels a few big ones: scale by the amount, capped
  const step = THREE.MathUtils.clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -120, 120) / 100;
  zoomBy(Math.exp(step * 0.12), e);
}, { passive: false });
// browsers' own page zoom gestures (Safari) would fight the pinch: block them
['gesturestart', 'gesturechange'].forEach((n) => document.addEventListener(n, (e) => e.preventDefault()));
// keyboard: WASD / arrows
const keys = new Set();
addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('input,textarea,select')) return; const k = e.key.toLowerCase(); if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) { keys.add(k); if (walking()) e.preventDefault(); } });
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
// on-screen stick for phones
const stick = { x: 0, y: 0, id: null };
(function makeStick() {
  const el = $('stick'), knob = el.querySelector('i');
  const set = (e) => {
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    stick.x = dx; stick.y = dy; knob.style.transform = `translate(${dx * R * 0.55}px, ${dy * R * 0.55}px)`;
  };
  el.addEventListener('pointerdown', (e) => { stick.id = e.pointerId; el.setPointerCapture(e.pointerId); set(e); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) set(e); });
  const end = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
})();
function setWalkMode(on) {
  village.setFollow(on, on ? me.rotation.y + Math.PI : undefined);
  $('mapBtn').textContent = on ? 'Map' : 'Walk';
  $('stick').hidden = !(on && isTouch);
  document.body.classList.toggle('walkmode', on);
}

function onGateTap() {
  if (!status || gate.isBusy()) return;
  if (!status.open) { openSheet('gateSheet'); return; }
  if (!player.name) {
    if (store.get('kc.profile') && store.get('kc.character')) { openEntry(); return; }
    members.pickCharacter(() => openEntry());
    return;
  }
  startOpening();
}

// ---------- check-in form ----------
const form = $('entryForm');
function openEntry() {
  try {
    const saved = JSON.parse(store.get('kc.profile') || 'null');
    if (saved) { $('fName').value = saved.name || ''; $('fEmail').value = saved.email || ''; $('fCity').value = saved.city || ''; }
  } catch { /* ignore */ }
  openSheet('entrySheet');
}
$('fPhone').addEventListener('input', () => { $('smsRow').hidden = !$('fPhone').value.trim(); });
function showErrors(errors) {
  form.querySelectorAll('[data-err]').forEach((p) => { p.textContent = errors[p.dataset.err] || ''; });
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    name: $('fName').value.trim(), email: $('fEmail').value.trim(), city: $('fCity').value,
    phone: $('fPhone').value.trim(), smsConsent: $('fSms').checked, privacyAccepted: $('fPrivacy').checked,
    character: members.character(), invite: members.invite(), village: villageId,
  };
  const errors = {};
  if (!body.name) errors.name = 'Enter your name.';
  if (!/^\S+@\S+\.\S+$/.test(body.email)) errors.email = 'Enter a valid email.';
  if (!body.city) errors.city = 'Choose your city.';
  if (body.phone && !body.smsConsent) errors.smsConsent = 'Check the box to get texts, or leave the phone empty.';
  if (!body.privacyAccepted) errors.privacy = 'Accept the Privacy Terms to enter.';
  showErrors(errors);
  if (Object.keys(errors).length) return;
  $('entryGo').disabled = true; $('entryGo').textContent = 'Checking in…';
  try {
    const r = await fetch('/api/visitors', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || !out.ok) { showErrors(out.errors || { form: 'Could not check in. Please try again.' }); return; }
    store.set('kc.profile', JSON.stringify({ name: out.name, email: body.email, city: out.city }));
    setPlayer({ name: out.name, city: out.city });
    members.signedIn(out);
    closeSheets();
    startOpening();
  } catch {
    showErrors({ form: 'Could not check in. Check your connection and try again.' });
  } finally {
    $('entryGo').disabled = false; $('entryGo').textContent = 'Enter KOLLAB City';
  }
});

function startOpening() {
  closeSheets();
  $('hint').hidden = true;
  const villageReady = VILLAGES[villageId].load(); // start loading while the doors open
  doorSound();
  gate.open(async () => {
    $('fade').classList.add('on');
    const create = await villageReady;
    await new Promise((r) => setTimeout(r, 500));
    enterVillage(create);
    $('fade').classList.remove('on');
  });
}

// ---------- Seongsu ----------
const labels = new Map();
let cityState = null, hoverId = null;
const cart = (() => { try { return JSON.parse(store.get('kc.cart') || '[]'); } catch { return []; } })();

let cityTimer = null;
function enterVillage(create, arrived = false) {
  const old = village;
  village = create(CITY);
  renderer.toneMapping = THREE.NeutralToneMapping;
  applyEnvironment(renderer, village.scene, 0.5);
  camera = village.camera;
  if (!me) {
    me = makeMe(members.character());
  }
  walk = null; riding = false; marker = null;
  me.position.copy(village.arrival);
  me.rotation.y = Math.PI;
  village.scene.add(me);
  active = village;
  setPlayer({ scene: villageId, x: me.position.x, z: me.position.z, ry: me.rotation.y });
  members.earn('village', villageId);
  $('where').textContent = `${CITY.name} \u00b7 ${VILLAGES[villageId].ko}`;
  $('tools').hidden = false; $('zoomBtns').hidden = false;
  buildLabels();
  updateCartCount();
  resize();
  const forced = params.get('sky');
  village.setSky(forced === 'evening' ? 'evening' : 'day', true);
  cityState = null;
  loadCity();
  if (!cityTimer) cityTimer = setInterval(loadCity, 5 * 60 * 1000);
  // free the previous scene's GPU memory (the gate, or the village we sailed from)
  (old ? old.scene : gate.scene).traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  $('hint').textContent = `Welcome to ${VILLAGES[villageId].title}`; $('hint').hidden = false;
  const v = village;
  setTimeout(() => {
    if (village !== v) return;
    if (!riding && !walk) { me.position.copy(village.walkStart); me.rotation.y = village.walkStartYaw ?? Math.PI; }
    setWalkMode(true);
    $('hint').textContent = isTouch ? 'Drag to look around \u00b7 stick or tap to walk' : 'Drag to look around \u00b7 WASD or click to walk';
    setTimeout(() => ($('hint').hidden = true), 6000);
  }, +(params.get('intro') || 2400));
}

async function loadCity() {
  try {
    const r = await fetch('/api/city?id=' + CITY.id, { cache: 'no-store' });
    if (!r.ok) throw new Error('status ' + r.status);
    cityState = await r.json();
    clockOffset = Date.parse(cityState.serverTime) - Date.now();
  } catch {
    cityState = cityState || { sample: true, shops: {}, popupEndsAt: null, sky: { mode: 'day' } };
  }
  const forced = params.get('sky');
  village.setSky(forced === 'day' || forced === 'evening' ? forced : cityState.sky.mode);
  if (cityState.sky && cityState.sky.nextSwitch && !forced) {
    const wait = Date.parse(cityState.sky.nextSwitch) - (Date.now() + clockOffset);
    if (wait > 0 && wait < 6 * 3600 * 1000) { clearTimeout(loadCity.t); loadCity.t = setTimeout(loadCity, wait + 2000); }
  }
  for (const [id, s] of village.shops) s.setLive(!!(cityState.shops[id] && cityState.shops[id].status === 'live'));
  village.board.setSample(!!cityState.sample);
  $('bdSample').hidden = !cityState.sample;
  refreshBoard();
  for (const [id, el] of labels) el.classList.toggle('live', !!(cityState.shops[id] && cityState.shops[id].status === 'live'));
}

const laFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' });
const laParts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
function boardRows() {
  if (!cityState) return [];
  const now = Date.now() + clockOffset, rows = [];
  for (const s of CITY.shops) {
    const l = cityState.shops[s.id]; if (!l) continue;
    if (l.status === 'live') {
      const left = Math.max(0, (Date.parse(l.endsAt || '') || now) - now), h = Math.floor(left / 3600000), m = Math.round((left % 3600000) / 60000);
      rows.push({ shop: s.id, name: s.name, status: 'LIVE', live: true, time: l.endsAt ? `ENDS ${h ? h + 'H ' : ''}${m}M` : 'ON AIR', order: 0 });
    } else if (l.status === 'next' && l.startsAt) {
      rows.push({ shop: s.id, name: s.name, status: 'NEXT', live: false, time: laFmt.format(new Date(l.startsAt)).replace(' ', ''), order: Date.parse(l.startsAt) });
    }
  }
  return rows.sort((a, b) => a.order - b.order).slice(0, 4);
}
function refreshBoard() {
  const rows = boardRows();
  village.board.setRows(rows);
  const ul = $('boardList'); ul.textContent = '';
  if (!rows.length) { const li = document.createElement('li'); li.className = 'small'; li.textContent = 'No live shows right now.'; ul.append(li); }
  rows.forEach((r) => {
    const li = document.createElement('li'), b = document.createElement('button'), dot = document.createElement('span'), n = document.createElement('span'), t = document.createElement('span');
    b.type = 'button'; dot.className = 'dot' + (r.live ? ' on' : ''); n.textContent = `${r.name}  ${r.status}`; t.textContent = r.time;
    b.append(dot, n, t); b.addEventListener('click', () => { closeSheets(); goToShop(r.shop); });
    li.append(b); ul.append(li);
  });
}
function openBoard() { refreshBoard(); openSheet('boardSheet'); }

// labels over each shop
function buildLabels() {
  const box = $('labels');
  box.textContent = ''; labels.clear(); hoverId = null;
  for (const s of CITY.shops) {
    const el = document.createElement('div'); el.className = 'lbl';
    el.append(document.createTextNode(s.name));
    const sm = document.createElement('small'); sm.textContent = s.cat; el.append(sm);
    box.append(el); labels.set(s.id, el);
  }
}
function setHover(id) {
  if (id === hoverId) return;
  if (hoverId && labels.get(hoverId)) labels.get(hoverId).classList.remove('big');
  hoverId = id;
  if (id && labels.get(id)) labels.get(id).classList.add('big');
}
const lv = new THREE.Vector3();
function placeLabels() {
  for (const [id, el] of labels) {
    const s = village.shops.get(id);
    const far = walking() && s.labelPos.distanceTo(camera.position) > 34;
    lv.copy(s.labelPos).project(camera);
    el.style.visibility = (lv.z > 1 || far) ? 'hidden' : '';
    const x = (lv.x * 0.5 + 0.5) * innerWidth, y = (-lv.y * 0.5 + 0.5) * innerHeight;
    el.style.transform = `translate(${x | 0}px, ${y | 0}px) translate(-50%, -100%)`;
  }
}

// shop list
function openList() {
  const ul = $('shopList'); ul.textContent = '';
  for (const s of CITY.shops) {
    const li = document.createElement('li'), b = document.createElement('button'), left = document.createElement('span'), sm = document.createElement('small');
    b.type = 'button'; left.textContent = s.name; sm.textContent = s.cat; left.append(sm); b.append(left);
    if (cityState && cityState.shops[s.id] && cityState.shops[s.id].status === 'live') { const lvb = document.createElement('span'); lvb.className = 'lv'; lvb.textContent = 'LIVE'; b.append(lvb); }
    b.addEventListener('click', () => { closeSheets(); goToShop(s.id); });
    li.append(b); ul.append(li);
  }
  openSheet('listSheet');
}
$('listBtn').addEventListener('click', openList);

// cart (sample, kept on this device only)
function updateCartCount() { $('cartCount').hidden = !cart.length; $('cartCount').textContent = String(cart.length); store.set('kc.cart', JSON.stringify(cart)); }
$('cartBtn').addEventListener('click', () => {
  const ul = $('cartList'); ul.textContent = '';
  if (!cart.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = 'Your bag is empty.'; ul.append(li); }
  cart.forEach(([shop, name, price]) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = `${name} \u00b7 ${shop}`; b.textContent = price; li.append(a, b); ul.append(li); });
  openSheet('cartSheet');
});

// ---------- walking ----------
let walk = null, walkT = 0;
function walkTo(target, done) {
  closeSheets();
  const path = village.nav.find(me.position.x, me.position.z, target.x, target.z).map(([x, z]) => new THREE.Vector3(x, 0, z));
  let len = 0; for (let i = 1; i < path.length; i++) len += path[i].distanceTo(path[i - 1]);
  const speed = walking() ? THREE.MathUtils.clamp(len / 3.0, 4.2, 7.5) : THREE.MathUtils.clamp(len / 2.0, 3.2, 11);
  walk = { path, i: 1, speed, done };
  if (path.length < 2 || len < 0.2) { walk = null; done && done(); }
}
function goToShop(id) {
  const s = village.shops.get(id); if (!s) return;
  setHover(null);
  walkTo(s.door, () => { faceTowards(s.x, s.z); openShop(id); });
}
function goToDock() {
  walkTo(village.dockPoint, () => { faceTowards(village.boat.position.x, village.boat.position.z); openFerry(); });
}
function faceTowards(x, z) { me.rotation.y = Math.atan2(x - me.position.x, z - me.position.z); }
const mv = new THREE.Vector3();
function updateWalk(dt) {
  let moving = false;
  // free movement from keys or the stick, relative to the camera
  if (walking() && !riding && village.follow.k >= 1) {
    let fx = 0, fz = 0;
    if (keys.has('w') || keys.has('arrowup')) fz += 1;
    if (keys.has('s') || keys.has('arrowdown')) fz -= 1;
    if (keys.has('a') || keys.has('arrowleft')) fx -= 1;
    if (keys.has('d') || keys.has('arrowright')) fx += 1;
    fx += stick.x; fz -= stick.y;
    const m = Math.hypot(fx, fz);
    if (m > 0.15) {
      if (walk) { walk = null; }
      closeSheetsSoft();
      const yaw = village.follow.yaw, sp = 4.6 * Math.min(1, m) * dt;
      // forward = away from the camera
      const ffx = -Math.sin(yaw), ffz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
      mv.set(ffx * fz + rx * fx, 0, ffz * fz + rz * fx).normalize();
      const nx = me.position.x + mv.x * sp, nz = me.position.z + mv.z * sp;
      const nav = village.nav;
      if (nav.free(nx, nz)) { me.position.x = nx; me.position.z = nz; }
      else if (nav.free(nx, me.position.z)) me.position.x = nx;
      else if (nav.free(me.position.x, nz)) me.position.z = nz;
      const want = Math.atan2(mv.x, mv.z); let diff = want - me.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      me.rotation.y += diff * Math.min(1, dt * 12);
      moving = true; walkT += dt * 1.3;
    }
  }
  if (walk) {
    const p = walk.path[walk.i];
    const dx = p.x - me.position.x, dz = p.z - me.position.z, d = Math.hypot(dx, dz), step = walk.speed * dt;
    if (d <= step) { me.position.x = p.x; me.position.z = p.z; walk.i++; if (walk.i >= walk.path.length) { const done = walk.done; walk = null; done && done(); } }
    else { me.position.x += dx / d * step; me.position.z += dz / d * step; }
    if (d > 0.01) {
      const want = Math.atan2(dx, dz); let diff = want - me.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      me.rotation.y += diff * Math.min(1, dt * 14);
    }
    moving = true; walkT += dt * Math.min(1.6, walk ? walk.speed / 4 : 1);
    // the camera no longer swings around by itself while walking (it made some visitors dizzy);
    // it only turns when the visitor drags, or gently when a shop opens
  }
  if (marker && marker.visible) { marker.userData.t += dt; marker.material.opacity = Math.max(0, 1 - marker.userData.t / 1.2); marker.scale.setScalar(1 + marker.userData.t * 0.5); if (marker.userData.t > 1.2) marker.visible = false; }
  const gy = onDock(me.position) ? 0.05 : village.heightAt ? village.heightAt(me.position.x, me.position.z) : 0;
  me.position.y += (gy - me.position.y) * Math.min(1, dt * 14);
  if (Math.abs(gy - me.position.y) > 1.2) me.position.y = gy;
  animateChibi(me, walkT + performance.now() / 4000, moving ? 1 : 0);
  if (moving) setPlayer({ x: me.position.x, z: me.position.z, ry: me.rotation.y, moving });
}
const onDock = (p) => p.z > 13.4 && !riding;

// ---------- shop panel ----------
let panelShop = null;
function openShop(id) {
  const s = CITY.shops.find((x) => x.id === id); if (!s) return;
  panelShop = s;
  $('spCat').textContent = s.cat; $('spTitle').textContent = s.name;
  const l = cityState && cityState.shops[id];
  $('spLive').hidden = !(l && l.status === 'live');
  if (l && l.status === 'live') {
    $('spLiveT').textContent = boardRows().find((r) => r.shop === id)?.time || 'On air';
    $('spWatch').hidden = !l.url; $('spNoLink').hidden = !!l.url; if (l.url) $('spWatch').href = l.url;
  }
  $('spPopup').hidden = !s.popup; tickPopup();
  const box = $('spItems'); box.textContent = '';
  s.items.forEach(([name, price, col]) => {
    const it = document.createElement('div'); it.className = 'item';
    const sw = document.createElement('div'); sw.className = 'sw'; sw.style.background = col + '33';
    const bottle = document.createElement('span'); bottle.style.background = col; sw.append(bottle);
    const b = document.createElement('b'); b.textContent = name;
    const sm = document.createElement('small'); sm.textContent = price + ' \u00b7 Sample';
    const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = 'Add to bag';
    bt.addEventListener('click', () => { cart.push([s.name, name, price]); updateCartCount(); bt.textContent = 'Added'; bt.classList.add('added'); });
    it.append(sw, b, sm, bt); box.append(it);
  });
  openSheet('shopPanel');
  members.shopOpened(id, !!(l && l.status === 'live'));
  const vb = $('spVote'); vb.hidden = !store.get('kc.token'); vb.classList.toggle('on', members.votedFor() === id); vb.textContent = members.votedFor() === id ? '♥ My best shop' : '♡ Vote best shop';
  if (walking()) { village.follow.yawGoal = me.rotation.y + Math.PI; lastLook = -1e9; }
  else village.focusOn(village.shops.get(id).door);
}
function tickPopup() {
  if (!panelShop || !panelShop.popup || !cityState) return;
  const end = Date.parse(cityState.popupEndsAt || ''); if (!end) { $('spPopupT').textContent = 'soon'; return; }
  const t = untilText(end - (Date.now() + clockOffset));
  $('spPopupT').textContent = t.board;
}

// ---------- ferry ----------
let riding = false;
function openFerry() {
  const ul = $('villageList'); ul.textContent = '';
  for (const v of CITY.villages) {
    const li = document.createElement('li'), b = document.createElement('button'), a = document.createElement('span'), sm = document.createElement('small'), r = document.createElement('span');
    const here = v.id === villageId, open = !!(v.open && VILLAGES[v.id]);
    b.type = 'button'; a.textContent = v.name; sm.textContent = v.note; a.append(sm); r.textContent = here ? 'You are here' : open ? 'Open \u00b7 Sail' : 'Coming soon'; r.className = open && !here ? 'cat open' : 'cat';
    if (here) b.disabled = true;
    b.append(a, r); b.addEventListener('click', () => sailTo(v)); li.append(b); ul.append(li);
  }
  openSheet('ferrySheet');
}
function sailTo(v) {
  closeSheets();
  riding = true;
  village.staff.forEach((c) => (c.userData.waving = true));
  // step aboard
  village.boat.add(me); me.position.set(0.3, 0.38, -1.8); me.rotation.y = 0;
  const target = v.open && VILLAGES[v.id];
  const ready = target ? target.load() : null;
  village.sail(() => {
    $('fade').classList.add('on');
    if (ready) {
      ready.then((create) => setTimeout(() => {
        villageId = v.id; CITY = target.city;
        enterVillage(create, true);
        me.position.copy(village.arrival); me.rotation.y = Math.PI;
        setTimeout(() => $('fade').classList.remove('on'), 150);
      }, 500));
      return;
    }
    setTimeout(() => {
      $('snName').textContent = v.name.charAt(0) + v.name.slice(1).toLowerCase();
      $('snNote').textContent = v.note + '.';
      openSheet('soonSheet');
    }, 600);
  });
}
$('snBack').addEventListener('click', () => {
  closeSheets();
  village.resetBoat();
  village.scene.add(me); me.position.copy(village.dockPoint); me.rotation.y = Math.PI;
  riding = false;
  village.staff.forEach((c) => (c.userData.waving = false));
  setTimeout(() => $('fade').classList.remove('on'), 200);
});

// ---------- clocks ----------
function tickClocks() {
  const parts = {}; for (const p of laParts.formatToParts(new Date(Date.now() + clockOffset))) parts[p.type] = p.value;
  village.clocks.forEach((c) => c.set(+parts.hour, +parts.minute));
}

// ---------- loop ----------
const clock = new THREE.Clock();
let countT = 0, secT = 0, boardT = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  countT += dt; if (countT > 0.25) { countT = 0; if (active === gate) tickCountdown(); }
  if (active === gate) active.update(dt);
  else {
    updateWalk(dt);
    me.getWorldPosition(village.follow.at);
    village.update(dt, t);
    secT += dt; if (secT > 1) { secT = 0; tickClocks(); tickPopup(); }
    boardT += dt; if (boardT > 30) { boardT = 0; refreshBoard(); }
    renderer.toneMappingExposure = village.scene.userData.exposure || 0.92;
    placeLabels();
  }
  renderer.render(active.scene, camera);
}
renderer.setAnimationLoop(frame);
document.addEventListener('visibilitychange', () => renderer.setAnimationLoop(document.hidden ? null : frame));

loadStatus().then(() => { tickCountdown(); $('loading').classList.add('off'); });

// Small hooks for automated screenshots and tests.
function closeSheetsSoft() { const open = document.querySelector('.sheet:not([hidden]),.panel:not([hidden])'); if (open) closeSheets(); }
$('mapBtn').addEventListener('click', () => setWalkMode(!walking()));
$('spWatch').addEventListener('click', () => panelShop && members.earn('live', panelShop.id));
$('spVote').addEventListener('click', async () => { if (!panelShop) return; const id = panelShop.id; await members.vote(id); if (panelShop && panelShop.id === id) { $('spVote').classList.add('on'); $('spVote').textContent = '♥ My best shop'; } });
// jump to any open village from anywhere (the ferry still works too)
$('villagesBtn').addEventListener('click', () => { if (!riding) openFerry(); });
window.__kc = {
  setWalk: (on) => setWalkMode(on), follow: () => village && village.follow, me: () => me,
  gate: () => gate, village: () => village, player, status: () => status, tapGate: onGateTap,
  goToShop: (id) => goToShop(id), openShop: (id) => openShop(id), goToDock: () => goToDock(), sailTo: (i) => sailTo(CITY.villages[i || 0]),
  setSky: (m, instant) => village && village.setSky(m, instant), openBoard: () => openBoard(), openList: () => openList(), walking: () => !!walk,
  enterNow: async () => { enterVillage(await VILLAGES[villageId].load()); },
};

// ---------- full screen + zoom buttons ----------
(function screenControls() {
  const root = document.documentElement;
  const canFs = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const btn = $('fsBtn');
  // already opened from the home screen, or no way to go full screen and not an iPhone: no button
  const framed = window.top !== window.self; // shown inside the hidden kollab-la.com page
  if (standalone || (!canFs && (!isIOS || framed))) btn.hidden = true;
  const inFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  btn.addEventListener('click', () => {
    if (!canFs) { openSheet('a2hsSheet'); return; } // iPhone Safari can't hide its bars from a page
    if (inFs()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' })?.catch?.(() => {});
  });
  const zoomStep = (k) => zoomBy(k, walking() ? null : { clientX: innerWidth / 2, clientY: innerHeight / 2 });
  $('zoomIn').addEventListener('click', () => zoomStep(0.75));
  $('zoomOut').addEventListener('click', () => zoomStep(1 / 0.75));
})();
