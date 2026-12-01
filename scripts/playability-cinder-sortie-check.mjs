// Local Chromium check for Cinder's Airfield, strike sortie, and release art.
// CHROME_PATH=/usr/bin/chromium node scripts/playability-cinder-sortie-check.mjs
// Set QA_OUTPUT to an optional screenshot path.
//
// Starts the real campaign renderer, then fixtures the founding site, gold,
// hero camera, and nearby scouted enemies. Purchases use the real raise command.
// Construction and flight ticks are advanced directly to isolate the sortie
// path from campaign opening balance, ordinary hives, and player travel.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1400, height: 850 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => { window.ZILLIONS_ASSET_BASE = location.origin; });
  await page.goto(server.url + '/?quality=medium', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__app?.ui);

  const evidence = await page.evaluate(async () => {
    const app = window.__app;
    const { SIM_DT } = await import('/src/config.js');
    app.ui.selectedLevel = 3;
    app.ui.selectedMode = 'campaign';
    app._forcedSeed = 43;
    app._skipMissionIntro = true;
    await app.startGame('normal', 'scott');
    const game = app.game;
    game.foundCity(0, 0);
    app.paused = true;
    game.gold = 250;
    const field = game.plots.find(plot => plot.kind === 'airfield');
    if (!field) throw new Error('Cinder Airfield is missing');

    const stages = [];
    for (let tier = 1; tier <= 3; tier++) {
      const [offer] = game.plotOffers(field);
      const before = game.gold;
      game.exec({ t: 'raise', id: field.id, p: 0 });
      if (game.gold !== before - offer.cost) throw new Error('Airfield payment did not apply');
      game._updatePlots(offer.time + SIM_DT);
      stages.push(field.tier);
      if (field.tier !== tier) throw new Error('Airfield failed to reach tier ' + tier);
    }

    game.zombies = [];
    for (const nest of game.nests) nest.alive = false;
    const scout = game._spawnUnit('scout_jeep', field.cx + 20, field.cz);
    const targets = [-1, 0, 1].map(dz => game._spawnZombie('brute', scout.x + 6, scout.z + dz, true));
    game.exec({ t: 'stance', s: 'attack' });
    scout.targetGi = 0;
    game._muster(field, game.tierDef(field, field.tier));
    const plane = game.units.find(unit => unit.key === 'strike_plane');
    if (!plane) throw new Error('Push Lanes did not launch a strike plane');

    const hero = app.myHero();
    hero.x = scout.x + 1;
    hero.z = scout.z + 1;
    const [tx, tz] = plane.sortieTarget;
    app.focus.set(tx, app.map.groundY(tx, tz), tz);
    app.camDist = app._camDistTarget = 22;
    app._cameraPinned = true;
    app._recenter = false;
    for (let tick = 0; plane.sortiePhase === 'approach' && tick < 150; tick++) {
      game._updateSortie(plane, SIM_DT);
      app._syncUnits(tick * SIM_DT, SIM_DT);
    }

    const releases = game.events.filter(event => event.fromId === plane.id && event.type === 'shot');
    app._consumeEvents();
    const projectile = app.projectiles.find(record => record.spec.kind === 'strike_plane');
    app._syncBuildings();
    const airfield = Array.from(app.buildingMeshes.values()).find(record => record.b.kind === 'airfield');
    app.frame();
    if (!projectile || !airfield) throw new Error('Sortie projectile or Airfield art is missing');
    return {
      stages, phase: plane.sortiePhase, releaseCount: releases.length,
      launchHeight: projectile.from.y - projectile.to.y,
      hitRadius: projectile.impact.radius, simulationRadius: plane.def.splash,
      damaged: targets.map(unit => unit.hp < unit.maxHp), building: airfield.mesh.name,
    };
  });

  if (process.env.QA_OUTPUT) await page.screenshot({ path: process.env.QA_OUTPUT });
  assert.deepEqual(errors, []);
  assert.deepEqual(evidence.stages, [1, 2, 3]);
  assert.equal(evidence.phase, 'egress');
  assert.equal(evidence.releaseCount, 1);
  assert.ok(evidence.launchHeight > 3);
  assert.equal(evidence.hitRadius, evidence.simulationRadius);
  assert.deepEqual(evidence.damaged, [true, true, true]);
  assert.equal(evidence.building, 'airfield');
  console.log('Cinder Airfield purchased and rendered all three tiers. Scouted sortie released once and entered egress.', evidence);
} finally {
  await browser?.close();
  await server.close();
}
