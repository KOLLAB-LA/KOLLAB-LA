// Films the short preview of each village that is not open yet: public/soon/<id>.mp4, <id>.webp and <id>-s.webp.
// Run from city/ after a village changes:
//   npx vite build && npx vite preview --port 5201     (in one window)
//   node tools/soon/film.mjs hongdae                   (in another; hongdae, euljiro, cheongdam or jeju)
// Needs Playwright with Chromium, and ffmpeg. Every frame is rendered one by one, so the film is smooth on a slow computer.
// The village signs use NanumSquare from the web, so film on a connection that reaches hangeul.pstatic.net.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

// Two slow camera moves per village: [from, to, look-at from, look-at to, lens angle]
const SHOTS = {
 hongdae: [[[2.0,2.4,14],[2.6,2.5,12.4],[1.5,3.3,0],[1.6,3.4,0],46],[[-9.6,6.0,3.4],[-6.6,6.6,1.2],[6.5,6.1,-14],[8.5,6.3,-14],44]],
 euljiro: [[[-8.6,2.3,14.6],[-6.9,2.5,12.2],[-6.9,3.6,-8],[-6.6,3.7,-8],42],[[9.8,2.3,9.4],[7.4,2.5,8.4],[4.6,2.7,0],[4.4,2.8,0],44]],
 cheongdam: [[[-3.4,13.2,21],[1.2,11.6,18.6],[0,3.2,-10],[0,3.4,-10],42],[[3.5,2.4,8.4],[2.2,2.6,7.4],[0,4.7,-8],[-0.4,4.8,-8],46]],
 jeju: [[[-12.4,3.1,7.2],[-10.2,2.9,6.0],[6,2.5,-10],[7.5,2.5,-10],44],[[5.8,2.3,4.6],[8.0,2.5,3.2],[17,2.9,-10],[18.4,2.9,-10],46]],
};
const FPS = 24, N = 108, FADE = 0.5; // 4.5 s per move, joined and looped with half-second fades: an 8 s loop
const id = process.argv[2], site = process.env.SITE || 'http://localhost:5201';
if (!SHOTS[id]) throw new Error('Which village? ' + Object.keys(SHOTS).join(', '));
const tmp = fs.mkdtempSync('/tmp/soon-'), out = new URL('../../public/soon/', import.meta.url).pathname;
const mix = (a, b, k) => a.map((q, i) => q + (b[i] - q) * k);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(`${site}/?village=${id}&review=1&preview=open&sky=day&intro=99999999`);
await page.waitForFunction(() => window.__kc && window.__kc.gate());
await page.evaluate(async () => {
  __kc.pause();
  await Promise.all([400, 700, 800, 900].map((w) => document.fonts.load(`${w} 40px NanumSquare`, 'A가')));
  await document.fonts.load('40px "Instrument Serif"');
  await __kc.enterNow();
});
await page.waitForTimeout(12000); // models and textures
const hold = id === 'hongdae';
await page.evaluate((hold) => {
  const v = __kc.village(); __kc.pause(); v.scene.remove(__kc.me()); __kc.setSky('day', true);
  // Hongdae's stage: let the opening sparks die down, then hold its screen on the village name (it also shows show times)
  if (hold) for (let i = 0; i < 330; i++) v.update(0.05, 1);
  window.shoot = (pos, at, fov, t, dt) => {
    __kc.step(dt, t); const c = v.camera;
    c.fov = fov; c.position.set(...pos); c.lookAt(...at); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    v.scene.fog.near = 45; v.scene.fog.far = 170; __kc.render();
    return document.getElementById('view').toDataURL('image/jpeg', 0.93);
  };
}, hold);
for (const [s, [a, b, la, lb, fov]] of SHOTS[id].entries()) for (let i = 0; i < N; i++) {
  const k = i / (N - 1), jpg = await page.evaluate((x) => window.shoot(...x), [mix(a, b, k), mix(la, lb, k), fov, 2 + i / FPS, hold ? 1e-5 : 1 / FPS]);
  fs.writeFileSync(`${tmp}/${s}-${String(i).padStart(4, '0')}.jpg`, Buffer.from(jpg.split(',')[1], 'base64'));
}
await browser.close();
join(tmp, out, id);

function join(from, to, name) {
  fs.mkdirSync(to, { recursive: true });
  const len = N / FPS, ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
  // move 1 fades into move 2, and the end of move 2 fades back into the start of move 1, so the loop has no jump
  const graph = `[0:v]settb=1/${FPS},split[a][a2];[1:v]settb=1/${FPS}[b];[a][b]xfade=duration=${FADE}:offset=${len - FADE}[ab];`
    + `[a2]trim=0:${FADE},setpts=PTS-STARTPTS[h];[ab][h]xfade=duration=${FADE}:offset=${2 * len - 2 * FADE},trim=${FADE}:${2 * len - FADE},setpts=PTS-STARTPTS,format=yuv420p[v]`;
  ff('-framerate', FPS, '-i', `${from}/0-%04d.jpg`, '-framerate', FPS, '-i', `${from}/1-%04d.jpg`, '-filter_complex', graph, '-map', '[v]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-movflags', '+faststart', '-an', `${to}/${name}.mp4`);
  ff('-i', `${to}/${name}.mp4`, '-frames:v', '1', '-quality', '82', `${to}/${name}.webp`);
  ff('-i', `${to}/${name}.webp`, '-vf', 'scale=320:200', '-quality', '80', `${to}/${name}-s.webp`);
}
