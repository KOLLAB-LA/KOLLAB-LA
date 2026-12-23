// Product cards of brands whose products are in the KOLLAB store admin but not published to the online store yet.
// Names, prices and (for ShaiShaiShai and hince) photos are the store's own, read on Dec 23 2026. They show as "Coming soon";
// once a product is published, worker/shop.js finds it and the live product replaces its card by itself.
// `keepPhoto`: the store has only a logo as the photo, so the brand's own product photo stays even after publishing.
const CDN = 'https://cdn.shopify.com/s/files/1/0588/2088/6577/files/';
const soon = (brand, handle, name, price, image, o = {}) => ({ model: handle, handle: 'soon-' + handle, brand, name, short: o.short || name, price, image, soon: true, ...o });

const S = (h, name, short, price, file) => soon('ShaiShaiShai', 'shaishaishai-' + h, name, price, `${CDN}${file}?width=700`, { short });
export const SHAISHAISHAI = [
  S('banana-conceal-eye-cream-15g', 'Banana Conceal Eye Cream 15g', 'Banana Conceal Eye Cream', 28.5, 'Shai-Shai-Shai-Banana-Conceal-Eye-Cream_jpg.webp'),
  S('liposome-repair-milky-cream-50ml', 'LIPOSOME REPAIR Milky Cream 50ml', 'Liposome Repair Milky Cream', 31.5, '5_Thumbnail_1_6f298443-e062-45c5-bb3c-4eb7da26294a_jpg.webp'),
  S('repair-milky-urea-glow-bubble-serum-110ml', 'REPAIR MILKY Urea Glow Bubble Serum 110ml', 'Urea Glow Bubble Serum', 35, '2167729_20251103141927.jpg'),
  S('vita-c-toning-serum-30ml', 'Vita C Toning Serum 30ml', 'Vita C Toning Serum', 36, 'ec56b624e50e4622937665483e9aef78.jpg'),
  S('aloe-pdrn-cooling-repair-ampoule-50ml', 'ALOE PDRN Cooling Repair Ampoule 50ml', 'Aloe PDRN Repair Ampoule', 36, '9af1355de814b99b23f12a78ca56aa2c_jpg.webp'),
  S('repair-milky-skin-peel-pad-120ml', 'REPAIR MILKY Skin Peel Pad 120ml', 'Repair Milky Skin Peel Pad', 31.5, '15_Thumbnail_1_jpg.webp'),
  S('caffeine-shot-toning-booster-200ml', 'CAFFEINE SHOT Toning Booster 200ml', 'Caffeine Shot Toning Booster', 28.5, '2_Thumnail_1_47a9f3ef-4f40-43e6-a63d-ef0688ffa9d3_jpg.webp'),
  S('caffeine-shot-collagen-eye-cream-30g', 'CAFFEINE SHOT Collagen Eye Cream 30g', 'Caffeine Shot Eye Cream', 28.5, '8_Thumbnail_1_jpg.webp'),
  S('aloe-pdrn-cooling-repair-cream-50ml', 'Aloe PDRN Cooling Repair Cream 50ml', 'Aloe PDRN Repair Cream', 25, '4e6wazbd7l83ouolqzpanydfbwcp.jpg'),
  S('aloe-pdrn-cooling-gel-mask-sheet-1ea', 'Aloe PDRN Cooling Gel Mask Sheet 1EA', 'Aloe PDRN Gel Mask', 2, '9403d467-7e74-4f4d-bb37-b68f7095a785.jpg'),
  S('repair-milky-urea-cream-gel-mask', 'REPAIR MILKY Urea Cream Gel Mask', 'Urea Cream Gel Mask', 5, '8aa00b5f37ccbe96873caf94b30f2822.jpg'),
];

const M = (n, name, price, photo) => soon('Muzigae Mansion', 'newsku_' + n, name, price, `/brands/muzigae/${photo}.webp`, { keepPhoto: true });
const list = (first, line, price, photo, shades) => shades.map(([no, shade], i) => M(first + i, `${line} ${no} ${shade}`, price, photo(no)));
export const MUZIGAE = [
  ...list(99, 'Objet Liquid', 18, (n) => 'objet-liquid-' + n, [['001', 'Barely'], ['002', 'Sequence'], ['003', 'Stranger'], ['023', 'Dawn Rose'], ['024', 'Gypsy Rose']]),
  ...list(104, 'Icy Glow', 18, (n) => 'icy-glow-' + n, [['01', 'Petal'], ['02', 'Bloom'], ['03', 'Sway'], ['04', 'Divine'], ['05', 'Breezy'], ['06', 'Better'], ['07', 'Noble'], ['08', 'Slay'], ['09', 'Chill'], ['10', 'Prim'], ['11', 'Tannin']]),
  ...list(115, 'Moodwear Blur Lipstick', 23, () => 'moodwear', [['001', 'Prime'], ['002', 'Maxi'], ['003', 'Nuddy'], ['004', 'Layered'], ['005', 'Babe'], ['006', 'Ruffle'], ['007', 'Hippy'], ['008', 'Revenge']]),
  ...list(123, 'Twist Pot Eye Palette', 22, () => 'twist-pot', [['01', 'Fairy Pink'], ['02', 'Rich Coral'], ['03', 'Mute Brown']]),
  M(126, 'Mirror Oil Paper 70 Sheet', 12, 'mirror-oil-paper'),
];

export const HINCE = [
  soon('hince', 'hince-half-moon-cheek-9-colors', 'Half Moon Cheek 9 Colors', 15.3, CDN + 'hinceHalf-MoonCheek3g7Colors-1_jpg.webp?width=700', { short: 'Half Moon Cheek' }),
  soon('hince', 'hince-true-dimension-radiance-balm-0-35-oz-10g', 'True Dimension Radiance Balm 0.35 oz.(10g)', 18.7, CDN + 'fa667d54-9f80-413e-8181-33be4b61fa1d_jpg.webp?width=700', { short: 'True Dimension Radiance Balm' }),
];
