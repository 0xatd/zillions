import assert from 'node:assert/strict';

// This fixture installs the same isolated target on both peers when the
// synchronized hold order arrives. Subsequent casts and movement go through
// the regular co-op command queue.
export async function verifyCoopHeroCombat(host, guest) {
  const pages = [host.page, guest.page];
  await Promise.all(pages.map(page => page.evaluate(() => {
    const app = window.__app;
    const game = app.game;
    const fixture = window.__heroCombatCase = { targetId: null, events: [] };
    const exec = game.exec.bind(game);
    const emit = game.emit.bind(game);
    game.exec = command => {
      exec(command);
      if (fixture.targetId !== null || command.t !== 'hhalt' || command.k !== 'hold' || command.p !== 0) return;
      const hero = game.heroes[0];
      for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, -3]]) {
        const x = hero.x + dx, z = hero.z + dz;
        if (!game._safeTile(x, z)) continue;
        const target = game._spawnZombie('walker', x, z, false);
        target.hp = target.maxHp = 10000;
        target.stunT = 8;
        hero.cooldown = 0;
        fixture.targetId = target.id;
        break;
      }
    };
    game.emit = event => {
      if (event.fromId === game.heroes[0].id && ['herorelease', 'heroimpact', 'shot'].includes(event.type)) {
        fixture.events.push({ type: event.type, targetId: event.targetId, serial: event.serial, x: event.tx, z: event.tz,
          damage: event.damage, ability: event.abilityKey, step: game.steps });
      }
      emit(event);
    };
  })));
  await host.page.evaluate(() => window.__app.issue({ t: 'hhalt', k: 'hold', p: 0 }));
  await Promise.all(pages.map(page => page.waitForFunction(() => {
    const { targetId, events } = window.__heroCombatCase;
    const target = window.__app.game.zombies.find(enemy => enemy.id === targetId);
    return target && events.some(event => event.type === 'herorelease' && event.targetId === targetId)
      && events.some(event => event.type === 'heroimpact' && event.targetId === targetId);
  }, null, { timeout: 20000 })));
  await host.page.evaluate(() => window.__app.issue({ t: 'cast', p: 0, slot: 2, id: window.__heroCombatCase.targetId }));
  await Promise.all(pages.map(page => page.waitForFunction(() => {
    return window.__app.game.heroes[0].spells?.effects?.some(effect => effect.key === 'assassinate' && effect.delay > 0);
  }, null, { timeout: 10000 })));
  await host.page.evaluate(() => {
    const app = window.__app, game = app.game, hero = game.heroes[0];
    const target = game.zombies.find(enemy => enemy.id === window.__heroCombatCase.targetId);
    const dx = target.x - hero.x, dz = target.z - hero.z;
    const distance = Math.hypot(dx, dz);
    app.issue({ t: 'horder', k: 'move', p: 0, x: hero.x + dx / distance, z: hero.z + dz / distance });
  });
  const read = async page => {
    await page.waitForFunction(() => {
      const hero = window.__app.game.heroes[0];
      return !hero.spells.effects.some(effect => effect.key === 'assassinate');
    }, null, { timeout: 10000 });
    return page.evaluate(() => {
      const { targetId, events } = window.__heroCombatCase;
      const release = events.find(event => event.type === 'herorelease' && event.targetId === targetId);
      const impact = events.find(event => event.type === 'heroimpact' && event.targetId === targetId && event.serial === release.serial);
      return { targetId, release, impact, railShots: events.filter(event => event.ability === 'assassinate').length };
    });
  };
  const [hostCombat, guestCombat] = await Promise.all(pages.map(read));
  assert.deepEqual(guestCombat, hostCombat);
  assert.ok(hostCombat.impact.damage > 0 && hostCombat.impact.step > hostCombat.release.step);
  assert.equal(hostCombat.railShots, 0);
  return hostCombat;
}
