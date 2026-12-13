import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { advanceConquest, CAPTURE_SECONDS } from '../src/conquest.js';
import { advanceOrders, fieldOrderBlock, ORDER_RECOVERY, RESERVE_TIME, FIELD_COST, PENDING_TIME } from '../src/field-orders.js';
import { unitBuffMod, tickUnitBuffs } from '../src/combat-buffs.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const start = snap => new Game(new TerrainField(level.seed, level.theme, level), 'normal',
  ['sniper','draco','sven','lina'], snap, level.id,'campaign',{rngSeed:392});
const buy = (g, site, p = 0) => g.exec({ t:'fieldOrder', site, p });
const field = (side = 0) => {
  const g = start();
  for (const [p] of g.heroes.entries()) {
    const camp = g.plots.find(q => q.kind === 'camp_militia' && q.ownerSeat === p);
    g._creditSeat(p, 200);
    g.exec({ t:'raise', p, id:camp.id });
  }
  for (let i=0; i<30*10; i++) g.update(SIM_DT);
  g.zombies.forEach(z => { z.dead = true; });
  g.update(SIM_DT);
  const post = g.conquest.sites[0];
  Object.assign(post,{ owner:side, waveT:2, guards:0 });
  return g;
};

test('Calling, rallying onto the flag, and legacy rallies keep distinct meanings', () => {
  const g = start(), { x, z } = g.conquest.sites[0];
  const send = cmd => g.exec(guestCommand(cmd, 1, 4, g));
  send({t:'armyRally', x,z});
  assert.equal(g.stanceFor(1),'rally');
  assert.deepEqual(g.commanderBases[1].rally,{x,z});
  assert.equal(g.conquest.pings[0], null);
  send({t:'callPost', site:1});
  assert.equal(g.conquest.pings[0].site, 1);
  assert.deepEqual(g.commanderBases[1].rally,{x,z});
  send({t:'rally',x,z});
  assert.equal(g.conquest.pings[0].site, 0);
  assert.equal(g.conquest.pings[1], null);
});

test('Only trained, live commanders can pay once from their own purse', () => {
  const fresh = start();
  assert.match(fieldOrderBlock(fresh,0,-1), /upgrade/i);
  const g = field(), gold = g.goldFor(1);
  const before = g.goldFor(0), spent = g.stats.spent;
  const send = c => guestCommand(c, 1, 4, g);
  for (const site of [-2,3,NaN,.5,null,undefined,'0',{}])
    assert.equal(send({t:'fieldOrder',site}), null);
  assert.equal(send({t:'fieldOrder',site:0,p:0}),null);
  assert.equal(send({t:'callPost',site:-1}),null);
  assert.equal(guestCommand({t:'fieldOrder',site:0},1,4),null);
  assert.match(fieldOrderBlock(g,1,1),/Capture/);
  g.conquest.sites[0].contested = true;
  assert.match(fieldOrderBlock(g,1,0),/Secure/);
  g.conquest.sites[0].contested = false;
  assert.equal(fieldOrderBlock(g,1,0),'');
  g.exec(send({t:'fieldOrder',site:0,price:0}));
  buy(g,-1,1);
  buy(g,0,0);
  assert.equal(g.goldFor(1), gold-FIELD_COST);
  assert.equal(g.goldFor(0), before);
  assert.equal(g.stats.spent, spent+FIELD_COST);
  assert.equal(g.conquest.orders.ready[1], g.time+ORDER_RECOVERY);
  assert.equal(g.conquest.orders.pending[0].seat, 1);
  g._creditSeat(0, -before);
  assert.match(fieldOrderBlock(g,0,-1),/gold/);
  g.heroes[0].dead = true;
  assert.match(fieldOrderBlock(g,0,-1),/hero/);
});

test('Losing the flag or holding up a wave cancels and refunds the right seat once', () => {
  for (const recapture of [true,false]) {
    const g = field(1), { orders, sites } = g.conquest;
    const gold = g.goldFor(3) - g.goldFor(2), spent = g.stats.spent;
    buy(g,0,3);
    if (recapture) {
      Object.assign(g.hero, { x:sites[0].x, z:sites[0].z });
      advanceConquest(g,CAPTURE_SECONDS);
      assert.equal(sites[0].owner,0);
    } else {
      g.time += 31;
      advanceConquest(g,1);
    }
    advanceOrders(g);
    assert.equal(orders.ready[3],0);
    assert.equal(orders.pending[0], null);
    assert.equal(g.goldFor(3) - g.goldFor(2),gold);
    assert.equal(orders.waves.length,0);
    assert.equal(g.stats.spent,spent);
  }
});

// Run the post and income clocks without moving the heroes out of the circle.
function tickPosts(g, frames) {
  for (let i = 0; i < frames; i++) {
    g.time += SIM_DT;
    g.steps++;
    advanceConquest(g, SIM_DT);
  }
}

