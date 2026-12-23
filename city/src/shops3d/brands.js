// The brand shops you can walk into. Colours and sizes of each room live here; room.js builds them.
// Products come from the KOLLAB store (worker/shop.js). `heroes` stand on the centre stage, best first.
export const BRANDS = {
  demaf: {
    title: 'De:MAF', veil: '#ffd84a', ink: '#2a2005', accent: '#b26b00',
    heroes: ['de-maf-here-oh-my-first-serum', 'de-maf-egf-peptide-ampoule-for-cell-repair-55ml', 'de-maf-my-glow-oil-20ml'],
  },
  raume: {
    title: 'RAUME', veil: '#f6ded8', ink: '#12382a', accent: '#1d5a43',
    heroes: ['raume-yuja-glow-tomato-active-capsule-ampoule-50ml', 'raume-creafit-time-booster-capsule-serum-50ml', 'raume-cerafit-time-dual-layer-glow-facial-oil-mist-94ml'],
  },
  cosrx: {
    title: 'COSRX', veil: '#2f63ff', ink: '#0a1b6b', accent: '#1238e0',
    heroes: ['serum', 'cream', 'mist'],
    host: { url: 'https://www.tiktok.com/@kollab_la/live' }, // a live show set in KV "live:seongsu" (shop cosrx) wins over this
  },
  shaishaishai: {
    title: 'ShaiShaiShai', veil: '#1f4f49', ink: '#12332f', accent: '#1f5f57',
    heroes: ['shaishaishai-banana-conceal-eye-cream-15g', 'shaishaishai-liposome-repair-milky-cream-50ml', 'shaishaishai-repair-milky-urea-glow-bubble-serum-110ml'],
  },
  muzigae: {
    title: 'Muzigae Mansion', veil: '#dcd9e2', ink: '#17151c', accent: '#a83a5c',
    heroes: ['newsku_102', 'newsku_111', 'newsku_99'],
  },
  hince: {
    title: 'hince', veil: '#f0d3da', ink: '#5a3a46', accent: '#a8556a',
    heroes: ['hince-half-moon-cheek-9-colors', 'hince-true-dimension-radiance-balm-0-35-oz-10g'],
  },
};
export const isRoom = (id) => !!BRANDS[id];
