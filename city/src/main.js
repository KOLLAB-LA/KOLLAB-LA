import * as THREE from 'three';
import { createGate } from './gate.js';
import { chibi, animateChibi, addNameTag, applyEnvironment } from './common.js';
import { player, setPlayer } from './state.js';
import { gateStatus } from '../worker/gate.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const isTouch = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));

const gate = createGate();
applyEnvironment(renderer, gate.scene, 0.4);
let active = gate; // the scene object being shown
let village = null, me = null;
const camera = gate.camera;

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  gate.resize(w, h);
}
addEventListener('resize', resize); resize();

// ---------- sheets ----------
function openSheet(id) { document.querySelectorAll('.sheet').forEach((s) => (s.hidden = s.id !== id)); }
function closeSheets() { document.querySelectorAll('.sheet').forEach((s) => (s.hidden = true)); }
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeSheets));
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheets(); });

// ---------- gate status from the server ----------
let status = null, clockOffset = 0;
const params = new URLSearchParams(location.search);
async function loadStatus() {
  const q = new URLSearchParams();
  if (params.get('preview')) q.set('preview', params.get('preview'));
  if (params.get('key')) q.set('key', params.get('key'));
  try {
    const r = await fetch('/api/gate' + (q.toString() ? '?' + q : ''), { cache: 'no-store' });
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
  $('gsText').textContent = `Opens Saturday ${hourLabel(status.openHour)} PT.`;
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
  if (status.open) { board = 'OPEN NOW'; sub = `SATURDAY ${hourLabel(status.openHour ?? 13)}–${hourLabel(status.closeHour ?? 17)} PT`; }
  else { const t = untilText(Date.parse(status.opensAt) - now); board = t.board; sub = `OPENS SATURDAY ${hourLabel(status.openHour ?? 13)} PT`; $('gsCount').textContent = t.long; }
  if (board !== lastBoard) { gate.setCountdown(board, sub); lastBoard = board; }
}

// ---------- tapping ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  down = null;
  if (moved > 8) return;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(active.pickables, false)[0];
  if (!hit) return;
  if (active === gate) onGateTap();
  else if (hit.object.userData.shop) openShop(hit.object.userData.shop);
  else if (hit.object.userData.sign) openSheet('signSheet');
});

function onGateTap() {
  if (!status || gate.isBusy()) return;
  if (!status.open) { openSheet('gateSheet'); return; }
  if (!player.name) { openEntry(); return; }
  startOpening();
}

// ---------- check-in form ----------
const form = $('entryForm');
function openEntry() {
  try {
    const saved = JSON.parse(localStorage.getItem('kc.profile') || 'null');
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
    localStorage.setItem('kc.profile', JSON.stringify({ name: out.name, email: body.email, city: out.city }));
    setPlayer({ name: out.name, city: out.city });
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
  const villageReady = import('./village.js'); // start loading while the doors open
  gate.open(async () => {
    $('fade').classList.add('on');
    const mod = await villageReady;
    await new Promise((r) => setTimeout(r, 600));
    enterVillage(mod);
    $('fade').classList.remove('on');
  });
}

// ---------- village ----------
let SHOPS = [];
function enterVillage(mod) {
  SHOPS = mod.SHOPS;
  village = mod.createVillage();
  applyEnvironment(renderer, village.scene, 0.45);
  village.PLAZA_R = mod.PLAZA_R;
  me = chibi({ seed: 7, shirt: 0xDC1F26, pants: 0x0A0A0A, cap: 0x0A0A0A, hair: 0x2a1d16 });
  me.scale.setScalar(1.05);
  if (player.name) addNameTag(me, player.name);
  me.position.copy(village.spawn);
  me.rotation.y = Math.PI;
  village.scene.add(me);
  active = village;
  camYaw = 0; // look north, towards the fountain
  setPlayer({ scene: 'village', x: me.position.x, z: me.position.z, ry: me.rotation.y });
  $('where').textContent = 'Vendor Market Square';
  $('stick').hidden = !isTouch;
  $('keys').hidden = isTouch;
  setTimeout(() => ($('keys').hidden = true), 7000);
  camera.fov = 55; camera.updateProjectionMatrix();
  snapCam = true;
  // free the gate scene's GPU memory
  gate.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
}

function openShop(id) {
  const s = SHOPS.find((x) => x.id === id);
  if (!s) return;
  $('shCat').textContent = s.cat;
  $('shTitle').textContent = s.name;
  const box = $('shItems'); box.textContent = '';
  s.items.forEach(([name, price, col]) => {
    const it = document.createElement('div'); it.className = 'item';
    const sw = document.createElement('div'); sw.className = 'sw'; sw.style.background = col + '33';
    const bottle = document.createElement('span'); bottle.style.background = col; sw.append(bottle);
    const b = document.createElement('b'); b.textContent = name;
    const sm = document.createElement('small'); sm.textContent = price + ' · Sample';
    const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = 'Coming soon'; bt.disabled = true;
    it.append(sw, b, sm, bt); box.append(it);
  });
  openSheet('shopSheet');
}
let nearShop = null;
$('enterBtn').addEventListener('click', () => nearShop && openShop(nearShop));

// ---------- movement ----------
const keys = new Set();
addEventListener('keydown', (e) => { if (/^(Arrow|Key[WASD])/.test(e.code)) { keys.add(e.code); e.preventDefault(); } });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

const stick = { x: 0, y: 0, id: null };
const stickEl = $('stick'), knob = $('knob');
stickEl.addEventListener('pointerdown', (e) => { stick.id = e.pointerId; stickEl.setPointerCapture(e.pointerId); moveStick(e); });
stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) moveStick(e); });
const endStick = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
stickEl.addEventListener('pointerup', endStick); stickEl.addEventListener('pointercancel', endStick);
function moveStick(e) {
  const r = stickEl.getBoundingClientRect(), R = r.width / 2;
  let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
  const l = Math.hypot(dx, dy); if (l > R * 0.6) { dx *= (R * 0.6) / l; dy *= (R * 0.6) / l; }
  stick.x = dx / (R * 0.6); stick.y = dy / (R * 0.6);
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
}

