// The little "Enter COSRX? Yes / No" card. It opens by itself when the visitor stands in front of a door
// (or on the check-in spot), goes away when they walk on, and after "No" stays quiet until they have left that door.
//   spots() -> [{ key, x, z, r, title: [plain, italic], sub, live, yes(), near() }]
const AWAY = 1.3; // metres past the edge of a spot before it may ask again

export function setupAsk({ $, spots, blocked }) {
  const box = $('askBox');
  let open = null, quiet = null, wait = null; // quiet = key that was answered and is still close by
  const hide = () => { if (!open) return; open = null; box.hidden = true; clearTimeout(wait); };
  const show = (s) => {
    open = s; $('akT').textContent = s.title[0] + ' '; $('akI').textContent = s.title[1];
    $('akSub').textContent = s.sub || ''; $('akSub').hidden = !s.sub; $('akLive').hidden = !s.live; box.hidden = false;
    clearTimeout(wait); wait = setTimeout(() => open === s && s.near?.(), 350); // load the shop while they decide
  };
  const answer = (yes) => { if (!open) return; const s = open; quiet = s.key; hide(); if (yes) s.yes(); };
  $('akYes').addEventListener('click', () => answer(true));
  $('akNo').addEventListener('click', () => answer(false));
  addEventListener('keydown', (e) => {
    if (!open || e.repeat || e.target.closest?.('input,textarea,select,button,a')) return;
    if (e.key === 'Enter') { e.preventDefault(); answer(true); } else if (e.key === 'Escape') answer(false);
  });
  return {
    // every frame, with the visitor's place
    update(x, z) {
      if (blocked()) { hide(); return; }
      let best = null, bd = Infinity, stillNear = false;
      for (const s of spots()) {
        const d = Math.hypot(s.x - x, s.z - z);
        if (s.key === quiet && d < s.r + AWAY) stillNear = true;
        if (d < s.r && d / s.r < bd) { bd = d / s.r; best = s; }
      }
      if (!stillNear) quiet = null;
      if (best && best.key === quiet) best = null;
      if (!best) hide(); else if (!open || open.key !== best.key) show(best);
    },
    ask(key) { if (quiet === key) quiet = null; }, // they chose this door on purpose: ask again
    settle(key) { quiet = key; hide(); },
    open: () => open && open.key, answer,
  };
}
