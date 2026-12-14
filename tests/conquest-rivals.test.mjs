import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, SIM_DT, levelById, HEROES } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { nextRivals } from '../src/conquest-rivals.js';
import { conquestRoster } from '../src/conquest.js';
import { castInLane, chooseLaneUpgrade } from '../src/conquest-combat-ai.js';
import { updateHeroAttack, tickHeroProjectiles } from '../src/hero-attacks.js';
import { abilityCooldown, setAbilityCooldown } from '../src/hero-abilities.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const start = (heroes,snap=null) => new Game(new TerrainField(level.seed,level.theme,level),'brutal',
  heroes, snap, level.id, 'campaign',{rngSeed:4411});

test('New rivals always preserve the captain, ally, difficulty and four distinct heroes', () => {
  for (const k of Object.keys(HEROES)) {
    let lineup = conquestRoster([k],null,'brutal');
    const allies = lineup.slice(0,2), pairs = new Set();
    for (let i=0;i<12;i++) {
      const keys = lineup.map(e=>e.k);
      const next = nextRivals({conquest:true, heroKeys:keys, heroSetups:lineup,
        computerSeats:{1:'normal',2:'brutal',3:'brutal'}});
      const rivals = next.slice(2);
      assert.equal(rivals.length,2);
      assert.deepEqual(next.slice(0,2),allies);
      assert.ok(rivals.every(r=>r.team===1 && r.computer==='brutal' && !keys.includes(r.k)));
      assert.equal(new Set(next.map(r=>r.k)).size,4);
      pairs.add(rivals.map(r=>r.k).join(','));
      lineup=next;
    }
    assert.ok(pairs.size>=4,k);
  }
  assert.equal(nextRivals(start(['danny','lina'])),null);
});

test('A new enemy duo plays through a restore and a replay without changing the first lineup', () => {
  const first = start('sniper');
  const g = start(nextRivals(first));
  assert.deepEqual(first.heroKeys,['sniper','draco','tiger','turtle']);
  assert.deepEqual(g.heroKeys,['sniper','draco','tynor','axe']);
  g.inputLog = [];
  const {x,z} = g.conquest.sites[0];
  g.exec({t:'horder',p:0,k:'attack',x,z});
  for(let i=0;i<400;i++)g.update(SIM_DT);
  const r = start(g.heroKeys,JSON.parse(JSON.stringify(g.snapshot())));
  for(let i=0;i<600;i++) { g.update(SIM_DT); r.update(SIM_DT); }
  assert.equal(stateHash(g),stateHash(r));
  assert.equal(replayShare(buildShareReplay(g)).status,'verified');
});

test('Reinforcements and new rival pairs use their actual second spells at appropriate range', () => {
  for (const [key, range, expected] of [
    ['scott',5,1],['danny',5,1],['alexander',3,1],['tynor',5,1],['nightshed',5,2],
    ['lina',5,2],['john',6,1],['aaron',4,3],['axe',1,2],['sven',3,2],
  ]) {
    const g=start([key,'sniper','draco','turtle']);
    const [hero,ally,foe]=g.heroes;
    g.addXp(hero,10000);
    Object.assign(hero,{x:30,z:40,facing:Math.PI/2});
    Object.assign(foe,{x:30+range,z:40,hp:95});
    Object.assign(ally,{x:30,z:41,hp:40});
    const orders = [];
    castInLane(g,hero,'brutal',[hero,ally],[foe],cmd=>{orders.push(cmd);g.exec({...cmd,p:0});});
    assert.deepEqual(orders.map(o=>o.slot),[expected],key);
    assert.ok(abilityCooldown(hero,expected)>0,key);
  }
});

function laneOrders(game, seat, nearby = [], difficulty = 'normal') {
  const hero = game.heroes[seat], orders = [];
  const allies = game.units.filter(u => !u.dead && game.alliedUnits(hero, u));
  castInLane(game, hero, difficulty, allies, nearby, command => {
    orders.push(command);
    game.exec({ ...command, p:seat });
  });
  return orders;
}

