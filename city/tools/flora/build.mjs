// Makes public/models/flora/*.glb (trees and flowers) and the far-away flower picture.
// Needs, once: npm install --no-save @dgreenheck/ez-tree@1.1.0 @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer playwright
// (plus Python with Pillow and numpy for the leaf edges). Then: node tools/flora/build.mjs [out folder for pictures] [--look]
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), city = path.resolve(here, '../..'), out = path.resolve(process.argv[2] || '/tmp/flora'), look = process.argv.includes('--look');
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(`${city}/public/models/flora`, { recursive: true });
fs.cpSync(path.join(path.dirname(require.resolve('@dgreenheck/ez-tree')), '../src/lib/assets'), `${here}/.src`, { recursive: true });
const srv = await createServer({ root: city, cacheDir: '/tmp/flora-vite', server: { port: 5199 }, logLevel: 'error', optimizeDeps: { include: ['@dgreenheck/ez-tree'] } }); await srv.listen();
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('console', (m) => m.type() === 'error' && console.log('page:', m.text())); p.on('pageerror', (e) => console.log('page error:', e.message));
await p.goto('http://localhost:5199/tools/flora/index.html'); await p.waitForFunction('window.ready', null, { timeout: 120000 });
const save = (f, d) => fs.writeFileSync(`${out}/${f}`, Buffer.from(d.split(',').pop(), 'base64'));
const shot = async (f, names, o) => save(f, await p.evaluate(([n, x]) => studio(n, x), [names, o || {}]));
save('spray.png', await p.evaluate('api.spray()')); save('sheet.png', await p.evaluate('api.sheet()'));
const raw = [];
for (const n of await p.evaluate('api.trees')) { console.log(n, JSON.stringify(await p.evaluate((x) => api.tree(x), n))); save(`${n}.raw.glb`, await p.evaluate('api.glb()')); raw.push(n); }
console.log(JSON.stringify(await p.evaluate('api.flowers()'))); save('flowers.raw.glb', await p.evaluate('api.glb()')); raw.push('flowers');
save('cards.png', await p.evaluate('api.cards()')); save('heads.png', await p.evaluate('api.heads()'));
if (look) for (const n of raw.slice(0, -1)) await shot(`${n}.jpg`, [n], { w: 800, h: 900, dist: 13, ty: 3.3 });
if (look) await shot('lo.jpg', raw.slice(0, -1).map((n) => n + '_lo'), { gap: 6, dist: 34, ty: 3, w: 1800, h: 600 });
if (look) for (const [i, g] of [['hydrangea', 'hydrangea_pink', 'rose'], ['rose_red', 'rose_white', 'tulip'], ['peony', 'lavender', 'cosmos']].entries()) await shot(`flowers${i + 1}.jpg`, g, { gap: 1.05, dist: 3.4, ty: 0.3, ey: 1.3, w: 1800, h: 800, fov: 28 });
// --seeds=pine:1,2,3 draws a row of the same tree grown from other seeds, to choose from
const sd = (process.argv.find((a) => a.startsWith('--seeds=')) || '').slice(8);
for (const one of sd.split(';').filter(Boolean)) { const [n, l] = one.split(':'), ss = l.split(',').map(Number); for (const s of ss) await p.evaluate(([x, y]) => api.tree(x, y), [n, s]); await shot(`seeds_${n}.jpg`, ss.map((s) => n + s), { gap: 7.5, dist: 26, ty: 3.2, ey: 2, w: 2000, h: 560, fov: 24 }); }
await b.close(); await srv.close();
if (!look) await Promise.all(raw.map((n) => new Promise((ok, no) => execFile('node', [`${here}/pack.mjs`, `${out}/${n}.raw.glb`, `${city}/public/models/flora/${n}.glb`], (e, so) => { console.log(so.split('\n').filter((l) => /KB/.test(l)).join('')); e ? no(e) : ok(); }))));
if (!look) for (const [a, b2] of [['cards', 'flower_cards'], ['heads', 'flower_heads']]) execFileSync('python3', [`${here}/edges.py`, `${out}/${a}.png`, `${city}/public/models/flora/${b2}.webp`, '0', '88'], { stdio: 'inherit' });
fs.rmSync(`${here}/.src`, { recursive: true, force: true });
