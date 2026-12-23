// Trial pop-up entry: "I have a code" or "A friend sent me a ticket". The server decides; this is only the screen.
export function setupPass({ $, store, openSheet }) {
  const params = new URLSearchParams(location.search), clean = (v) => (v || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
  const linked = clean(params.get('ticket'));
  if (linked) store.set('kc.pass', linked);
  let kind = clean(store.get('kc.pass')).startsWith('KT-') ? 'ticket' : 'code', next = null, from = '';
  const TEXT = { code: { ph: 'KOLLAB code', go: 'Enter with code' }, ticket: { ph: 'KT-XXXXXX', go: 'Use my ticket' } };
  const inp = $('psCode'), msg = $('psMsg'), go = $('psGo'), again = $('psAgain');

  function paint() {
    document.querySelectorAll('#psTabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.kind === kind));
    inp.placeholder = TEXT[kind].ph; inp.setAttribute('aria-label', TEXT[kind].ph); go.textContent = TEXT[kind].go;
  }
  document.querySelectorAll('#psTabs button').forEach((b) => b.addEventListener('click', () => {
    kind = b.dataset.kind; sold(false); msg.textContent = ''; again.hidden = true;
    if (inp.value && clean(inp.value).startsWith('KT-') !== (kind === 'ticket')) inp.value = '';
    paint(); inp.focus();
  }));
  // Everybody's seats are gone: the waitlist becomes the main button.
  function sold(on) { $('psWait').classList.toggle('big', on); go.hidden = on; again.textContent = on ? 'I was here before, continue' : 'That was me, continue'; }
  function done() { const f = next; next = null; $('enFrom').hidden = !from; $('enFrom').textContent = from ? `Ticket from ${from}` : ''; if (f) f(); }
  inp.addEventListener('input', () => sold(false));
  $('passForm').addEventListener('submit', async (e) => {
    e.preventDefault(); if (go.hidden) return; msg.textContent = ''; again.hidden = true;
    let code = clean(inp.value); if (kind === 'ticket' && code && !code.startsWith('KT-')) code = 'KT-' + code;
    if (!code) { msg.textContent = kind === 'ticket' ? 'Enter the ticket your friend sent you.' : 'Enter your code.'; return; }
    go.disabled = true;
    try {
      const r = await fetch('/api/pass', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) });
      const out = await r.json();
      if (!out.ok) { msg.textContent = out.text || 'Please try again.'; return; }
      store.set('kc.pass', code); from = out.from || '';
      // Taken, but maybe by this same person on another device: check-in will tell.
      if (out.taken) { msg.textContent = out.text; again.hidden = false; sold(!!out.sold); return; }
      done();
    } catch { msg.textContent = 'Check your connection and try again.'; } finally { go.disabled = false; }
  });
  again.addEventListener('click', done);

  function open(then, error, full) { next = then; sold(!!full); inp.value = clean(store.get('kc.pass')); msg.textContent = error || ''; again.hidden = true; paint(); openSheet('passSheet'); }
  return { open, code: () => clean(store.get('kc.pass')), linked: () => linked };
}