test('Draco retreats by Waystone to the correct Keep from either side and finishes the channel after a save', () => {
  for (const seat of [0, 2]) {
    const roster = ['draco', 'sniper', 'draco', 'turtle'];
    const g = start(roster);
    const hero = g.heroes[seat], rival = g.heroes[2 - seat];
    g.addXp(hero, 450);
    Object.assign(hero, { x:40, z:40.5, hp:90 });
    Object.assign(rival, { x:44, z:40.5 });
    const orders = laneOrders(g, seat, [rival]);
    const keep = g.hqFor(seat);
    const cover = { x:keep.cx + (seat ? -5 : 5), z:keep.cz };
    assert.deepEqual(orders, [{ t:'cast', slot:2, ...cover }]);
    assert.ok(hero.spells.effects.some(e => e.channel));
    const copy = start(roster, JSON.parse(JSON.stringify(g.snapshot())));
    for (const match of [g, copy]) {
      for (let frame = 0; frame < 21; frame++) match.update(SIM_DT);
      const h = match.heroes[seat];
      assert.ok(Math.hypot(h.x - cover.x, h.z - cover.z) < .5);
    }
    assert.equal(stateHash(g), stateHash(copy));
  }
});

test('Draco reinforces a hurt ally at a friendly post and saves Waystone for a legal landing', () => {
  for (const reason of ['ready', 'hidden', 'enemy post', 'no mana', 'casual', 'moving']) {
    const g = start(['draco', 'sniper', 'tiger', 'turtle']);
    const [hero, partner] = g.heroes;
    const post = g.conquest.sites[1];
    post.owner = reason === 'enemy post' ? 1 : 0;
    g.addXp(hero, 450);
    Object.assign(partner, { x:post.x, z:post.z, hp:110, weaveT:reason === 'hidden' ? 3 : 0 });
    if (reason === 'no mana') hero.spells.mana = 0;
    if (reason === 'moving') g.exec({ t:'hdir', p:0, x:1, z:0 });
    const orders = laneOrders(g, 0, [], reason === 'casual' ? 'casual' : 'normal');
    assert.deepEqual(orders.map(o => o.slot), reason === 'ready' ? [2] : [], reason);
    assert.equal(g.events.some(e => e.type === 'deny'), false, reason);
  }
});

test('a support Draco can mend a wounded partner once the enemies have left', () => {
  const g = start(['draco', 'sniper', 'tiger', 'turtle']);
  const [hero, partner] = g.heroes;
  partner.hp = 90;
  const orders = laneOrders(g, 0);
  assert.deepEqual(orders, [{ t:'cast', slot:0, x:partner.x, z:partner.z }]);
  assert.equal(abilityCooldown(hero, 2), 0);
});

test('Vesper can cover two separated teammates with one Moonwake or Moon Stitch', () => {
  for (const slot of [0, 2]) {
    const g = start(['vesper', 'sniper', 'tiger', 'turtle']);
    const [hero, ally] = g.heroes;
    g.addXp(hero, slot === 2 ? 450 : 60);
    const gap = slot === 2 ? 8 : 4;
    Object.assign(hero, { x:35, z:40, hp:100 });
    Object.assign(ally, { x:35 + gap, z:40, hp:100 });
    assert.deepEqual(laneOrders(g, 0), [{ t:'cast', slot, x:35 + gap / 2, z:40 }]);
    assert.ok(abilityCooldown(hero, slot) > 0);
    for (let frame = 0; frame < 10; frame++) g.update(SIM_DT);
    assert.ok(hero.hp > 130 && ally.hp > 130);
  }
});

test('Vesper keeps out-of-reach partners separate and sends Silk Stream toward the wounded ally', () => {
  const g = start(['vesper', 'sniper', 'tiger', 'turtle']);
  const [hero, ally, rival] = g.heroes;
  g.addXp(hero, 450);
  Object.assign(hero, { x:35, z:40, hp:190 });
  Object.assign(ally, { x:45, z:40, hp:80 });
  Object.assign(rival, { x:35, z:36 });
  for (const slot of [2, 0, 1]) {
    assert.deepEqual(laneOrders(g, 0, [rival]), [{ t:'cast', slot, x:45, z:40 }]);
    assert.ok(abilityCooldown(hero, slot) > 0);
  }
});

test('support orders never mark the exact location of an invisible teammate', () => {
  for (const key of ['vesper', 'john', 'nightshed', 'draco']) {
    const g = start([key, 'danny', 'tiger', 'turtle']);
    const [hero, ally, rival] = g.heroes;
    g.addXp(hero, 450);
    Object.assign(hero, { x:35, z:40 });
    Object.assign(ally, { x:39, z:40, hp:65, weaveT:3 });
    Object.assign(rival, { x:35, z:33 });
    for (const order of laneOrders(g, 0, [rival])) {
      assert.ok(order.x !== ally.x || order.z !== ally.z, key);
    }
  }
});

