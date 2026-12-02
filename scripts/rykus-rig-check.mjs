// Local renderer regression for both Rykus LODs.
// CHROME_PATH=/usr/bin/chromium node scripts/rykus-rig-check.mjs
// Uses an isolated Cinder match. The target and clock are fixtures, while
// real shot, projectile, impact, and movement-cancel code drive the bone poses.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startReviewServer } from './playability-static-server.mjs';

const server = await startReviewServer();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  for (const quality of ['medium', 'low']) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    const requests = new Set();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' && /WebGL|THREE\.WebGL/.test(message.text())) errors.push(message.text());
    });
    page.on('request', request => requests.add(new URL(request.url()).pathname));
    await page.goto(server.url + '/?assetBase=&quality=' + quality);
    await page.waitForFunction(() => window.__app?.ui);
    const shot = await page.evaluate(async () => {
      const app = window.__app;
      const { Vector3 } = await import('/vendor/three.module.js');
      const { updateHeroAttack, tickHeroProjectiles } = await import('/src/hero-attacks.js');
      app.ui.selectedLevel = 3;
      app.ui.selectedMode = 'campaign';
      app._skipMissionIntro = true;
      app._forcedSeed = 43;
      await app.startGame('normal', 'sniper');
      const { game } = app;
      const hero = app.myHero();
      game.foundCity(0, 0);
      app.paused = true;
      game.events.length = 0;
      const target = game._spawnZombie('walker', hero.x + 5, hero.z, false);
      target.hp = target.maxHp = 1000;
      hero.target = target;
      hero.facing = Math.atan2(target.x - hero.x, target.z - hero.z);
      hero.cooldown = 0;
      app._cameraPinned = false;
      app._recenter = false;
      app.camDist = app._camDistTarget = 12;
      app.focus.set(hero.x + 1, app.map.groundY(hero.x, hero.z), hero.z);
      const draw = (time = 0) => app._syncUnits(time);
      draw();
      const model = app.unitMeshes.get(hero.id).mesh;
      const limbs = model.userData.limbs;
      const parts = [];
      model.traverse(part => { if (part.isSkinnedMesh) parts.push(part); });
      if (!parts.length) throw new Error('Rykus model has no skinned parts');
      const skeleton = parts[0].skeleton;
      const arm = model.getObjectByName('arm_r_mesh');
      const vertexIndex = (arm.geometry.getAttribute('position').count / 2) | 0;
      const vertex = () => arm.getVertexPosition(vertexIndex, new Vector3()).applyMatrix4(arm.matrixWorld);
      model.updateMatrixWorld(true);
      const restVertex = vertex();
      const unboundVertex = new Vector3().fromBufferAttribute(arm.geometry.getAttribute('position'), vertexIndex)
        .applyMatrix4(arm.matrixWorld);
      const bindError = restVertex.distanceTo(unboundVertex);

      updateHeroAttack(game, hero, 0.01, 1);
      const windup = hero.attack.duration;
      updateHeroAttack(game, hero, windup * 0.85, 1);
      draw();
      model.updateMatrixWorld(true);
      const aimPitch = limbs.armR.rotation.x;
      const aimMotion = restVertex.distanceTo(vertex());
      const authoredMuzzle = model.userData.rykusMuzzle.getWorldPosition(new Vector3());
      updateHeroAttack(game, hero, windup * 0.15, 1);
      const release = game.events.find(event => event.type === 'herorelease' && event.fromId === hero.id);
      app._consumeEvents();
      const trace = app.projectiles.find(shot => shot.sourceHero === hero.id && shot.serial === release.serial);
      const muzzleDelta = trace.from.distanceTo(authoredMuzzle);
      const healthAtRelease = target.hp;
      draw();
      const recoilPitch = limbs.armR.rotation.x;
      tickHeroProjectiles(game, hero, release.duration);
      const impact = game.events.find(event => event.type === 'heroimpact' && event.fromId === hero.id);
      const healthAfter = target.hp;

      hero.moving = true;
      updateHeroAttack(game, hero, 0.016, 1);
      draw((Math.PI / 2 - hero.id) / 10);
      const runPitch = limbs.legL.rotation.x;
      const strideSymmetry = limbs.legL.rotation.x + limbs.legR.rotation.x;
      app.frame();
      return {
        parts: parts.length, bones: skeleton.bones.map(bone => bone.name),
        sharedSkeleton: parts.every(part => part.skeleton === skeleton),
        bindError, aimPitch, aimMotion, recoilPitch, muzzleDelta, hasImpact: !!impact,
        healthAtRelease, healthAfter, runPitch, strideSymmetry,
      };
    });
    assert.ok(requests.has('/assets/art-marines/hero_sniper' + (quality === 'low' ? '_lod1' : '') + '.glb'), quality);
    assert.equal(shot.parts, 6, quality);
    assert.deepEqual(shot.bones, ['body', 'leg_l', 'leg_r', 'arm_l', 'arm_r', 'weapon'], quality);
    assert.ok(shot.sharedSkeleton && shot.bindError < 1e-5, JSON.stringify(shot));
    assert.ok(shot.aimPitch < -0.12 && shot.aimMotion > 0.05, JSON.stringify(shot));
    assert.ok(shot.recoilPitch > 0.16 && shot.muzzleDelta < 0.06, JSON.stringify(shot));
    assert.equal(shot.healthAtRelease, 1000, quality);
    assert.ok(shot.hasImpact && shot.healthAfter < shot.healthAtRelease, JSON.stringify(shot));
    assert.ok(shot.runPitch > 0.45 && Math.abs(shot.strideSymmetry) < 0.01, JSON.stringify(shot));
    assert.deepEqual(errors, []);
    console.log('Rykus ' + quality + ' LOD', shot);
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