test('a wave at the reservation deadline refunds exactly once, including after restore', () => {
  const fixture = field().snapshot();
  // At these times the sum of 900 steps falls just below and just above
  // the exact deadline. A wave one tick earlier still earns the banner.
  for (const now of [80, 270]) for (const offset of [-1, 0, 1]) {
    const g = start(fixture);
    g.time = now;
    const post = g.conquest.sites[0];
    post.waveT = 19;
    const spent = g.stats.spent;
    buy(g, 0, 1);
    for (const h of [g.hero, g.heroes[2]]) Object.assign(h, { x:post.x, z:post.z });
    const hold = Math.round((PENDING_TIME - post.waveT) / SIM_DT) + offset;
    tickPosts(g, hold);
    for (const h of [g.hero, g.heroes[2]]) h.x = post.x - 8;
    tickPosts(g, Math.round(PENDING_TIME / SIM_DT) - hold - 1);
    const resumed = start(JSON.parse(JSON.stringify(g.snapshot())));
    for (const battle of [g, resumed]) {
      const { orders, reinforcements } = battle.conquest;
      tickPosts(battle, 1);
      assert.equal(orders.pending[0], null);
      assert.equal(orders.standards[0], offset < 0 ? 1 : 0);
      assert.equal(orders.ready[1] > 0, offset < 0);
      assert.equal(reinforcements[0], offset < 0 ? 3 : offset === 0 ? 2 : 0);
      tickPosts(battle, 2);
      assert.equal(reinforcements[0], offset < 0 ? 3 : 2);
      const charge = offset < 0 ? FIELD_COST : 0;
      assert.equal(battle.stats.spent - spent, charge);
      assert.equal(battle.goldFor(0) - battle.goldFor(1), charge);
    }
    assert.equal(stateHash(g), stateHash(resumed));
  }
});

test('two active standards from one commander stay distinct and respect fog', async () => {
  await import('../scripts/resolve-three.mjs');
  const { Group } = await import('three');
  const { showStandards } = await import('../src/briarford-art.js');
  const g = field(), { orders, sites } = g.conquest;
  // The first purchase takes 26s to launch. Its 24s effect overlaps a
  // second wave departing just after the 45s purchase cooldown.
  sites[0].waveT = 19;
  Object.assign(sites[1], { owner:0, waveT:7.5 });
  buy(g, 0);
  for (const h of [g.hero, g.heroes[2]]) Object.assign(h, { x:sites[0].x, z:sites[0].z });
  tickPosts(g, 7 * 30);
  g.heroes[2].x -= 8;
  tickPosts(g, (ORDER_RECOVERY - 7) * 30);
  buy(g, 1);
  tickPosts(g, 15);
  assert.deepEqual(orders.waves.map(w => [w.seat, w.escorted]), [[0,true],[0,false]]);
  const bearers = orders.waves.map(w => g.units.find(u => u.id === w.ids[0]));
  const view = myPlayer => ({ game:g, myPlayer, fieldArt:{root:new Group()},
    map:{groundY:() => 0}, camera:{position:{x:0,z:0}} });
  const visible = app => [...app.fieldArt.flags.values()].filter(f => f.group.visible);
  const ally = view(1), rival = view(2);
  showStandards(ally, () => true);
  assert.deepEqual(visible(ally).map(f => [f.group.position.z,f.aura.visible,f.range.visible]),
    [[bearers[0].z,true,false],[bearers[1].z,false,true]]);
  showStandards(rival, u => u === bearers[1]);
  assert.equal(visible(rival).length, 1);
  assert.equal(visible(rival)[0].group.position.z, bearers[1].z);
  assert.equal(visible(rival)[0].range.visible, false);
  showStandards(rival, () => false);
  assert.equal(visible(rival).length, 0);
  bearers[0].dead = true;
  showStandards(ally, () => true);
  assert.equal(visible(ally).length, 1);
  assert.equal(visible(ally)[0].group.position.z, bearers[1].z);
  assert.equal(ally.fieldArt.root.children.length, 2);
});

test('The bearer protects nearby troops only with an allied visible hero in escort range', () => {
  const g = field(), { orders } = g.conquest;
  buy(g,0);
  advanceConquest(g,2);
  const wave = orders.waves[0];
  assert.equal(wave.ids.length,3);
  const [bearer, trooper] = wave.ids.map(id=>g.units.find(u=>u.id===id));
  assert.equal(bearer.z, g.conquest.sites[0].z);
  const near = { x:bearer.x, z:bearer.z };
  const ally = g.heroes[1];
  Object.assign(ally,near,{weaveT:1});
  Object.assign(g.heroes[2],near);
  advanceOrders(g);
  assert.equal(wave.escorted,false);
  ally.weaveT = 0;
  advanceOrders(g);
  assert.equal(wave.escorted,true);
  assert.equal(unitBuffMod(trooper,'armor'),.25);
  assert.equal(unitBuffMod(ally,'armor'),0);
  assert.equal(unitBuffMod(g.heroes[2],'armor'),0);
  const other = g._spawnUnit('soldier', bearer.x, bearer.z, null, 2);
  advanceOrders(g);
  assert.equal(unitBuffMod(other,'armor'),0);
  bearer.dead = true;
  tickUnitBuffs(trooper, .15);
  advanceOrders(g);
  assert.equal(wave.escorted,false);
  assert.equal(unitBuffMod(trooper,'armor'),0);
  const keep = g.hqFor(2);
  keep.hp=13;
  g._damageBuilding(keep,30,trooper);
  assert.equal(orders.damage[0],13);
});

