// Real KOLLAB products inside the city, so nobody has to leave the game to shop.
// Reads the KOLLAB Shopify store with the Storefront API (tokenless access: products and cart only, no customer data).
//   GET  /api/shop?id=<shop>        products for one shop (in stock only)
//   GET  /api/product?handle=<h>    one product: photos, options, 3 key points, full details as plain text
//   POST /api/cart                  {lines:[{id,qty}]} -> Shopify cart with its checkout address
//   POST /api/shopify/order         "order paid" message from Shopify -> purchase coins (signature checked)
// Everything shown comes from the store. Nothing is written here by hand, and descriptions are sent as text, never HTML.

const API = (env) => `https://${env.SHOP_DOMAIN || 'kollab-la.com'}/api/${env.SHOP_API_VERSION || '2026-10'}/graphql.json`;
const ANY = (...w) => w.map((x) => `title:${/\s/.test(x) ? `"${x}"` : x}`).join(' OR ');

const NOT_NAIL = ' AND NOT title:Nail'; // nail tips have names like "Cream Beige"

// Which products each shop carries. Shops that are not listed keep their marked sample items.
export const SHOP_PRODUCTS = {
  demaf: { q: ANY('Demaf', 'MAF') },
  raume: { q: ANY('RAUME') },
  cosrx: { q: 'title:"Blue Peptide" AND title:Bakuchiol' }, // only the serum, cream and mist of this line
  shaishaishai: { q: ANY('ShaiShaiShai') },
  muzigae: { q: ANY('Muzigae'), max: 40 }, // every shade is its own product
  hince: { q: ANY('hince') },
  makeup: { q: `(${ANY('Balm', 'Blush', 'Lip')})` + NOT_NAIL },
  body: { q: ANY('Body', 'Cleanser', 'Lotion', 'Mist') },
  wellness: { q: `(${ANY('Shake', 'Syrup', 'Toothpaste', 'Toothbrush', 'Oral')})` + NOT_NAIL },
  gifts: { q: ANY('Gift', 'SET') },
  vendors: { q: '', newest: true },
  nail: { q: ANY('Nail') },
  makeupwear: { q: `(${ANY('Balm', 'Blush', 'Lip')})` + NOT_NAIL },
  serum: { q: ANY('Serum', 'Ampoule') },
  esthetic: { q: ANY('Mask', 'Peeling', 'Pack') },
  suncare: { q: ANY('Sunscreen', 'SPF') },
  spa: { q: ANY('Body', 'Mist', 'Oil') },
};

async function storefront(env, query, variables, ip) {
  const headers = { 'content-type': 'application/json', accept: 'application/json' };
  if (ip) headers['Shopify-Storefront-Buyer-IP'] = ip;
  const r = await fetch(API(env), { method: 'POST', headers, body: JSON.stringify({ query, variables }) });
  if (!r.ok) throw new Error('storefront ' + r.status);
  const out = await r.json();
  if (out.errors) throw new Error('storefront: ' + out.errors.map((e) => e.message).join('; ').slice(0, 200));
  return out.data;
}
// Keep answers for a few minutes so a busy pop-up does not ask Shopify the same thing again and again.
async function cached(key, seconds, make) {
  const store = globalThis.caches && caches.default, req = new Request('https://kollab-city.cache/' + key);
  if (store) { const hit = await store.match(req); if (hit) return hit.json(); }
  const data = await make();
  if (store && data) await store.put(req, new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json', 'cache-control': `max-age=${seconds}` } }));
  return data;
}

// ---------- text ----------
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', trade: '™', reg: '®', hellip: '…' };
const text = (html) => String(html || '').replace(/<[^>]*>/g, ' ')
  .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => { if (e[0] !== '#') return ENT[e.toLowerCase()] ?? ' '; const c = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ' '; })
  .replace(/\s+/g, ' ').trim();
const cut = (s, n) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '').replace(/[,;:–-]$/, '') + '…');

