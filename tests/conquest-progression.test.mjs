import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, HEROES, levelById, xpForLevel, SIM_DT } from '../src/config.js';
import { advanceConquest, atHomeKeep, keepHealRate, keepHealWait, CAPTURE_SECONDS } from '../src/conquest.js';
import { stateHash } from '../src/lockstep-hash.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { heroAbilityEntries, heroAbilityUnlocked, abilityRequiredLevel, abilityCooldown } from '../src/hero-abilities.js';
import { spellManaCost, spellRank, spellState } from '../src/hero-spells.js';
import { spellStateForBar } from '../src/spell-bar.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function arena(key, snapshot = null) {
  const g = new Game(map, 'normal', [key, 'aaron', 'sven', 'turtle'], snapshot,
    level.id, 'campaign', { rngSeed: 42842 });
  if (!snapshot) {
    Object.assign(g.hero, { x: 30, z: 40 });
    Object.assign(g.heroes[2], { x: 32, z: 40 });
    spellState(g.hero);
    g.events = [];
  }
  return g;
}

test('every captain learns a second action by level 2 and a finisher at level 4 on the fourth key', () => {
  for (const [key, base] of Object.entries(HEROES)) {
    const before = structuredClone(base);
    const game = arena(key);
    const hero = game.hero;
    const entries = heroAbilityEntries(hero.def);
    const active = entries.filter(({ ability }) => !ability.passive);
    const fourActive = ['alexander', 'tiger', 'aaron'].includes(key);
    assert.equal(hero.def.ability, hero.def.abilities[0], key);
    assert.equal(entries.length, 4, key);
    assert.equal(active.length, fourActive ? 4 : 3, key);
    assert.deepEqual(active.map(({ ability }) => abilityRequiredLevel(ability)),
      fourActive ? [1, 1, 2, 4] : [1, 2, 4], key);
    if (base.abilities) {
      const order = ['lina','axe','sven','tynor','draco'].includes(key)
        ? [0, 1, 3, 2] : heroAbilityEntries(base).map(e => e.slot);
      assert.deepEqual(entries.map(e => e.slot), order, key);
    }
    const finish = active.at(-1);
    assert.equal(finish.position,3,key);
    for (let lvl = 1; lvl <= 4; lvl++) {
      const ready = active.filter(e => heroAbilityUnlocked(hero, e.slot));
      assert.equal(ready.length, (fourActive ? 1 : 0) + (lvl < 2 ? 1 : lvl < 4 ? 2 : 3), key);
      for (const entry of active) {
        const bar = spellStateForBar(hero, entry);
        const unlocked = ready.includes(entry);
        assert.equal(bar.state, unlocked ? 'ready' : 'locked', key);
        if (unlocked) continue;
        const { x, z, id } = game.heroes[2];
        game.exec({ t:'cast', p:0, slot:entry.slot, x, z, id });
        assert.equal(abilityCooldown(hero, entry.slot), 0, key);
        assert.equal(hero.spells.mana, hero.def.mana || 0, key);
        assert.equal(game.events.some(e => e.type === 'cast'), false, key);
      }
      if (lvl < 4) game.addXp(hero, xpForLevel(lvl));
    }
    const { x, z, id } = game.heroes[2];
    game.exec({ t:'cast', p:0, slot:finish.slot, x, z, id });
    assert.ok(abilityCooldown(hero, finish.slot) > 0, key);
    assert.ok(game.events.some(e => e.type === 'cast' && e.key === finish.ability.key), key);
    assert.deepEqual(base, before, key + ' campaign kit mutated');
  }
});

test('a saved higher rank cannot bypass the level 6 and 8 milestones for a field finisher', () => {
  for (const key of Object.keys(HEROES)) {
    const hero = arena(key).hero;
    const slot = heroAbilityEntries(hero.def).filter(e => !e.ability.passive).at(-1).slot;
    Object.assign(hero.upgrades, { ult: 3, passive2: 3 });
    for (const level of [4, 5, 6, 7, 8]) {
      hero.level = level;
      assert.equal(spellRank(hero, slot), level < 6 ? 0 : level < 8 ? 1 : 2, key);
    }
  }
});

function openPosts() {
  const g = arena('vesper');
  g.zombies = [];
  g.units = g.heroes.slice();
  for (const [i, hero] of g.heroes.entries()) Object.assign(hero, { x:i < 2 ? 15 : 65, z:40 });
  return g;
}
const place = (unit, post, dx = 0, dz = 0) => Object.assign(unit, { x:post.x + dx, z:post.z + dz });

