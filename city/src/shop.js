import { inAppBrowser } from './inapp.js';
// Shopping without leaving the city: product cards -> quick view -> bag -> Shopify checkout in a small window on top.
// Products, prices and stock come live from the KOLLAB Shopify store through the Worker (worker/shop.js).
// All text from the store is set with textContent, never as HTML.
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const inApp = inAppBrowser();
const usd = (n) => '$' + Number(n).toFixed(2);
const photo = (url, alt, eager) => { const i = el('img'); i.src = url; i.alt = alt || ''; i.decoding = 'async'; if (!eager) i.loading = 'lazy'; i.draggable = false; return i; };

export function setupShop({ $, store, openSheet, closeSheets, members }) {
  // ---------- bag (kept on this device) ----------
  let bag = [];
  try { bag = JSON.parse(store.get('kc.bag') || '[]').filter((l) => l && l.id && l.qty > 0); } catch { bag = []; }
  const count = () => bag.reduce((n, l) => n + l.qty, 0);
  function save() { store.set('kc.bag', JSON.stringify(bag)); $('cartCount').hidden = !bag.length; $('cartCount').textContent = String(count()); }
  function add(p, v, qty) {
    const line = bag.find((l) => l.id === v.id);
    if (line) line.qty = Math.min(20, line.qty + qty);
    else bag.push({ id: v.id, handle: p.handle, brand: p.brand, name: p.name, option: v.title, price: v.price, image: v.image || p.image, qty });
    save();
    $('cartBtn').classList.remove('bump'); void $('cartBtn').offsetWidth; $('cartBtn').classList.add('bump');
  }

  // ---------- shop shelf ----------
  let shown = 0, shop = null, listed = '';
  const box = $('spItems'), detail = $('spDetail'), list = $('spList');
  function showList() { detail.hidden = true; list.hidden = false; $('shopPanel').scrollTop = 0; }
  // Everything one shop shows: what the KOLLAB store sells now, plus "coming soon" cards for products it does not sell yet.
  async function itemsOf(s) {
    let d = null;
    try { const r = await fetch('/api/shop?id=' + encodeURIComponent(s.id)); d = r.ok ? await r.json() : null; } catch { d = null; }
    const real = d && !d.sample ? d.items : [];
    for (const c of s.soon || []) { const p = real.find((x) => x.handle.includes(c.handle.replace('soon-', ''))); if (p) { p.short = c.short; if (c.keepPhoto) p.image = c.image; } } // the short name fits the price card
    const soon = (s.soon || []).filter((c) => !real.some((p) => p.handle.includes(c.handle.replace('soon-', ''))));
    return { answered: !!d, items: [...real, ...soon] };
  }
  async function open(s) {
    const mine = ++shown; shop = s; showList();
    $('spTag').hidden = true; $('spNote').textContent = ''; box.className = 'items real'; box.textContent = '';
    for (let i = 0; i < 6; i++) box.append(el('div', 'item ghosted'));
    const d = await itemsOf(s);
    if (mine !== shown) return;
    box.textContent = ''; listed = s.id;
    if (d.items.length) { d.items.forEach((p) => box.append(cardFor(p))); return; }
    if (!d.answered) $('spNote').textContent = s.items.length ? 'The store is not answering right now. These are sample items.' : 'The store is not answering right now. Please try again in a moment.';
    if (s.items.length) sampleItems(s);
  }
  // Shops without real products yet: marked samples that can't be bought.
  function sampleItems(s) {
    $('spTag').hidden = false; box.className = 'items';
    if (!$('spNote').textContent) $('spNote').textContent = 'Sample items. Real products are coming to this shop.';
    s.items.forEach(([name, price, col]) => {
      const it = el('div', 'item'), sw = el('div', 'sw'), bottle = el('span'); sw.style.background = col + '33'; bottle.style.background = col; sw.append(bottle);
      it.append(sw, el('b', null, name), el('small', null, price + ' \u00b7 Sample')); box.append(it);
    });
  }
  function price(p, cls = 'price') {
    const w = el('span', cls); w.append(el('b', null, (p.from ? 'From ' : '') + usd(p.price))); if (p.was && !p.from) w.append(el('s', null, usd(p.was))); return w;
  }
  function cardFor(p) {
    const b = el('button', 'item pcard'); b.type = 'button';
    const im = el('span', 'pic'); im.append(photo(p.image, '')); b.append(im);
    if (p.brand) b.append(el('small', 'brand', p.brand));
    b.append(el('span', 'nm', p.name), price(p)); if (p.soon) b.append(el('small', 'soon', 'Coming soon'));
    b.addEventListener('click', () => openProduct(p));
    return b;
  }

  // ---------- quick view ----------
  async function openProduct(card) {
    const mine = ++shown;
    list.hidden = true; detail.hidden = false; detail.textContent = ''; $('shopPanel').scrollTop = 0;
    const back = el('button', 'back', '\u2039 ' + (shop ? shop.name : 'Back')); back.type = 'button'; back.addEventListener('click', () => { shown++; if (listed !== shop.id || box.querySelector('.ghosted')) open(shop); else showList(); });
    const pics = el('div', 'pics'), dots = el('div', 'pdots'), top = el('div', 'qtop');
    pics.append(photo(card.image, card.name, true));
    const info = el('div', 'qinfo');
    if (card.brand) info.append(el('small', 'brand', card.brand));
    info.append(el('h3', null, card.name));
    const pr = el('div', 'qprice'); pr.append(price(card)); info.append(pr);
    top.append(pics, info); detail.append(back, top);
    if (card.soon) { info.append(el('p', 'sum', 'Coming soon to KOLLAB. You will be able to add it to your bag right here.')); return; }
    let p = null;
    try { const r = await fetch('/api/product?handle=' + encodeURIComponent(card.handle)); p = r.ok ? await r.json() : null; } catch { p = null; }
    if (mine !== shown) return;
    if (!p) { info.append(el('p', 'small', 'Could not load this product. Please try again.')); return; }

    if (p.images.length > 1) {
      pics.textContent = ''; p.images.forEach((im, i) => { pics.append(photo(im.url, im.alt || p.name, i === 0)); dots.append(el('i', i ? '' : 'on')); });
      const wrap = el('div', 'picwrap'); pics.replaceWith(wrap); wrap.append(pics, dots);
      const go = (d) => pics.scrollBy({ left: d * pics.clientWidth, behavior: 'smooth' });
      [['\u2039', -1, 'Previous photo'], ['\u203a', 1, 'Next photo']].forEach(([t, d, l]) => { const a = el('button', 'arr ' + (d < 0 ? 'l' : 'r'), t); a.type = 'button'; a.setAttribute('aria-label', l); a.addEventListener('click', () => go(d)); wrap.append(a); });
      pics.addEventListener('scroll', () => { const n = Math.round(pics.scrollLeft / pics.clientWidth); [...dots.children].forEach((x, i) => x.classList.toggle('on', i === n)); }, { passive: true });
    }
    if (p.summary) info.append(el('p', 'sum', p.summary));
    if (p.points.length) { const ul = el('ul', 'points'); p.points.forEach((t) => ul.append(el('li', null, t))); info.append(ul); }

    let v = p.variants.find((x) => x.ok) || p.variants[0], qty = 1;
    const paint = () => { pr.textContent = ''; pr.append(price({ price: v.price, was: v.was })); };
    if (p.variants.length > 1) {
      const opts = el('div', 'opts'); opts.append(el('small', null, p.option.toLowerCase() === 'title' ? 'Option' : p.option));
      const row = el('div', 'chips');
      p.variants.forEach((x) => {
        const c = el('button', x === v ? 'on' : '', x.title); c.type = 'button'; c.disabled = !x.ok; if (!x.ok) c.title = 'Sold out';
        c.addEventListener('click', () => { v = x; [...row.children].forEach((k) => k.classList.toggle('on', k === c)); paint(); }); row.append(c);
      });
      opts.append(row); info.append(opts);
    }
    paint();
    const buy = el('div', 'buyrow'), q = qtyBox(() => qty, (n) => { qty = n; }), addBtn = el('button', 'go', v.ok ? 'Add to bag' : 'Sold out'); addBtn.type = 'button'; addBtn.disabled = !v.ok;
    const see = el('button', 'ghost', 'See bag'); see.type = 'button'; see.hidden = !bag.length; see.addEventListener('click', openBag);
    let t = 0;
    addBtn.addEventListener('click', () => { add(p, v, qty); see.hidden = false; addBtn.textContent = 'Added \u2713'; clearTimeout(t); t = setTimeout(() => (addBtn.textContent = 'Add to bag'), 1500); });
    buy.append(q, addBtn, see); info.append(buy);

    if (p.details.length || p.detailImages.length) {
      const more = el('details', 'more'); more.append(el('summary', null, 'All details'));
      let ul = null;
      p.details.forEach((b) => {
        if (b.k === 'li') { if (!ul) { ul = el('ul'); more.append(ul); } ul.append(el('li', null, b.t)); return; }
        ul = null; more.append(el(b.k === 'h' ? 'h4' : 'p', null, b.t));
      });
      p.detailImages.forEach((u) => { const i = photo(u, ''); i.addEventListener('error', () => i.remove()); more.append(i); });
      detail.append(more);
    }
  }
  function qtyBox(get, set, min = 1) {
    const w = el('div', 'qty'), n = el('b', null, String(get()));
    const step = (d) => { const x = Math.max(min, Math.min(20, get() + d)); set(x); n.textContent = String(x); };
    const a = el('button', null, '\u2212'), b = el('button', null, '+'); a.type = b.type = 'button'; a.setAttribute('aria-label', 'One less'); b.setAttribute('aria-label', 'One more');
    a.addEventListener('click', () => step(-1)); b.addEventListener('click', () => step(1));
    w.append(a, n, b); return w;
  }

  // ---------- bag + checkout ----------
  const goBtn = $('ctGo'), msg = $('ctMsg'), link = $('ctLink');
  let job = 0, wait = 0, url = '', kit = null;
  // The checkout address is made before the tap, because browsers only open a window right at the tap.
  async function checkoutElement() {
    if (kit) return kit;
    await import('@shopify/checkout-kit/shopify-checkout');
    kit = document.createElement('shopify-checkout'); kit.target = 'popup'; kit.telemetry = false; kit.logLevel = 'none';
    document.body.append(kit);
    kit.addEventListener('complete', (e) => { bag = []; save(); url = ''; kit.close(); thanks(e.detail?.checkout?.order); });
    kit.addEventListener('close', () => { if (!$('cartSheet').hidden) prepare(); });
    kit.addEventListener('error', () => { msg.textContent = 'The checkout window could not open here.'; link.href = url; link.hidden = !url; });
    return kit;
  }
  function prepare() {
    const mine = ++job; clearTimeout(wait); url = ''; link.hidden = true; goBtn.disabled = true;
    goBtn.hidden = !bag.length; if (!bag.length) return;
    goBtn.textContent = 'Getting checkout ready\u2026';
    wait = setTimeout(async () => {
      const tok = store.get('kc.token'); let c = null;
      try {
        const [r] = await Promise.all([
          fetch('/api/cart', { method: 'POST', headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: JSON.stringify({ lines: bag.map((l) => ({ id: l.id, qty: l.qty })) }) }),
          checkoutElement().catch(() => null),
        ]);
        c = await r.json();
      } catch { c = null; }
      if (mine !== job) return;
      if (!c || !c.checkoutUrl) { msg.textContent = (c && c.error) || 'Could not reach the store. Please try again.'; goBtn.textContent = 'Try again'; goBtn.disabled = false; return; }
      const real = new Map(c.lines.map((l) => [l.id, l.qty])), before = JSON.stringify(bag);
      bag = bag.map((l) => ({ ...l, qty: Math.min(l.qty, real.get(l.id) || 0) })).filter((l) => l.qty > 0);
      if (JSON.stringify(bag) !== before) { save(); paintBag(); msg.textContent = 'We changed your bag to what is left in stock.'; }
      $('ctSum').textContent = usd(c.subtotal);
      url = c.checkoutUrl; goBtn.textContent = 'Checkout'; goBtn.disabled = false;
    }, 350);
  }
  goBtn.addEventListener('click', () => {
    if (!url) { msg.textContent = ''; prepare(); return; }
    if (inApp) { location.assign(url); return; } // Instagram, TikTok and similar app browsers can refuse a second window: check out on this page, the bag stays saved
    if (!kit) { window.open(url, '_blank', 'noopener'); return; }
    kit.src = url; kit.open();
  });
  function paintBag() {
    const ul = $('cartList'); ul.textContent = '';
    $('ctFoot').hidden = !bag.length;
    if (!bag.length) { ul.append(el('li', 'empty', 'Your bag is empty.')); return; }
    bag.forEach((l) => {
      const li = el('li', 'line'), pic = el('span', 'pic'), mid = el('div', 'mid'); if (l.image) pic.append(photo(l.image, ''));
      if (l.brand) mid.append(el('small', 'brand', l.brand));
      mid.append(el('b', null, l.name)); if (l.option) mid.append(el('small', null, l.option));
      mid.append(qtyBox(() => l.qty, (n) => { l.qty = n; if (!n) bag = bag.filter((x) => x !== l); save(); msg.textContent = ''; paintBag(); prepare(); }, 0));
      li.append(pic, mid, el('span', 'lp', usd(l.price * l.qty))); ul.append(li);
    });
    $('ctSum').textContent = usd(bag.reduce((s, l) => s + l.price * l.qty, 0));
  }
  if (inApp) $('ctNote').textContent = 'Shipping and tax are added at checkout. Checkout opens on this page. Use the back arrow to return to the city.';
  function openBag() { msg.textContent = ''; paintBag(); openSheet('cartSheet'); prepare(); }
  $('cartBtn').addEventListener('click', openBag);

  function thanks(order) {
    const no = order && (order.label || order.name);
    $('tyNo').textContent = no ? `Order ${no}` : ''; $('tyNo').hidden = !no;
    $('tyCoins').hidden = !members.buysPay();
    openSheet('thanksSheet');
    [6000, 20000, 60000].forEach((t) => setTimeout(() => members.refresh(), t)); // coins come once Shopify confirms the payment
  }
  $('tyGo').addEventListener('click', closeSheets);

  save();
  return { open, openBag, itemsOf, openItem: (s, card) => { shop = s; $('spTag').hidden = true; openProduct(card); }, close: () => { shown++; } };
}