// Store titles look like "[BRAND] Product name 50ml".
export function splitTitle(title) {
  const m = /^\s*\[([^\]]+)\]\s*(.+)$/s.exec(title || '');
  const tidy = (s) => s.replace(/\s+/g, ' ').trim();
  return m ? { brand: tidy(m[1].replace(/^:/, '')), name: tidy(m[2]) } : { brand: '', name: tidy(title || '') };
}
// Description -> one-sentence summary, up to 3 key points and the full text in blocks.
export function digest(html) {
  const src = String(html || '').replace(/<(script|style|form|button)\b[\s\S]*?<\/\1>/gi, ' ');
  const blocks = [];
  const re = /<(h[1-6]|li|p|div)\b[^>]*>([\s\S]*?)(?=<\/?(?:h[1-6]|li|p|div|ul|ol)\b|$)/gi;
  for (let m; (m = re.exec(src));) {
    const tag = m[1].toLowerCase();
    const strong = /^\s*(?:<span[^>]*>\s*)?<strong[^>]*>([\s\S]*?)<\/strong>\s*(?:<\/span>)?\s*$/i.test(m[2]);
    for (const part of m[2].split(/<br\s*\/?>/i)) {
      const t = text(part); if (!t) continue;
      blocks.push({ k: tag === 'li' ? 'li' : tag[0] === 'h' || strong ? 'h' : 'p', t: t.slice(0, 900) });
    }
  }
  if (!blocks.length) { const t = text(src); if (t) blocks.push({ k: 'p', t: t.slice(0, 900) }); }
  const firstList = blocks.findIndex((b) => b.k === 'li'), points = [];
  const heading = firstList > 0 ? blocks[firstList - 1] : null;
  const steps = heading && /how to|direction|usage|precaution|step|spec|remov|caution/i.test(heading.t);
  if (firstList >= 0 && !steps) {
    for (let i = firstList; i < blocks.length && blocks[i].k === 'li' && points.length < 3; i++) {
      if (/^(brand|country|size|volume)\b.{0,20}:/i.test(blocks[i].t)) continue;
      points.push(cut(blocks[i].t.split(/\s[–—-]\s|\.\s|:\s/)[0].replace(/\.$/, ''), 70));
    }
  }
  const lead = blocks.find((b) => b.k === 'p' && b.t.length > 30 && !/^\d+\.\s/.test(b.t));
  const summary = lead && blocks.indexOf(lead) < (firstList < 0 ? Infinity : firstList) ? cut((/^.{30,}?[.!?](?=\s|$)/.exec(lead.t) || [lead.t])[0], 190) : '';
  const images = [...src.matchAll(/<img\b[^>]*?\ssrc="(https:\/\/cdn\.shopify\.com\/[^"\s]+)"/gi)].map((m) => m[1].replace(/&amp;/g, '&')).slice(0, 8);
  return { summary, points, details: blocks.slice(0, 60), images };
}