test('a capture pays the visible captains inside the ring once, then a quiet post stops paying', () => {
  for (const side of [0, 1]) {
    const g = openPosts(), site = g.conquest.sites[0];
    const team = g.heroes.slice(side * 2, side * 2 + 2);
    const enemy = g.heroes[2 - side * 2];
    place(team[0], site);
    place(team[1], site, site.radius);
    place(enemy, site);
    enemy.weaveT = 10;
    advanceConquest(g, CAPTURE_SECONDS);
    assert.equal(site.owner, side);
    assert.deepEqual(team.map(u => u.xp), [25, 25]);
    assert.equal(enemy.xp, 0);
    place(team[1], site, 9);
    for (g.steps = 300; g.steps <= 6000; g.steps += 150) advanceConquest(g, SIM_DT);
    assert.deepEqual(team.map(u => u.xp), [25, 25]);
    assert.equal(enemy.xp, 0);
  }
});

const levelFourXp = xpForLevel(1) + xpForLevel(2) + xpForLevel(3);
test('each captain earns capture XP at the level they had before taking the banner', () => {
  for (const seat of [0, 2]) {
    const g = openPosts(), site = g.conquest.sites[1];
    const [claimant, ally] = g.heroes.slice(seat, seat + 2);
    place(claimant, site);
    place(ally, site, site.radius);
    g.addXp(claimant, levelFourXp - 25);
    g.addXp(ally, levelFourXp);
    advanceConquest(g, CAPTURE_SECONDS - SIM_DT);
    assert.equal(site.owner, null);
    const copy = arena('vesper', JSON.parse(JSON.stringify(g.snapshot())));
    for (const game of [g, copy]) {
      advanceConquest(game, SIM_DT);
      assert.equal(game.conquest.sites[1].owner, seat >> 1);
      const team = game.heroes.slice(seat, seat + 2);
      assert.deepEqual(team.map(h => [h.level, h.xp]), [[4, 0], [4, 40]]);
      advanceConquest(game, CAPTURE_SECONDS);
      assert.deepEqual(team.map(h => h.xp), [0, 40]);
    }
    assert.equal(stateHash(g), stateHash(copy));
  }
});

test('field takedowns pay each participant at the right level once per victim cooldown', () => {
  for (const seat of [0, 2]) for (const killerUnlocks of [true, false]) {
    const g = openPosts(), target = g.heroes[seat ^ 2];
    const [killer, helper] = g.heroes.slice(seat, seat + 2);
    g.addXp(killer, killerUnlocks ? levelFourXp - 24 : levelFourXp);
    g.addXp(helper, killerUnlocks ? levelFourXp : levelFourXp - 12);
    g.steps = 776;
    target.heroRewardStep = 777;
    g._damageUnit(target, 2, null, helper);
    const saved = JSON.parse(JSON.stringify(g.snapshot()));
    const copy = arena('vesper', saved);
    const finish = game => {
      game._damageUnit(game.heroes[seat ^ 2], 5000, null, game.heroes[seat]);
      const event = game.events.find(e => e.type === 'heroElimination');
      return [event.xp, ...event.assistXp];
    };
    for (const game of [g, copy]) {
      game.steps++;
      assert.deepEqual(finish(game), killerUnlocks ? [24, 18] : [36, 12]);
      const team = game.heroes.slice(seat, seat + 2);
      assert.deepEqual(team.map(h => h.level), [4, 4]);
      assert.deepEqual(team.map(h => h.xp), killerUnlocks ? [0, 18] : [36, 0]);
      assert.equal(game.heroes[seat ^ 2].heroRewardStep, game.steps + 1800);
    }
    assert.equal(stateHash(g), stateHash(copy));
    const locked = arena('vesper', saved);
    assert.deepEqual(finish(locked), [0, 0]);
    assert.equal(locked.heroes[seat ^ 2].heroRewardStep, 777);
  }
});

