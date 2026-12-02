import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const out = process.env.QA_OUTPUT || '/tmp/zillions-pearl-route-readability';
const movies = [
  { name: 'guarded-ford', target: [91.5, 233.5] },
  { name: 'western-portage', target: [89.5, 244.5] },
];
mkdirSync(out, { recursive: true });
const frames = mkdtempSync(join(tmpdir(), 'pearl-move-frames-'));
const server = await startReviewServer();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  for (const { name, target } of movies) {
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(server.url);
    await page.waitForFunction(() => window.__app?.ui);
    await page.evaluate(async () => {
      const app = window.__app;
      app.setFeel({ ...app.feel(), lockMouse: false });
      document.querySelector('#a-offline').click();
      app.ui._customBattle = true;
      app.ui.selectedLevel = 1000003;
      await app.startGame('normal', 'scott');
      app.missionIntro = null;
      app.ui.hideMissionIntro();
      app.game.foundCity(app.map.sites.findIndex(site => site.referenceId === 'played-SW'));
      for (const plot of app.game.plots) {
        if (plot.ruinSection || plot.kind === 'tower') app.game._construct(plot, true);
      }
      for (let i = 0; i < 5; i++) app.game._spawnUnit('ranger', 77, 223);
      app.game.setStance('guard');
      const squad = app.game.units.filter(unit => !unit.hero);
      [app.myHero(), ...squad].forEach((unit, i) => {
        unit.x = 77 + (i % 2) * .6;
        unit.z = 223 + (i >> 1) * .4;
      });
      app.__proofSquad = squad;
      app.__proofOrders = [];
      const issue = app.issue.bind(app);
      app.issue = command => { app.__proofOrders.push(command); issue(command); };
      app._selectUnits(squad.map(unit => unit.id));
      app._recenter = false;
      app._cameraPinned = false;
      app.camYaw = -.26;
      app.camDist = app._camDistTarget = 38;
      app.paused = true;
      app.renderer.setAnimationLoop(null);
    });
    const folder = join(frames, name);
    mkdirSync(folder);
    const gates = [Infinity, Infinity, Infinity];
    let holdCount = 0;
    for (let frame = 0; frame < 60; frame++) {
      const result = await page.evaluate(({ frame, target }) => {
        const app = window.__app;
        const squad = app.__proofSquad;
        if (frame === 4) app._issueWorldOrder('move', { x: target[0], z: target[1] });
        const proximity = [Infinity, Infinity, Infinity];
        if (frame >= 4) {
          for (let tick = 0; tick < 5; tick++) {
            app.game.update(1 / 30);
            for (const unit of squad) {
              [[79.5, 223.5], [90.5, 228.5], [109.5, 230.5]].forEach(([x, z], i) => {
                const distance = Math.hypot(unit.x - x, unit.z - z);
                proximity[i] = Math.min(proximity[i], distance);
              });
            }
          }
        }
        const x = squad.reduce((sum, unit) => sum + unit.x, 0) / squad.length;
        const z = squad.reduce((sum, unit) => sum + unit.z, 0) / squad.length;
        app.focus.set(x + 2, 0, z + 1.5);
        app.frame();
        return {
          image: app.renderer.domElement.toDataURL('image/jpeg', .85).split(',')[1],
          proximity, orders: app.__proofOrders.length,
          settled: squad.filter(unit => unit.holdOrder && Math.hypot(unit.x - target[0], unit.z - target[1]) < 3).length,
        };
      }, { frame, target });
      writeFileSync(join(folder, `${String(frame).padStart(3, '0')}.jpg`), Buffer.from(result.image, 'base64'));
      if (frame >= 4) assert.equal(result.orders, 1);
      result.proximity.forEach((distance, index) => { gates[index] = Math.min(gates[index], distance); });
      holdCount = result.settled === 5 ? holdCount + 1 : 0;
      if (holdCount === 12) break;
    }
    assert.equal(holdCount, 12, `${name} delivered all five troops`);
    if (name === 'guarded-ford') assert.ok(gates[0] < .65 && gates[1] < .65, JSON.stringify(gates));
    else assert.ok(gates.every(distance => distance > 1.5), JSON.stringify(gates));
    assert.deepEqual(errors, []);
    const cmd = spawnSync('ffmpeg', [
      '-loglevel', 'error', '-y', '-framerate', '6', '-i', join(folder, '%03d.jpg'),
      '-vf', 'scale=960:600', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(out, `${name}.mp4`),
    ], { encoding: 'utf8' });
    assert.equal(cmd.status, 0, cmd.stderr);
    console.log(name, 'one order, five troops held', gates);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
  rmSync(frames, { recursive: true, force: true });
}