test('every field AI spends legal points and keeps room for signature and finisher upgrades', () => {
  for (const key of Object.keys(HEROES)) {
    for (const difficulty of ['casual', 'normal', 'brutal']) {
      const g = start([key, 'sniper', 'tiger', 'turtle']), h = g.hero;
      const msg = key + ' ' + difficulty;
      for (let level = 1; level <= 10; level++) {
        h.level = level;
        g._refreshHeroDerived(h);
        const choice = chooseLaneUpgrade(g, h, difficulty);
        if (!h.skillPoints) {
          assert.ok(!choice, msg);
          continue;
        }
        assert.ok(choice && choice.rank < choice.max && (!choice.requiredLevel || choice.requiredLevel <= level), msg);
        g.exec({ t:'heroUpgrade', p:0, key:choice.key });
        assert.equal(h.upgrades[choice.key], choice.rank + 1, msg);
        assert.equal(h.skillPoints, 0, msg);
      }
      if (h.def.legacyUpgrades) {
        assert.ok(h.upgrades.ult >= 2, msg);
        if (difficulty !== 'brutal') assert.ok(Object.values(h.upgrades).every(r => r >= 2), msg);
      } else {
        assert.deepEqual(Object.values(h.upgrades), [2, 2, 2, 2], msg);
      }
    }
  }
});

test('Brutal buys an available finisher while Normal spreads the early points', () => {
  for (const mode of ['normal', 'brutal']) {
    const g = start(['turtle', 'sniper', 'tiger', 'axe']);
    const hero = g.hero, plan = [];
    for (let level = 2; level <= 6; level++) {
      hero.level = level;
      g._refreshHeroDerived(hero);
      const choice = chooseLaneUpgrade(g, hero, mode);
      plan.push(choice.key);
      g.exec({ t:'heroUpgrade', p:0, key:choice.key });
    }
    assert.equal(plan[0], 'ult');
    assert.equal(plan[4], 'ult');
    if (mode === 'normal') assert.equal(new Set(plan.slice(0, 4)).size, 4);
    else assert.equal(plan[2], 'ult');
  }
});

test('Alexander keeps Vault for a pursuer in front of him and can still shoot when pinned', () => {
  for (const state of ['facing', 'back', 'pinned', 'rolling']) {
    const g = start(['alexander','john','sven','turtle']);
    const [hero, , foe] = g.heroes;
    Object.assign(hero, { x:30, z:40, level:2, facing:(state === 'back' ? -1 : 1) * Math.PI / 2 });
    Object.assign(foe, { x:33, z:40 });
    if (state === 'pinned') hero.spellBuffs = { root:{ kind:'thorn_root', t:1, mods:{ root:1 } } };
    if (state === 'rolling') hero.dodgeT = .1;
    const orders = laneOrders(g, 0, [foe]);
    assert.deepEqual(orders.map(o => o.slot), [state === 'facing' ? 1 : 0], state);
    assert.ok(abilityCooldown(hero, orders[0].slot) > 0, state);
    assert.equal(hero.x < 30, state === 'facing');
  }
});

test('Aaron and John find hurt partners after pursuit, saving healing at home or in cover', () => {
  for (const key of ['aaron','john']) for (const seat of [0,2]) {
    const g = start(seat === 0 ? [key,'danny','sven','lina'] : ['sven','lina',key,'danny']);
    const hero = g.heroes[seat], ally = g.heroes[seat + 1], keep = g.hqFor(seat);
    Object.assign(hero, { x:keep.cx, z:keep.cz, level:2 });
    Object.assign(ally, { x:keep.cx + 4, z:keep.cz, hp:40 });
    assert.deepEqual(laneOrders(g, seat), []);
    Object.assign(hero, { x:35, z:40 });
    Object.assign(ally, { x:39, z:40, weaveT:2 });
    assert.deepEqual(laneOrders(g, seat), []);
    ally.weaveT = 0;
    if (key === 'john') {
      ally.moving = true;
      assert.deepEqual(laneOrders(g, seat), []);
      ally.moving = false;
    }
    const orders = laneOrders(g, seat);
    assert.deepEqual(orders.map(o => o.slot), [1], key);
    assert.ok(abilityCooldown(hero, 1) > 0);
    g.update(SIM_DT);
    assert.ok(ally.hp > 40 + 4 * SIM_DT, key);
  }
});