test('one skirmish reward covers both approaches, skips the opening and stops at level 4', () => {
  const g = openPosts();
  const [west, ally, east, hidden] = g.heroes;
  const [mid] = g.conquest.sites;
  for (const hero of g.heroes) place(hero, mid, 0, -8.5);
  ally.dead = true;
  hidden.weaveT = 1;
  g.steps = 150;
  advanceConquest(g, SIM_DT);
  assert.deepEqual(g.heroes.map(u => u.xp), [0,0,0,0]);
  g.steps = 300;
  advanceConquest(g, SIM_DT);
  assert.deepEqual(g.heroes.map(u => u.xp), [25,0,25,0]);
  g.steps++;
  advanceConquest(g, SIM_DT);
  assert.deepEqual(g.heroes.map(u => u.xp), [25,0,25,0]);
  g.addXp(west, 425);
  assert.equal(west.level, 4);
  g.steps = 450;
  advanceConquest(g, SIM_DT);
  assert.equal(west.xp, 0);
  assert.equal(east.xp, 50);
  place(east, mid, -15);
  g.steps = 600;
  advanceConquest(g, SIM_DT);
  assert.equal(east.xp, 50);
});

test('post XP covers a guard, claiming a ring and defending against troops but excludes a distant ally', () => {
  for (const kind of ['guard', 'claim', 'defense']) {
    const g = openPosts(), site = g.conquest.sites[0];
    const [hero, ally] = g.heroes;
    if (kind === 'guard') {
      place(hero, site, 8);
      site.guardIds = [g._spawnZombie('walker', site.x, site.z, false).id];
    } else if (kind === 'claim') {
      place(hero, site);
      place(ally, site, 5);
    } else {
      place(hero, site, -10);
      site.owner = 0;
      g._spawnUnit('soldier', site.x + 1, site.z, null, 2);
    }
    g.steps = 300;
    advanceConquest(g, SIM_DT);
    assert.equal(hero.xp, 25, kind);
    assert.equal(ally.xp, 0, kind);
  }
});

