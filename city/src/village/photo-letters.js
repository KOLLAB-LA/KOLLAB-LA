import * as THREE from 'three';
import { mesh } from '../common.js';
import { textCanvas, fitFont } from '../seongsu/util.js';
import { glow } from '../seongsu/buildings.js';

// Raised letters (or a logo) for a blank board: a few layers one behind the other give the letters real thickness.
const FONTS = { sans: 'NanumSquare, Nunito, sans-serif', serif: '"Instrument Serif", "Cormorant Garamond", Georgia, serif', geo: 'Jost, "Century Gothic", Futura, NanumSquare, sans-serif' };
export function letters(S, name) {
  const s = S.sign, g = new THREE.Group(), text = s.text || name;
  const draw = (color) => { const t = textCanvas(1024, Math.round(1024 * s.h / s.w), (c, w, h) => {
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = (s.space ?? 6) + 'px'; c.fillStyle = color;
    fitFont(c, text, w * 0.94, s.weight || 900, h * (s.size || 0.92), FONTS[s.font || 'sans']); c.fillText(text, w / 2 + (s.space ?? 6) / 2, h * (s.font === 'serif' ? 0.5 : 0.54));
  }); t.anisotropy = 8; return t; };
  const front = draw(s.color), side = draw(s.side || new THREE.Color(s.color).multiplyScalar(0.45).getStyle());
  const plane = new THREE.PlaneGeometry(s.w, s.h), n = 5, depth = s.depth ?? 0.05;
  const sm = new THREE.MeshStandardMaterial({ map: side, alphaTest: 0.45, roughness: 0.6 });
  for (let i = 0; i < n - 1; i++) mesh(plane, sm, { z: 0.004 + depth * i / (n - 1), cast: false, parent: g });
  const fm = new THREE.MeshStandardMaterial({ map: front, transparent: true, alphaTest: 0.05, roughness: 0.45, emissiveMap: front, emissive: 0xffffff, emissiveIntensity: 0.5 });
  mesh(plane, fm, { z: 0.004 + depth, cast: false, parent: g });
  if (s.lit !== false) glow.signs.push(fm); else fm.emissiveIntensity = 0.12;
  return g;
}