// drag on the view to turn the camera
let camYaw = Math.PI, camPitch = 0.42, drag = null;
canvas.addEventListener('pointerdown', (e) => { if (active !== gate) drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  camYaw -= (e.clientX - drag.x) * 0.006;
  camPitch = THREE.MathUtils.clamp(camPitch + (e.clientY - drag.y) * 0.003, 0.18, 0.85);
  drag.x = e.clientX; drag.y = e.clientY;
});
addEventListener('pointerup', (e) => { if (drag && e.pointerId === drag.id) drag = null; });

const camTarget = new THREE.Vector3(), camPos = new THREE.Vector3();
let walkT = 0, snapCam = false;
function updatePlayer(dt) {
  let ix = 0, iz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
  ix += stick.x; iz += stick.y;
  const mag = Math.min(1, Math.hypot(ix, iz));
  const moving = mag > 0.08;
  if (moving) {
    // camera-relative: forward is away from the camera
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    let dx = rx * ix - fx * iz, dz = rz * ix - fz * iz;
    const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    const speed = 4.2 * mag;
    let nx = me.position.x + dx * speed * dt, nz = me.position.z + dz * speed * dt;
    // stay in the plaza and outside obstacles
    const rr = Math.hypot(nx, nz), lim = village.PLAZA_R;
    if (rr > lim) { nx *= lim / rr; nz *= lim / rr; }
    for (const c of village.colliders) {
      const ddx = nx - c.x, ddz = nz - c.z, d = Math.hypot(ddx, ddz), min = c.r + 0.35;
      if (d < min && d > 0.0001) { nx = c.x + (ddx / d) * min; nz = c.z + (ddz / d) * min; }
    }
    if (village.blocked(nx, nz)) {
      if (!village.blocked(nx, me.position.z)) nz = me.position.z;
      else if (!village.blocked(me.position.x, nz)) nx = me.position.x;
      else { nx = me.position.x; nz = me.position.z; }
    }
    me.position.x = nx; me.position.z = nz;
    me.position.y = village.groundY(nx, nz);
    const want = Math.atan2(dx, dz);
    let diff = want - me.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    me.rotation.y += diff * Math.min(1, dt * 12);
    walkT += dt;
  }
  animateChibi(me, walkT + performance.now() / 4000, moving ? mag : 0);
  if (moving || player.moving) setPlayer({ x: me.position.x, z: me.position.z, ry: me.rotation.y, moving });

  // camera follows from behind
  // camera follows from behind, pulled in so it never ends up inside a shop
  camTarget.set(me.position.x, 1.5 + me.position.y, me.position.z);
  let dist = 7.5;
  for (; dist > 2.5; dist -= 0.25) {
    const hx = camTarget.x + Math.sin(camYaw) * Math.cos(camPitch) * dist, hz = camTarget.z + Math.cos(camYaw) * Math.cos(camPitch) * dist;
    if (Math.hypot(hx, hz) < village.PLAZA_R + 0.8) break;
  }
  camPos.set(camTarget.x + Math.sin(camYaw) * Math.cos(camPitch) * dist, camTarget.y + Math.sin(camPitch) * dist, camTarget.z + Math.cos(camYaw) * Math.cos(camPitch) * dist);
  if (snapCam) { camera.position.copy(camPos); snapCam = false; } else camera.position.lerp(camPos, Math.min(1, dt * 8));
  camera.lookAt(camTarget);

  // nearest shop door
  let best = null, bd = 3.2;
  for (const s of village.shopSpots) { const d = Math.hypot(s.x - me.position.x, s.z - me.position.z); if (d < bd) { bd = d; best = s.id; } }
  if (best !== nearShop) {
    nearShop = best;
    $('enterBtn').hidden = !best;
    if (best) $('enterBtn').textContent = 'Enter ' + SHOPS.find((x) => x.id === best).name;
  }
}

// ---------- loop ----------
const clock = new THREE.Clock();
let countT = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  countT += dt; if (countT > 0.25) { countT = 0; if (active === gate) tickCountdown(); }
  active.update(dt);
  if (active !== gate && me) updatePlayer(dt);
  renderer.render(active.scene, camera);
}
renderer.setAnimationLoop(frame);
document.addEventListener('visibilitychange', () => renderer.setAnimationLoop(document.hidden ? null : frame));

loadStatus().then(() => { tickCountdown(); $('loading').classList.add('off'); });

// Small hooks for automated screenshots and tests.
window.__kc = { gate: () => gate, player, status: () => status, tapGate: onGateTap, openShop };