test('a save immediately before an XP pulse keeps the clock, unlock and restoration in step', () => {
  const g = arena('iska');
  g.steps = 299;
  g.time = g.steps * SIM_DT;
  g.hero.xp = 55;
  g.hero.spells.mana = 0;
  const copy = arena('iska', JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(stateHash(g), stateHash(copy));
  copy.steps--;
  assert.notEqual(stateHash(g), stateHash(copy));
  copy.steps++;
  for (const match of [g, copy]) {
    match.update(SIM_DT);
    assert.equal(match.hero.level, 2);
    assert.ok(heroAbilityUnlocked(match.hero, 1));
    assert.ok(match.hero.spells.mana >= match.hero.def.mana / 4);
  }
  assert.equal(stateHash(g), stateHash(copy));
});

test('field mana returns on level and revival without cancelling a long cooldown or exceeding capacity', () => {
  const g = arena('sniper');
  const hero = g.hero;
  hero.spells.mana = 0;
  g.addXp(hero, 80);
  assert.equal(hero.spells.mana, 125);
  hero.abilityCds[2] = 20;
  g._damageUnit(hero, 10000, null, g.heroes[2]);
  assert.ok(hero.dead);
  hero.reviveT = 2 * SIM_DT;
  g.update(SIM_DT);
  assert.equal(hero.spells.mana, 125);
  const copy = arena('sniper', JSON.parse(JSON.stringify(g.snapshot())));
  for (const match of [g, copy]) {
    match.update(SIM_DT);
    const h = match.hero;
    assert.ok(!h.dead);
    assert.equal(h.spells.mana, 300);
    assert.ok(abilityCooldown(h, 2) > 19);
    match.addXp(h, 370);
    assert.equal(h.spells.mana, h.def.mana);
  }
  assert.equal(stateHash(g), stateHash(copy));
});

test('the field revival clock gives both teams a short opening and a capped late siege window', () => {
  for (const [level, delay] of [[1,10], [2,12], [4,16], [6,20], [7,21], [20,21]]) {
    const g = arena('torren');
    for (const hero of g.heroes) {
      hero.level = level;
      g._damageUnit(hero, 10000);
      assert.ok(hero.dead);
      assert.equal(hero.reviveT, delay);
    }
  }
});

test('ordinary campaign levels preserve their previous mana behavior, revival and skills', () => {
  const mission = levelById(1);
  const campaign = new Game(new TerrainField(mission.seed, mission.theme, mission), 'normal',
    'lina', null, mission.id, 'campaign', { rngSeed: 42842 });
  const hero = campaign.hero;
  assert.equal(hero.key, 'lina');
  assert.ok(heroAbilityUnlocked(hero, 2));
  spellState(hero).mana = 0;
  campaign.addXp(hero, 80);
  assert.equal(hero.spells.mana, 0);
  campaign._damageUnit(hero, 10000);
  assert.equal(hero.reviveT, 17);
  assert.equal(hero.spells.keepHealAt, undefined);
  assert.equal(keepHealWait(campaign, hero, 0), 0);
  assert.equal(keepHealRate(campaign, hero, 0), 0);
});

test('each fully upgraded field kit can afford one full sequence from a full mana bar', () => {
  const insufficient = [];
  for (const key of Object.keys(HEROES)) {
    const hero = arena(key).hero;
    if (!hero.def.mana) continue;
    Object.assign(hero.upgrades, { aura:2, passive1:2, passive2:2, ult:2 });
    for (const level of [4, 6, 8]) {
      hero.level = level;
      const spent = heroAbilityEntries(hero.def).filter(e => !e.ability.passive)
        .reduce((cost, entry) => cost + spellManaCost(hero, entry.slot), 0);
      if (spent > hero.def.mana) insufficient.push({ key, level, spent, max:hero.def.mana });
    }
  }
  assert.deepEqual(insufficient, []);
});

test('the home Keep restores mana to living teammates on the same one-second clock', () => {
  const g = arena('sniper');
  const [hero, partner, foe, turtle] = g.heroes;
  const home = g.hqFor(0), away = g.hqFor(2);
  for (const h of g.heroes) spellState(h).mana = 0;
  Object.assign(hero, { x:home.cx + 9, z:home.cz });
  Object.assign(partner, { x:home.cx + 5, z:home.cz });
  Object.assign(foe, { x:home.cx + 6, z:home.cz });
  g.steps = 29;
  advanceConquest(g, SIM_DT);
  assert.deepEqual(g.heroes.map(h => h.spells.mana), [0,0,0,0]);
  g.steps++;
  advanceConquest(g, SIM_DT);
  assert.deepEqual(g.heroes.map(h => h.spells.mana),
    [hero.def.mana * .04, partner.def.mana * .04, 0, 0]);
  partner.dead = true;
  Object.assign(foe, { x:away.cx - 6, z:away.cz });
  hero.x = home.cx + 10.01;
  g.steps += 30;
  advanceConquest(g, SIM_DT);
  assert.deepEqual(g.heroes.map(h => h.spells.mana),
    [hero.def.mana * .04, partner.def.mana * .04, foe.def.mana * .04, 0]);
  assert.equal(turtle.spells.mana, 0);
  hero.x = home.cx + 6;
  hero.spells.mana = hero.def.mana - 1;
  g.steps += 30;
  advanceConquest(g, SIM_DT);
  assert.equal(hero.spells.mana, hero.def.mana);
  home.alive = false;
  hero.spells.mana = 0;
  g.steps += 30;
  advanceConquest(g, SIM_DT);
  assert.equal(hero.spells.mana, 0);
});

test('the Keep indicator shares the exact boundary and seat used by mana recovery', () => {
  const g = arena('iska');
  const home = g.hqFor(1);
  const [, guest] = g.heroes;
  Object.assign(guest, { x:home.cx + 10, z:home.cz });
  assert.ok(atHomeKeep(g, guest, 1));
  assert.ok(!atHomeKeep(g, guest, 0));
  assert.ok(!atHomeKeep({ conquest:null }, guest, 1));
  guest.x += .01;
  assert.ok(!atHomeKeep(g, guest, 1));
  guest.x--;
  guest.dead = true;
  assert.ok(!atHomeKeep(g, guest, 1));
  guest.dead = false;
  home.hp = 0;
  assert.ok(!atHomeKeep(g, guest, 1));
});

test('Keep recovery begins after three quiet seconds and restarts on health loss only', () => {
  const g = arena('iska'), h = g.hero, home = g.hqFor(0);
  Object.assign(h, { x:home.cx + 6, z:home.cz });
  g._damageUnit(h, 100, null, g.heroes[2]);
  const hurt = h.hp;
  assert.equal(keepHealWait(g, h, 0), 3);
  assert.equal(keepHealWait(g, h, 1), 0);
  assert.equal(keepHealRate(g, h, 0), 0);
  g.steps += 89;
  assert.equal(keepHealWait(g, h, 0), SIM_DT);
  advanceConquest(g, SIM_DT);
  assert.equal(h.hp, hurt);
  h.shieldHp = 25;
  g._damageUnit(h, 10, null, g.heroes[2]);
  assert.equal(h.shieldHp, 15);
  g.steps++;
  advanceConquest(g, SIM_DT);
  assert.equal(keepHealWait(g, h, 0), 0);
  assert.equal(keepHealRate(g, h, 0), h.maxHp * .05);
  assert.equal(h.hp, hurt + keepHealRate(g, h, 0) * SIM_DT);
  g._damageUnit(h, 16);
  const grazed = h.hp;
  g.steps += 89;
  advanceConquest(g, SIM_DT);
  assert.equal(h.hp, grazed);
  g.steps++;
  advanceConquest(g, SIM_DT);
  assert.ok(h.hp > grazed);
});

test('a guest recovers only when injured inside their living Keep, with or without mana', () => {
  const g = arena('iska');
  for (const seat of [0, 1, 2, 3]) {
    const hero = g.heroes[seat], keep = g.hqFor(seat);
    Object.assign(hero, { hp: hero.maxHp - .1, x:keep.cx + (seat < 2 ? 10 : -10), z:keep.cz });
    assert.equal(keepHealRate(g, hero, seat), hero.maxHp * .05);
  }
  advanceConquest(g, SIM_DT);
  for (const h of g.heroes) assert.equal(h.hp, h.maxHp);
  const [hero, guest, foe, tank] = g.heroes;
  for (const h of g.heroes) h.hp = 100;
  hero.x += .01;
  guest.dead = true;
  Object.assign(foe, { x:hero.x - 1, z:hero.z });
  g.hqFor(3).alive = false;
  advanceConquest(g, SIM_DT);
  assert.deepEqual(g.heroes.map(h => h.hp), [100, 100, 100, 100]);
  assert.deepEqual(g.heroes.map((h, p) => keepHealRate(g, h, p)), [0, 0, 0, 0]);
  assert.equal(tank.def.mana || 0, 0);
});

test('the Keep healing lock is hashed and survives a save partway through a retreat', () => {
  const g = arena('iska'), h = g.hero, home = g.hqFor(0);
  Object.assign(h, { x:home.cx + 5, z:home.cz });
  g._damageUnit(h, 175, null, g.zombies[0]);
  for (let i = 0; i < 22; i++) g.update(SIM_DT);
  const copy = arena('iska', JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(stateHash(g), stateHash(copy));
  const deadline = h.spells.keepHealAt;
  assert.equal(deadline, 90);
  h.spells.keepHealAt--;
  assert.notEqual(stateHash(g), stateHash(copy));
  h.spells.keepHealAt = deadline;
  for (let i = 0; i < 165; i++) {
    g.update(SIM_DT);
    copy.update(SIM_DT);
    if (i % 16 === 0) assert.equal(stateHash(g), stateHash(copy));
  }
  assert.equal(stateHash(g), stateHash(copy));
  assert.ok(g.hero.hp > g.hero.maxHp - 130);
});

test('ranking field spells does not also buy a campaign aura, shield proc or passive statistic', () => {
  for (const [key, base] of Object.entries(HEROES)) {
    const original = structuredClone(base), g = arena(key), h = g.hero;
    if (h.def.legacyUpgrades) continue;
    h.level = 10;
    const inspect = () => {
      g._refreshHeroDerived(h, false);
      const { damage, rate, range, regen, speed } = g.heroStats(h);
      return { damage, rate, range, regen, speed, maxHp:h.maxHp, mods:{...h.mods}, aura:g.heroAuraEffect(h) };
    };
    const before = inspect();
    const ally = g.heroes[1];
    Object.assign(ally, { x:32, z:40, hp:1 });
    for (const choice of g.heroUpgradeChoices(h)) {
      h.upgrades[choice.key] = choice.max;
      assert.deepEqual(inspect(), before, key + ' ' + choice.name);
      if (h.def.aura) assert.equal(h.auraRank, 0, key);
    }
    g._updateHeroProcs(h, SIM_DT);
    assert.ok(!ally.shieldHp, key);
    assert.ok(!Object.keys(h._procT).length, key);
    assert.deepEqual(HEROES[key], original, key);
  }
});

test('Rift Lance preserves its opening cost and spends the displayed later cost on the field', () => {
  for (const [level, cost] of [[1,75], [2,77], [4,82]]) {
    const g = arena('tiger'), h = g.hero;
    h.level = level;
    h.upgrades.aura = 2;
    g._refreshHeroDerived(h, false);
    assert.equal(h.def.levelHp, HEROES.tiger.levelHp);
    assert.equal(spellManaCost(h, 0), cost);
    h.spells.mana = cost;
    g.exec({ t:'cast', p:0, slot:0, x:38, z:40 });
    assert.equal(h.spells.mana, 0);
    assert.ok(abilityCooldown(h, 0) > 0);
  }
  assert.deepEqual(HEROES.tiger.abilities[0].mana, [75,85,95]);
});
