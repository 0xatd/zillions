// Run with node scripts/crown-style-review.mjs. Set CROWN_STYLE_OUT to a PNG path.
// Keep both game captures at native CSS pixels. Only the model stage has its own camera.
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const path = resolve(process.env.CROWN_STYLE_OUT || join(tmpdir(), 'crown-style-review-' + Date.now() + '.png'));

async function capture(page, hold) {
  await page.click('[data-do="start"]');
  await page.click('.story-film .cut');
  if (hold) await page.click('.rc-intro button');
  await page.waitForSelector(hold ? '.rc-keep' : '.rc-ally');
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll('.rc-tile img')].map(img => img.decode()));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  return 'data:image/png;base64,' + (await page.screenshot()).toString('base64');
}

// Only the temporary Playwright profile gets this fixture. Enter the Lockup
// through its normal briefing, without waiting for an entire siege.
async function prepareLockup() {
  const { newRun, library, missionSetup, record, proceed } = await import('/src/crown/journey.js');
  const { createBattle } = await import('/src/crown/sim.js');
  const run = newRun(0);
  const siege = createBattle(...missionSetup(run));
  siege.outcome = 'won';
  library(() => localStorage).save(1, proceed(record(run, siege)));
}

async function reviewSheet([hold, delve]) {
  const T = await import('three');
  const { company } = await import('/src/crown/scene-company.js');
  const { finishes } = await import('/src/crown/scene-paint.js');
  const { companions, frame } = await import('/src/crown/chronicle.js');
  const story = frame('gate', 1);
  const sources = ['assets/crown/cover.webp', story.file, 'assets/crown/faces.webp', hold, delve];
  const [cover, book, faces, gate, cells] = await Promise.all(sources.map(async src => {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  }));

  // Two 1280px columns, a 24px gutter and room for captions above each row.
  const left = 24, right = 1328;
  const art = 66, models = art + 384 + 66, fields = models + 384 + 66;
  const sheet = document.createElement('canvas');
  sheet.width = right + 1280 + 24;
  sheet.height = fields + 720 + 24;
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = '#101329';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  await document.fonts.load('700 28px Rajdhani');
  ctx.font = '700 28px Rajdhani';
  ctx.fillStyle = '#ffdc76';
  const label = (text, x, y) => ctx.fillText(text, x, y - 16);

  label('The Last Door  /  Cover', left, art);
  ctx.drawImage(cover, left, art, 680, 384);
  label('Story  /  The River Gate', 728, art);
  const grid = story.grid;
  const w = book.width / grid, h = book.height / grid;
  const height = 576*h/w;
  ctx.drawImage(book, (book.width-w)*story.x/100, (book.height-h)*story.y/100,
    w, h, 728, art+(384-height)/2, 576, height);
  label('Hero portraits', right, art);
  const keys = ['sniper', 'turtle', 'danny', 'vesper'];
  const size = faces.width / 2;
  for (const [i, key] of keys.entries()) {
    const x = right + 324 * i;
    ctx.drawImage(faces, i % 2 * size, Math.floor(i / 2) * size, size, size, x, art, 308, 308);
    label(companions[key]?.name || 'Fen', x, 434);
  }

  // Match the live actor rigs and finishes. Re-render the exact same pose
  // without lighting, textures or bright effects to expose the outline.
  const scene = new T.Scene();
  const units = keys.map((key, i) => ({
    key, kind:i ? 'companion' : 'hero', id:i+1, hp:100, side:0,
    x:(i-1.5)*4.4, z:0, facing:key === 'vesper' ? -.13 : .18, moving:false, attack:-10,
  }));
  const cast = company(scene);
  cast.update({units, hero:units[0], time:.77, mission:{kind:'hold',id:1}}, 1/60, false, () => true);
  finishes(scene).update();
  const sun = new T.DirectionalLight(0xffe2ad, 1.89);
  sun.position.set(-5, 8, 4);
  const rim = new T.DirectionalLight(0x95d7ff, 1.72);
  rim.position.set(3, 3, -5);
  scene.add(sun, rim, new T.HemisphereLight(0xfff8eb, 0x8b6970, 1.22));
  const camera = new T.OrthographicCamera(-8.8, 8.8, 2.64, -2.64, .1, 90);
  camera.position.set(0, 9, 30);
  camera.lookAt(0, 1.8, 0);
  const renderer = new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(2);
  renderer.setSize(1280, 384);
  const black = new T.MeshBasicMaterial({color:0});
  for (const flat of [false, true]) {
    const x = flat ? right : left;
    label(flat ? 'Silhouettes' : 'Shaded models', x, models);
    scene.overrideMaterial = flat ? black : null;
    scene.background = new T.Color(flat ? 0xf4efdf : 0x263449);
    renderer.render(scene, camera);
    if (!renderer.info.render.triangles || renderer.getContext().getError()) throw Error('Failed to render the cast');
    ctx.drawImage(renderer.domElement, x, models, 1280, 384);
  }
  black.dispose();
  renderer.dispose();

  label('The River Gate  /  Default camera', left, fields);
  ctx.drawImage(gate, left, fields);
  label('The Lockup  /  Default camera', right, fields);
  ctx.drawImage(cells, right, fields);
  return sheet.toDataURL().split(',')[1];
}

const server = await startReviewServer();
let browser;
try {
  browser = await chromium.launch({
    executablePath:process.env.CHROME_PATH || undefined,
    args: process.env.CI ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=gl', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({viewport:{width:1280, height:720}, deviceScaleFactor:1});
  const errors = new Set();
  page.on('pageerror', e => errors.add(e.message));
  page.on('console', m => {
    if (m.type() === 'error' || /GL_INVALID|shader error/i.test(m.text())) errors.add(m.text());
  });
  page.on('response', r => { if (r.status() >= 400) errors.add(r.status() + ' ' + r.url()); });

  await page.goto(server.url + '/crown.html');
  const hold = await capture(page, true);
  await page.evaluate(prepareLockup);
  await page.reload();
  const dungeon = await capture(page, false);
  await page.reload();
  const png = await page.evaluate(reviewSheet, [hold, dungeon]);
  if (errors.size) throw Error([...errors].join('\n'));
  await mkdir(dirname(path), {recursive:true});
  await writeFile(path, Buffer.from(png, 'base64'));
  console.log(path);
} finally {
  await browser?.close();
  await server.close();
}
