// Where the name board, LIVE ON sign, screen, windows and door sit on each photoreal shop model.
// Everything is in metres on the front of the finished house: x from its middle, y from the ground, z from its front wall
// (+ = towards the street). win = [left, bottom, right, top]; the first `panes` windows also get real glass.
import * as THREE from 'three';
import { textCanvas } from '../seongsu/util.js';
import { letters } from './photo-letters.js';
import { productMesh } from '../shops3d/products.js';

const RED = '#DC1F26';
const hero = (model, h, y, z) => (face, put) => { const p = productMesh({ model, handle: '' }, h); put(p, 0, y, z); };

// KOLLAB PRESS in big lit letters on the steel frame of the print hall's roof
const pressSign = (face, put) => { for (const [text, y] of [['KOLLAB', 7.75], ['PRESS', 6.45]]) put(letters({ sign: { text, w: 4.9, h: 1.3, color: '#fff0d2', side: '#DC1F26', depth: 0.16, space: 10, size: 1 } }), 2.75, y, -1.75); };
// KOLLAB PRESS printed on the paper roll of the PRINT shop: a flat picture bent around the roller
const rollerPrint = (face, put) => {
  const r = 0.765, g = new THREE.PlaneGeometry(2.3, 1.45, 1, 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getY(i) / r + 0.35; p.setY(i, Math.sin(a) * r); p.setZ(i, Math.cos(a) * r); }
  g.computeVertexNormals();
  const t = textCanvas(1024, 640, (c, w, h) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1d1d1f'; c.font = '900 250px NanumSquare, Nunito, sans-serif'; c.fillText('KOLLAB', w / 2, h * 0.3); c.fillStyle = '#DC1F26'; c.fillText('PRESS', w / 2, h * 0.74); });
  put(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.05, roughness: 0.7 })), 0.02, 7.11, -1.17);
};

