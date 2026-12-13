// Exercise real orders, upgrades and casts. Rebuild from disk-format snapshots
// after each room, then verify the entire run from its uninterrupted input log.
import assert from 'node:assert/strict';
import { levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { abilityCooldown, heroAbilityEntries, heroAbilityUnlocked } from '../src/hero-abilities.js';
import { stateHash } from '../src/lockstep-hash.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';
import { TerrainField } from '../src/terrain.js';

function chooseRewards(game, brutal) {
  const options = game.blessingOffers?.[0];
  if (options?.length) {
    const order = ['fangs', 'trigger', 'execution', 'ichor', 'frenzy', 'bulwark', 'rampart', 'focus', 'longsight', 'beacon'];
    const pick = brutal && order.find(name => options.includes('blessing_' + name));
    game.exec({ t: 'blessing', i: Math.max(0, options.indexOf('blessing_' + pick)), p: 0 });
  }
  const hero = game.hero;
  if (!brutal || hero.dead || !hero.skillPoints) return;
  const available = game.heroUpgradeChoices(hero).filter(c => c.rank < c.max && hero.level >= (c.requiredLevel || 1));
  const key = ['passive2', 'aura', 'ult', 'passive1'].find(k => available.some(c => c.key === k));
  if (key) game.exec({ t: 'heroUpgrade', key, p: 0 });
}

function castNearby(game) {
  const h = game.hero;
  const enemies = game.zombies.filter(z => !z.dead && z.hp > 0)
    .map(z => ({ z, d: Math.hypot(h.x - z.x, h.z - z.z) }))
    .filter(item => item.d < 10).sort((a, b) => a.d - b.d);
  if (!enemies.length) return;
  const { z, d } = enemies[0];
  for (const { ability: a, slot } of heroAbilityEntries(h.def)) {
    if (!a || a.passive || !heroAbilityUnlocked(h, slot) || abilityCooldown(h, slot) > 0 || a.channel) continue;
    if ((!a.target && d > 4.5) || (a.range && d > a.range)) continue;
    if (a.target === 'point' && enemies.length < 2 && !z.boss) continue;
    const command = { t: 'cast', slot, p: 0 };
    if (a.target === 'enemy') command.id = z.id;
    if (a.target === 'point') Object.assign(command, { x: z.x, z: z.z });
    game.exec(command);
    if (abilityCooldown(h, slot) > 0) break;
  }
}

function checkTrial(id, difficulty) {
  const level = levelById(id);
  const map = () => new TerrainField(level.seed, level.theme, level);
  let game = new Game(map(), difficulty, 'axe', null, id, 'labyrinth', { rngSeed: 13000 + id, soloTrial: true });
  game.inputLog = [];
  const route = [1, 2, 3, 5];
  let step = -1, dead = false, restores = 0;
  for (let i = 0; i < 600 / SIM_DT && !game.over; ++i) {
    chooseRewards(game, difficulty === 'brutal');
    const cleared = game.nests[route[step]]?.alive === false;
    if (!game.hero.dead && (step < 0 || cleared || dead)) {
      if (cleared && step < route.length - 1) {
        const snapshot = JSON.parse(JSON.stringify(game.snapshot()));
        const restored = new Game(map(), difficulty, 'axe', snapshot, id, 'labyrinth');
        assert.equal(restored.soloTrial, true);
        assert.equal(stateHash(restored), stateHash(game), 'restore after room ' + (step + 1));
        restored.inputLog = game.inputLog;
        game = restored;
        restores++;
      }
      if (step < 0 || cleared) step++;
      const target = game.nests[route[step]] || game.map.labyrinthLayout.boss;
      game.exec({ t: 'horder', p: 0, k: 'attack', x: target.x, z: target.z });
    }
    dead = game.hero.dead;
    if (!dead && i % 30 === 0) castNearby(game);
    game.update(SIM_DT);
  }
  assert.equal(game.won, true, id + ' ' + difficulty);
  assert.equal(game.stats.nests, 4);
  assert.equal(restores, 3);
  assert.equal(replayShare(buildShareReplay(game)).status, 'verified');
  console.log(level.name, difficulty, Math.round(game.time) + 's', restores, 'restores and replay verified');
}

for (const id of [9001, 9002, 9003]) checkTrial(id, 'normal');
checkTrial(9003, 'brutal');
