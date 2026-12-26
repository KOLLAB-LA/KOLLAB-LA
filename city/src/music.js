// Background music in the villages. One song per village, played quietly on a loop with a soft join.
// Songs and their credit lines are listed in TRACKS; the files live in public/music.
// To change a song: replace the file, then update its line here and in public/credits.html.
export const TRACKS = {
  seongsu: { src: '/music/jeju.mp3', title: 'Island Breeze', credit: 'Made for KOLLAB with AI' }, // same song as Jeju (Chloe's pick, Dec 26 2026)
  hongdae: { src: '/music/hongdae.mp3', title: 'Sunny Busking', credit: 'Made for KOLLAB with AI' },
  euljiro: { src: '/music/euljiro.mp3', title: 'Warm Evening Lights', credit: 'Made for KOLLAB with AI' },
  cheongdam: { src: '/music/cheongdam.mp3', title: 'Soft Petals', credit: 'Made for KOLLAB with AI' },
  jeju: { src: '/music/jeju.mp3', title: 'Island Breeze', credit: 'Made for KOLLAB with AI' },
};
const LEVEL = 0.45;      // in the street
const LEVEL_SHOP = 0.22; // inside a brand shop
const JOIN = 2.5;        // seconds of overlap where the loop starts again

export function setupMusic({ $, store, audioCtx, tracks = TRACKS }) {
  const btn = $('musicBtn'), card = $('nowPlaying');
  let on = store.get('kc.music') !== '0'; // the visitor's own choice, remembered
  let village = null, inShop = false, held = false;
  let song = null; // the song that is playing: { id, gain, sources }
  const bad = new Set(); // songs that did not load: not asked for again in this visit
  let want = 0;    // goes up with every change, so a slow download can't start an old song
  let cardT = null;

  const track = () => tracks[village];
  const playing = () => on && !held && !!track() && !bad.has(village);
  const level = () => (inShop ? LEVEL_SHOP : LEVEL);
  const ramp = (g, to, secs) => {
    const t = audioCtx().currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + secs);
  };

  function stop(secs) {
    want++;
    if (!song) return;
    const s = song; song = null;
    ramp(s.gain.gain, 0, secs);
    setTimeout(() => { s.over = true; s.sources.forEach((n) => { n.onended = null; n.stop(); }); s.gain.disconnect(); }, secs * 1000 + 100);
  }
  // Plays the song once from `at` and queues the next round before this one is over.
  function round(s, buffer, at) {
    const ctx = audioCtx(), join = Math.min(JOIN, buffer.duration / 4), end = at + buffer.duration;
    const n = ctx.createBufferSource(), g = ctx.createGain();
    n.buffer = buffer; n.connect(g).connect(s.gain);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + join);
    g.gain.setValueAtTime(1, end - join); g.gain.linearRampToValueAtTime(0, end);
    n.start(at); s.sources.add(n);
    n.onended = () => { s.sources.delete(n); g.disconnect(); if (!s.over) s.next = round(s, buffer, s.next); };
    return end - join;
  }
  async function start() {
    const ctx = audioCtx(), id = village, mine = ++want;
    if (!ctx) return; // no tap yet: sync() runs again on the next one
    try {
      const r = await fetch(track().src);
      if (!r.ok) throw new Error('music ' + r.status);
      const buffer = await ctx.decodeAudioData(await r.arrayBuffer());
      if (mine !== want) return;
      const s = song = { id, gain: ctx.createGain(), sources: new Set(), over: false };
      s.gain.gain.value = 0; s.gain.connect(ctx.destination);
      s.next = round(s, buffer, round(s, buffer, ctx.currentTime + 0.05));
      ramp(s.gain.gain, level(), 2);
      showCard();
    } catch (e) { bad.add(id); console.warn('Music did not load', e); if (mine === want) sync(); }
  }
  let loading = null; // village whose song is on its way
  function sync() {
    btn.hidden = !track() || bad.has(village);
    btn.setAttribute('aria-pressed', String(playing()));
    btn.title = playing() ? 'Music on' : 'Music off';
    if (!playing()) { loading = null; stop(0.6); return; }
    if (song && song.id === village) { ramp(song.gain.gain, level(), 0.8); return; }
    if (loading === village || !audioCtx()) return;
    stop(1.2);
    const id = loading = village;
    start().finally(() => { if (loading === id) loading = null; });
  }
  function showCard() {
    const t = track(); if (!t) return;
    card.querySelector('b').textContent = t.title; card.querySelector('small').textContent = t.credit;
    card.hidden = false; clearTimeout(cardT); cardT = setTimeout(() => (card.hidden = true), 5000);
  }

  btn.addEventListener('click', () => {
    if (playing()) { on = false; card.hidden = true; } else { on = true; held = false; if (song) showCard(); }
    store.set('kc.music', on ? '1' : '0');
    sync();
  });
  // no music from a tab nobody is looking at
  document.addEventListener('visibilitychange', () => { const ctx = audioCtx(); if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  addEventListener('pointerup', () => { if (village && !song) sync(); }); // browsers allow sound only after a tap
  return {
    village(id) { village = id; inShop = false; held = false; sync(); },
    shop(yes) { inShop = yes; if (!yes) held = false; sync(); },
    hold() { held = true; card.hidden = true; sync(); }, // a live show is opening: be quiet until they move on or press the button
    state: () => ({ on, held, village, inShop, song: song && song.id, rounds: song ? song.sources.size : 0, level: song ? song.gain.gain.value : 0 }),
  };
}