export const SPECS = {
  peony: {},
  // ---------- Seongsu ----------
  makeup: { top: 7.4, depth: 5.8, glassZ: -0.12, sign: { w: 2.6, h: 0.44, y: 3.09, z: -0.01, color: '#8a5fb0' }, live: [-1.75, 3.09, -0.01], screen: [2.42, 1.35, 0, 0.8],
    win: [[-2.15, 0.55, 2.15, 2.2], [-1.62, 4.5, -0.78, 5.55], [0.78, 4.5, 1.6, 5.55]] },
  raume: { top: 6.9, depth: 4.8, glassZ: -0.13, sign: { w: 2.2, h: 0.6, y: 2.95, z: 0.07, color: '#174a36', font: 'serif', weight: 400, size: 1.05, space: 14, lit: false }, live: [-1.85, 2.5, 0.02, 0.85], screen: [2.4, 1.35, 0, 0.8],
    win: [[-2.05, 0.5, -1.12, 2.15], [1.12, 0.5, 2.05, 2.15], [-0.62, 0.4, 0.62, 2.25], [-1.98, 3.65, -1.2, 4.6], [1.2, 3.65, 2.0, 4.6]], panes: 2,
    door: { x: -0.01, z: -0.19, w: 1.3, h: 1.66, color: 0x7f9d85, style: 'raume', light: ['#fffaf5', '#ffe3d2', '#e8b9a4'] } },
  cosrx: { top: 8.9, depth: 5.5, glassZ: -0.2, rough: 0.45, tint: [0.86, 0.94, 1.0], room: 9, floor: 0xe9eef5, sign: { w: 4.3, h: 1.05, y: 5.0, z: -0.04, color: '#ffffff', side: '#9db8f5', font: 'geo', weight: 800, space: 18, depth: 0.09 }, live: [-2.0, 2.45, 0, 0.8], screen: [2.45, 1.4, -0.02, 0.8],
    win: [[-2.35, 0.08, 2.35, 2.65]], door: { x: -0.03, z: -0.05, w: 1.42, h: 2.16, color: 0x1746b8, style: 'cosrx', light: ['#ffffff', '#cfe0ff', '#6f9cff'] },
    extra: hero('cosrx-serum', 2.5, 6.33, -2.2) },
  body: { top: 4.9, depth: 4.8, glassZ: -0.2, sign: { w: 2.2, h: 0.44, y: 3.26, z: 0.03, color: '#3f7391' }, live: [-1.45, 3.26, 0.03], screen: [2.3, 1.5, -0.03, 0.8],
    win: [[-1.9, 0.55, -0.83, 2.2], [0.83, 0.55, 1.9, 2.2], [-0.6, 0.1, 0.6, 2.2]] },
  wellness: { top: 8.4, depth: 5.4, glassZ: -0.2, sign: { w: 2.8, h: 0.36, y: 2.81, z: 0.01, color: '#b5613a' }, live: [-1.85, 2.81, 0.01, 0.95], screen: [2.35, 1.35, -0.04, 0.8],
    win: [[-1.98, 0.25, 1.98, 2.15], [-2.3, 3.9, -1.5, 4.85], [-0.4, 3.9, 0.4, 4.85], [1.5, 3.9, 2.3, 4.85]], panes: 1 },
  cafe: { top: 7.6, depth: 5.4, glassZ: 0.0, sign: { w: 1.7, h: 0.42, y: 2.88, z: 0.16, color: RED, space: 16 }, live: [-1.75, 2.88, 0.16], screen: [2.42, 1.35, 0.1, 0.8],
    win: [[-2.1, 0.58, -1.0, 2.15], [1.0, 0.58, 2.1, 2.15], [-0.58, 0.52, 0.58, 2.15], [-1.97, 4.15, -1.3, 5.1], [-0.32, 4.15, 0.32, 5.1], [1.3, 4.15, 1.97, 5.1]] },
  muzigae: { top: 6.9, depth: 4.9, glassZ: -0.07, tint: [1.0, 0.95, 0.95], sign: { logo: '/brands/muzigae-logo.png', w: 1.84, h: 0.818, y: 3.68, z: 0.03, color: '#17151c', lit: false }, live: [-1.45, 2.32, -0.04, 0.9], screen: [0.78, 1.25, -0.06, 0.62],
    win: [[-1.95, 0.5, -0.97, 1.95], [0.97, 0.5, 1.95, 1.95], [-0.55, 0.1, 0.55, 1.9], [-1.9, 3.15, -1.35, 4.2], [1.35, 3.15, 1.9, 4.2], [-1.5, 5.4, -1.05, 5.85], [-0.2, 5.4, 0.2, 5.85], [1.05, 5.4, 1.5, 5.85]], panes: 2,
    door: { x: 0, z: -0.27, w: 1.08, h: 1.62, color: 0xb9b9c2, metal: 0.6, style: 'cosrx', light: ['#ffffff', '#fbe6ee', '#e3b7c8'] } },
  gifts: { top: 4.4, depth: 5.2, glassZ: -0.17, sign: { w: 1.9, h: 0.48, y: 3.16, z: 0, color: '#3f7d55', space: 12 }, live: [-1.45, 3.16, 0], screen: [2.25, 1.5, -0.06, 0.8],
    win: [[-1.9, 0.55, 1.9, 2.05], [-0.55, 0.12, 0.55, 0.55]] },
  vendors: { top: 8.2, depth: 5.4, glassZ: -0.06, sign: { w: 2.7, h: 0.42, y: 2.9, z: 0.28, color: '#a3652a' }, live: [-1.85, 2.9, 0.28], screen: [2.38, 1.35, 0.03, 0.8],
    win: [[-2.05, 0.65, -0.75, 2.0], [0.75, 0.65, 2.05, 2.0], [-0.6, 0.15, 0.6, 1.75], [-2.2, 3.8, -1.5, 4.5], [-0.38, 3.8, 0.38, 4.5], [1.5, 3.8, 2.2, 4.5]] },
  shaishaishai: { top: 9.4, depth: 5.1, glassZ: -0.09, rough: 0.6, sign: { logo: '/brands/shaishaishai-logo.png', w: 3.3, h: 0.515, x: 0.3, y: 3.37, z: 0.04, color: '#ffffff' }, live: [-2.05, 3.37, 0.04], screen: [2.48, 1.7, -0.03, 0.72],
    win: [[-2.25, 0.7, -0.88, 2.82], [0.86, 0.7, 2.25, 2.82], [-0.65, 0.7, 0.65, 2.8], [-1.0, 4.2, 1.0, 5.95]], panes: 2,
    door: { x: -0.02, z: -0.08, w: 1.3, h: 2.36, color: 0x1f4f3f, style: 'shai', light: ['#ffffff', '#f3ead6', '#cfae7c'] },
    extra: hero('shaishaishai-banana-conceal-eye-cream-15g', 2.4, 6.85, -2.2) },
  // ---------- Euljiro ----------
  press: { w: 13.4, top: 8.6, depth: 9.2, glassZ: -0.16, room: 24, doorX: -4.43, hitX: 0, sign: { w: 2.3, h: 0.46, x: -3.95, y: 2.86, z: 0.16, color: RED, space: 10 }, live: [-5.6, 2.86, 0.16, 0.95], screen: [-2.35, 1.35, 0.06, 0.8],
    win: [[-1.45, 0.95, -0.35, 3.72], [0.52, 0.95, 1.63, 3.72], [2.52, 0.95, 3.66, 3.72], [4.55, 0.95, 5.7, 3.72], [-6.05, 0.8, -5.35, 2.25], [-3.35, 0.8, -2.65, 2.25], [-4.85, 3.35, -3.9, 4.8], [-6.05, 3.35, -5.35, 4.8], [-3.35, 3.35, -2.65, 4.8]], panes: 0, extra: pressSign },
  limited: { top: 7.4, depth: 6.6, glassZ: -0.08, sign: { w: 3.0, h: 0.58, x: 0.3, y: 3.23, z: 0.18, color: '#1f5a4c' }, live: [-1.9, 3.23, 0.18], screen: [2.4, 1.35, 0, 0.8],
    win: [[-2.1, 0.6, -0.95, 2.25], [0.95, 0.6, 2.1, 2.25], [-0.72, 0.2, 0.78, 2.25], [-1.6, 4.0, -0.45, 5.5], [0.3, 4.0, 1.5, 5.5]], panes: 2 },
  goods: { top: 7.4, depth: 5.8, glassZ: -0.09, sign: { w: 2.7, h: 0.5, x: 0.3, y: 3.15, z: 0.13, color: '#a92f49', space: 10 }, live: [-1.8, 3.15, 0.13], screen: [2.4, 1.35, 0, 0.8],
    win: [[-2.1, 0.6, -1.0, 2.1], [1.0, 0.6, 2.1, 2.1], [-0.8, 0.15, 0.8, 1.95], [-1.75, 3.8, -0.5, 5.2], [0.45, 3.8, 1.7, 5.2]], panes: 2 },
  candle: { top: 8.1, depth: 5.6, glassZ: -0.05, sign: { w: 2.5, h: 0.42, x: 0.35, y: 3.06, z: 0.06, color: '#5b3a26', space: 10 }, live: [-1.65, 3.06, 0.06, 0.95], screen: [2.42, 1.25, 0, 0.75],
    win: [[-2.08, 0.75, -1.05, 2.1], [1.05, 0.75, 2.0, 2.1], [-0.95, 0.75, 0.95, 2.0], [-1.6, 3.7, -0.7, 4.85], [0.65, 3.7, 1.55, 4.85]], panes: 2 },
  print: { top: 7.8, depth: 5.5, glassZ: -0.22, sign: { w: 2.6, h: 0.48, x: 0.3, y: 2.97, z: 0.2, color: '#1f5f7d', space: 12 }, live: [-1.75, 2.97, 0.2], screen: [2.42, 1.35, 0, 0.8],
    win: [[-2.2, 0.5, -0.85, 2.2], [0.8, 0.5, 2.2, 2.2], [-0.62, 0.12, 0.62, 1.8]], panes: 2, extra: rollerPrint },
  books: { top: 7.7, depth: 5.6, glassZ: -0.05, sign: { w: 2.3, h: 0.42, x: 0.3, y: 2.96, z: 0.12, color: '#4a3020', font: 'serif', weight: 400, size: 1.15, space: 16 }, live: [-1.55, 2.96, 0.12, 0.95], screen: [2.4, 1.6, 0.1, 0.72],
    win: [[-2.0, 0.55, -0.95, 2.15], [0.95, 0.55, 2.0, 2.15], [-0.5, 0.5, 0.5, 1.9], [-1.4, 3.65, -0.75, 5.05], [0.72, 3.65, 1.4, 5.05]], panes: 2 },
  bakery: { top: 7.0, depth: 4.6, glassZ: -0.1, sign: { w: 2.6, h: 0.44, x: 0.3, y: 3.15, z: 0.13, color: '#1f5a3d', space: 10 }, live: [-1.65, 3.15, 0.13, 0.95], screen: [2.4, 1.35, 0.03, 0.8],
    win: [[-2.1, 0.58, -0.9, 2.2], [0.85, 0.58, 2.1, 2.2], [-0.5, 0.5, 0.5, 2.1], [-1.5, 3.9, -0.85, 4.9], [0.85, 3.9, 1.5, 4.9]], panes: 2 },
  vintage: { top: 7.9, depth: 5.7, glassZ: -0.1, sign: { w: 2.8, h: 0.48, x: 0.3, y: 3.2, z: 0.06, color: '#1f4a38', space: 10 }, live: [-1.75, 3.2, 0.06], screen: [2.4, 1.35, 0.02, 0.8],
    win: [[-2.1, 0.6, -0.95, 2.3], [0.93, 0.6, 2.1, 2.3], [-0.65, 0.15, 0.65, 2.25], [-1.4, 4.0, -0.55, 5.4], [0.55, 4.0, 1.4, 5.4]], panes: 2 },
  craft: { top: 10.1, depth: 5.5, glassZ: -0.18, sign: { w: 1.75, h: 0.42, x: 0.42, y: 2.88, z: 0.14, color: '#1f3f7d', space: 10 }, live: [-0.98, 2.88, 0.14, 0.9], screen: [2.42, 1.35, -0.12, 0.8],
    win: [[-2.2, 0.5, -0.95, 1.75], [0.95, 0.5, 2.2, 1.75], [-0.6, 0.15, 0.6, 1.65], [-1.65, 3.6, -0.55, 4.6], [0.55, 3.6, 1.65, 4.6], [-1.65, 5.85, -0.55, 6.85]], panes: 2 },
  noodles: { top: 7.2, depth: 5.2, glassZ: -0.085, sign: { w: 1.7, h: 0.4, x: 0.42, y: 3.24, z: 0.28, color: RED, space: 8 }, live: [-0.9, 3.24, 0.28, 0.88], screen: [2.42, 1.5, 0.08, 0.7],
    win: [[-2.35, 0.7, -1.0, 1.6], [1.0, 0.7, 2.4, 1.6], [-0.8, 0.7, 0.8, 2.3]], panes: 3 },
  flower: { top: 5.8, depth: 6.4, glassZ: -0.2, room: 11, sign: { w: 2.3, h: 0.4, x: 0.4, y: 3.4, z: 0.06, color: '#b2476b', space: 10 }, live: [-1.45, 3.4, 0.06, 0.9], screen: [2.3, 1.75, -0.03, 0.7],
    win: [[-2.2, 1.0, -0.9, 2.5], [0.9, 1.0, 2.05, 2.5], [-0.7, 0.5, 0.7, 2.5]], panes: 0 },
  studio: { top: 6.8, depth: 4.8, glassZ: -0.1, tint: [1.0, 0.93, 0.84], room: 9, floor: 0xc9c5bf, sign: { w: 2.7, h: 0.44, x: 0.3, y: 2.59, z: 0.07, color: '#1d1d1f', space: 14 }, live: [-1.8, 2.59, 0.07], screen: [2.38, 1.25, -0.05, 0.75],
    win: [[-2.2, 0.35, -0.95, 1.65], [0.95, 0.35, 2.2, 1.65], [-0.65, 0.1, 0.65, 1.6], [-2.05, 3.15, -0.5, 4.4], [0.45, 3.15, 2.05, 4.4]], panes: 5 },
};