test('Tynor lets a committed pulse mark the same target before firing Faultline', () => {
  const g = start(['tynor','john','sven','lina']);
  const [hero, , foe] = g.heroes;
  Object.assign(hero, { x:30, z:40, level:2, cooldown:0 });
  Object.assign(foe, { x:36, z:40 });
  setAbilityCooldown(hero, 1, 6);
  updateHeroAttack(g, hero, SIM_DT, 1, foe, true);
  assert.equal(hero.attack.id, foe.id);
  assert.deepEqual(laneOrders(g, 0, [foe]), []);
  for (let i = 0; i < 10 && hero.attack; i++) updateHeroAttack(g, hero, SIM_DT, 1, foe, true);
  assert.equal(hero.attackShots[0].id, foe.id);
  assert.deepEqual(laneOrders(g, 0, [foe]), []);
  for (let i = 0; i < 10 && hero.attackShots.length; i++) tickHeroProjectiles(g, hero, SIM_DT);
  assert.ok(hero.spells.fractures[foe.id] > g.time);
  assert.deepEqual(laneOrders(g, 0, [foe]).map(o => o.slot), [0]);
  assert.ok(abilityCooldown(hero, 0) > 0);
});

test('a pulse fired elsewhere cannot stall a Tynor order on a new target', () => {
  const g = start(['tynor','john','sven','lina']);
  const [hero, , foe, second] = g.heroes;
  Object.assign(hero, { x:30, z:40, level:2, cooldown:0 });
  Object.assign(foe, { x:36, z:40 });
  Object.assign(second, { x:30, z:45 });
  setAbilityCooldown(hero, 1, 6);
  updateHeroAttack(g, hero, SIM_DT, 1, foe, true);
  assert.equal(hero.attack.id, foe.id);
  assert.deepEqual(laneOrders(g, 0, [second]).map(o => o.slot), [0]);
});

test('Pell protects a threatened partner first and uses the armor window on either side', () => {
  for (const seat of [0,2]) {
    const sign = seat ? -1 : 1;
    const g = start(['turtle','rowan','turtle','vesper']);
    const hero = g.heroes[seat], ally = g.heroes[seat+1], foe = g.heroes[2-seat];
    g.addXp(hero,1800);
    for (const [u,d] of [[hero,0],[ally,4],[foe,5]]) Object.assign(u,{x:40+d*sign,z:40.5});
    const first = laneOrders(g,seat,[foe]);
    assert.deepEqual(first.map(o=>o.slot),[1]);
    assert.equal(first[0].x,ally.x);
    assert.ok(ally.spellBuffs['bastion:'+hero.id]);
    for (let i=0;i<9;i++) g.update(SIM_DT);
    assert.deepEqual(laneOrders(g,seat,[foe]).map(o=>o.slot),[2]);
    g.update(SIM_DT);
    assert.ok(g.events.some(e=>e.type==='mastery' && e.heroId===hero.id && e.gained===35));
  }
});

test('Fen saves enough mana for Hawkeye and avoids duplicate rain on a pursuer', () => {
  for (const mana of [175,500]) {
    const g = start(['sniper','rowan','turtle','vesper']);
    const [hero,,foe] = g.heroes;
    g.addXp(hero,1800);
    Object.assign(hero,{x:32,z:40.5});
    Object.assign(foe,{x:34,z:40.5});
    assert.deepEqual(laneOrders(g,0,[foe]).map(o=>o.slot),[1]);
    hero.spells.mana = mana;
    if (mana>175) {
      assert.deepEqual(laneOrders(g,0,[foe]).map(o=>o.slot),[0]);
      for (let i=0;i<15;i++) g.update(SIM_DT);
      assert.equal(abilityCooldown(hero,0),0);
    }
    assert.deepEqual(laneOrders(g,0,[foe]).map(o=>o.slot),[2]);
    for (let i=0;i<61;i++) g.update(SIM_DT);
    assert.equal(g.events.some(e=>e.type==='mastery' && e.heroId===hero.id),mana>175);
  }
});