test('Reserves expire, hold through Push and ignore individual orders just like post waves', () => {
  const g = field();
  buy(g,-1);
  buy(g,0,1);
  advanceConquest(g,2);
  const units = g.units.filter(u=>u.conquestPost!=null && u.ownerSeat===0);
  const reserves = units.filter(u=>u.conquestPost===-1);
  assert.equal(reserves.length,3);
  assert.ok(units.length>reserves.length);
  g.exec({t:'uorder',p:0,ids:units.map(u=>u.id),x:61,z:39,k:'move'});
  assert.ok(units.every(u=>!u.holdOrder));
  assert.ok(reserves.every(u=>g._safeTile(u.x,u.z) && u.expireT===RESERVE_TIME));
  g.update(SIM_DT);
  assert.ok(reserves.every(u=>!u.moving));
  for (let i=0;i<RESERVE_TIME*30+1;i++) g.update(SIM_DT);
  assert.ok(reserves.every(u=>u.dead));
});

test('Pending, escorted and reserve state round-trip in lockstep and affect hashes', () => {
  const g = field();
  buy(g,-1,2);
  buy(g,0);
  const saved = () => start(JSON.parse(JSON.stringify(g.snapshot())));
  const r = saved();
  const reserve = r.units.find(u=>u.conquestPost===-1);
  assert.equal(stateHash(g),stateHash(r));
  reserve.expireT -= 1;
  assert.notEqual(stateHash(g),stateHash(r));
  reserve.expireT += 1;
  const check = (a,b) => {
    for(let i=0;i<120;i++) {
      a.update(SIM_DT); b.update(SIM_DT);
      assert.equal(stateHash(a),stateHash(b), 'step ' + a.steps);
    }
  };
  check(g,r);
  assert.ok(g.conquest.orders.waves.length);
  check(g,saved());
});

test('Repeating an identical attack-move preserves the swing while changing course interrupts it', () => {
  const play = repeat => {
    const g = start();
    const {x,z} = g.conquest.sites[0];
    Object.assign(g.hero,{x:x-6,z});
    const order = {t:'horder',p:0,k:'attack',x,z};
    g.exec(order);
    for(let i=0;i<65;i++) {
      if(repeat) g.exec(order);
      g.update(SIM_DT);
    }
    return g;
  };
  const a = play(false), b = play(true);
  assert.deepEqual(a.zombies.map(z=>z.hp),b.zombies.map(z=>z.hp));
  assert.deepEqual(a.hero.shots,b.hero.shots);
  assert.equal(a.hero.cooldown,b.hero.cooldown);
  const g = start();
  const {x,z} = g.conquest.sites[0];
  Object.assign(g.hero,{x:x-6,z});
  g.exec({t:'horder',p:0,k:'attack',x,z});
  g.update(SIM_DT);
  assert.ok(g.hero.attack);
  g.exec({t:'horder',p:0,k:'attack',x,z:z+4});
  assert.equal(g.hero.attack,null);
});

test('Best push includes later hits by the same wave, excludes overkill and persists after the troops fall', () => {
  const g = field(), { orders, sites } = g.conquest;
  buy(g,0);
  Object.assign(sites[1],{owner:0,waveT:2,guards:0});
  buy(g,1,1);
  advanceConquest(g,2);
  const [a,b] = orders.waves;
  const hit = (wave, n, amount) => g._damageBuilding(g.hqFor(2),amount,g.units.find(u=>u.id===wave.ids[n]));
  g.hqFor(2).hp = 93;
  hit(a,1,15);
  hit(b,0,25);
  assert.equal(orders.bestWave[0].site,1);
  hit(a,2,30);
  assert.deepEqual(orders.bestWave[0],{site:0,sent:a.sent,damage:45});
  for (const u of g.units) if (a.ids.includes(u.id)) u.dead = true;
  advanceOrders(g);
  assert.deepEqual(orders.waves,[b]);
  const save = start(JSON.parse(JSON.stringify(g.snapshot())));
  assert.deepEqual(save.conquest.orders.bestWave,orders.bestWave);
  hit(b,2,90);
  assert.equal(orders.bestWave[0].damage,48);
  assert.equal(orders.damage[0],93);
  assert.equal(orders.bestWave[1],null);
});
