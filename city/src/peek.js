// A glimpse of a village that is not open yet: a short film, its name and its label (worker/villages.js).
// Films and pictures: public/soon/<id>.mp4, <id>.webp (first frame) and <id>-s.webp (small, for the list).
// They are filmed from the real 3D villages by tools/soon/film.mjs; film again after a village changes.
const FOCUS = { hongdae: '30%', euljiro: '33%', cheongdam: '42%', jeju: '62%' }; // the part of the film an upright phone shows
export function setupPeek({ $, onToggle }) {
  const box = $('peek'), film = $('pkFilm'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  let list = [], at = 0, back = null;
  // iPhones only stream a film from a server that sends it in pieces, which the city's host does not do. So the page
  // downloads the whole film (1.5 to 2.7 MB) and plays its own copy; the first picture shows until then.
  const films = new Map();
  const load = (id) => {
    if (!films.has(id)) films.set(id, fetch(`/soon/${id}.mp4`).then((r) => { if (!r.ok) throw new Error('film ' + r.status); return r.blob(); }).then((b) => URL.createObjectURL(b)).catch(() => { films.delete(id); return null; }));
    return films.get(id);
  };
  function show(i) {
    at = (i + list.length) % list.length;
    const v = list[at];
    film.pause(); film.poster = `/soon/${v.id}.webp`; film.removeAttribute('src'); film.load(); film.style.objectPosition = `${FOCUS[v.id] || '50%'} 50%`;
    // phones in low-power mode refuse to play: the first picture stays
    if (!calm.matches) load(v.id).then((url) => { if (url && !box.hidden && list[at] === v) { film.src = url; film.play().catch(() => {}); } });
    $('pkLabel').textContent = v.label; $('pkName').textContent = v.title; $('pkKo').textContent = v.ko; $('pkNote').textContent = v.note;
    $('pkNext').textContent = `Next: ${list[(at + 1) % list.length].title}`; $('pkNext').hidden = list.length < 2;
    $('pkDots').replaceChildren(...list.map((_, k) => { const d = document.createElement('i'); d.className = k === at ? 'on' : ''; return d; }));
    box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
  }
  function close() {
    if (box.hidden) return;
    box.hidden = true; film.pause(); film.removeAttribute('src'); film.load();
    onToggle(false); back?.focus?.(); back = null;
  }
  $('pkNext').addEventListener('click', () => show(at + 1));
  $('pkBack').addEventListener('click', close); $('pkX').addEventListener('click', close);
  addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') show(at + 1); else if (e.key === 'ArrowLeft') show(at - 1);
  });
  let x0 = null; // swipe on a phone
  box.addEventListener('pointerdown', (e) => { x0 = e.target.closest('button') ? null : e.clientX; });
  box.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) show(at + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  return {
    open(villages, id, here) { list = villages; $('pkBack').textContent = `Back to ${here}`; back = document.activeElement; box.hidden = false; onToggle(true); show(Math.max(0, list.findIndex((v) => v.id === id))); $('pkBack').focus({ preventScroll: true }); },
    close, isOpen: () => !box.hidden,
  };
}