const money = (m) => (m ? Number(m.amount) : null);
const CARD = `id handle title vendor availableForSale featuredImage{url(transform:{maxWidth:480}) altText}`;
const PRICES = 'variants(first:20){nodes{availableForSale price{amount currencyCode} compareAtPrice{amount}}}';
function card(p) {
  // The price on a card is the lowest one that can still be bought, so sold-out options do not count.
  const open = p.variants.nodes.filter((v) => v.availableForSale), vs = open.length ? open : p.variants.nodes;
  const low = vs.reduce((a, v) => (Number(v.price.amount) < Number(a.price.amount) ? v : a), vs[0]);
  const t = splitTitle(p.title), price = money(low.price), was = money(low.compareAtPrice);
  return { handle: p.handle, ...t, image: p.featuredImage?.url || '', price, from: vs.some((v) => Number(v.price.amount) > price), was: was > price ? was : null, currency: low.price.currencyCode };
}
export async function shopProducts(env, id) {
  const s = SHOP_PRODUCTS[id]; if (!s) return { sample: true, items: [] };
  return cached(`shop10/${id}`, 300, async () => {
    const q = 'available_for_sale:true' + (s.q ? ` AND (${s.q})` : '');
    const d = await storefront(env, `query($q:String!){products(first:${s.max || (s.newest ? 40 : 20)},query:$q,sortKey:${s.newest ? 'CREATED_AT,reverse:true' : 'BEST_SELLING'}){nodes{${CARD} ${PRICES}}}}`, { q });
    return { sample: false, items: d.products.nodes.filter((p) => p.availableForSale && p.featuredImage).slice(0, s.max || 12).map(card) };
  });
}
export async function product(env, handle) {
  if (!/^[a-z0-9][a-z0-9_-]{0,160}$/i.test(handle || '')) return null;
  return cached(`product5/${handle}`, 300, async () => {
    const d = await storefront(env, `query($h:String!){product(handle:$h){${CARD} descriptionHtml
      images(first:8){nodes{url(transform:{maxWidth:900}) altText}} options{name}
      variants(first:40){nodes{id title availableForSale price{amount currencyCode} compareAtPrice{amount} image{url(transform:{maxWidth:900})}}}}}`, { h: handle });
    const p = d.product; if (!p) return null;
    const vs = p.variants.nodes.map((v) => ({ id: v.id, title: v.title === 'Default Title' ? '' : v.title, ok: v.availableForSale, price: money(v.price), was: money(v.compareAtPrice) > money(v.price) ? money(v.compareAtPrice) : null, image: v.image?.url || '' }));
    return { ...card(p), images: p.images.nodes.map((i) => ({ url: i.url, alt: i.altText || '' })), option: p.options.map((o) => o.name).join(' / '), variants: vs, ...(({ images, ...r }) => ({ ...r, detailImages: images }))(digest(p.descriptionHtml)) };
  });
}

// A fresh Shopify cart for the bag. The member's code travels with it so the paid order can be matched to them.
export async function createCart(env, body, memberCode, ip) {
  const lines = (Array.isArray(body?.lines) ? body.lines : []).slice(0, 40)
    .filter((l) => /^gid:\/\/shopify\/ProductVariant\/\d+$/.test(l?.id || ''))
    .map((l) => ({ merchandiseId: l.id, quantity: Math.max(1, Math.min(20, Math.floor(Number(l.qty) || 1))) }));
  if (!lines.length) return { error: 'empty' };
  const input = { lines, attributes: [{ key: 'Ordered in', value: 'KOLLAB City' }, ...(memberCode ? [{ key: 'KOLLAB City code', value: memberCode }] : [])] };
  const d = await storefront(env, `mutation($input:CartInput!){cartCreate(input:$input){cart{checkoutUrl totalQuantity cost{subtotalAmount{amount currencyCode}}
    lines(first:40){nodes{quantity merchandise{... on ProductVariant{id}}}}} userErrors{message} warnings{message}}}`, { input }, ip);
  const c = d.cartCreate;
  if (!c.cart || !c.cart.totalQuantity) return { error: c.userErrors[0]?.message || c.warnings[0]?.message || 'These items just sold out.' };
  // Shopify lowers a quantity when there is less in stock; tell the bag so it shows the truth.
  return { checkoutUrl: c.cart.checkoutUrl, subtotal: money(c.cart.cost.subtotalAmount), lines: c.cart.lines.nodes.map((l) => ({ id: l.merchandise.id, qty: l.quantity })) };
}

// Shopify signs every message with the secret shown when the "Order payment" webhook is created.
export async function verifyShopify(secret, raw, signature) {
  if (!secret || !signature) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  let sig; try { sig = Uint8Array.from(atob(signature), (c) => c.charCodeAt(0)); } catch { return false; }
  return crypto.subtle.verify('HMAC', key, sig, raw);
}
