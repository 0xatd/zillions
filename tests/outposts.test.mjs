import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { advanceConquest, CAPTURE_SECONDS, WAVE_SECONDS } from '../src/conquest.js';
import { REFIT_SECONDS, atSpring, springReady, outpostBlock, planOutpost, pulseSpring, refitWait } from '../src/outposts.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { buildShareReplay, replayShare, validateShareReplay } from '../src/share-replay.js';

const level = levelById(CONQUEST_ID);
const start = snap => new Game(new TerrainField(level.seed, level.theme, level), 'normal',
  ['sniper','draco','sven','lina'], snap, level.id, 'campaign', { rngSeed:392 });
const upgrade = (g, site, kind, p = 0) => g.exec({ t:'outpost', site, kind, p });
const secure = (g, id, side = 0) => {
  const site = g.conquest.sites[id];
  g.zombies = g.zombies.filter(z => !site.guardIds.includes(z.id));
  return Object.assign(site, { owner:side, waveT:WAVE_SECONDS, guards:0 });
};
const stand = (h, s) => Object.assign(h, { x:s.x, z:s.z });
const run = (g, seconds) => {
  for (let i=0; i<Math.round(seconds/SIM_DT); i++) {
    g.update(SIM_DT);
    g.events.length = 0;
  }
};

test('Outposts have one slot per commander, protect allies and reject stale and spoofed orders', () => {
  const g = start(), [cross, north] = g.conquest.sites;
  const packet = { t:'outpost', site:0, kind:'camp' };
  const send = cmd => guestCommand({ ...packet, ...cmd }, 1, 4, g);
  assert.equal(guestCommand(packet,1,4), null);
  for (const site of [-1, 1.2, null, '1', NaN, 3]) assert.equal(send({site}),null);
  for (const kind of ['Camp', 'tower', 1, null, {}, 'constructor']) assert.equal(send({kind}),null);
  assert.equal(send({p:0}),null);
  const guest = send({side:1,instant:true});
  assert.deepEqual(guest,{...packet,p:1});
  g.exec(guest);
  assert.ok(!cross.outpost);
  secure(g,0);
  secure(g,1);
  upgrade(g,0,'spring',2);
  assert.ok(!cross.outpost);
  cross.contested = true;
  g.exec(guest);
  assert.ok(!cross.outpost);
  cross.contested = false;
  g.exec(guest);
  upgrade(g,0,'spring');
  assert.deepEqual(cross.outpost,{seat:1,kind:'camp',step:0});
  g.heroes[0].dead = true;
  upgrade(g,1,'spring');
  assert.equal(north.outpost.seat,0,'can plan while down');
  const south = secure(g,2);
  g.steps += REFIT_SECONDS / SIM_DT - 1;
  assert.equal(refitWait(g,cross),1);
  upgrade(g,2,'spring',1);
  assert.ok(!south.outpost);
  g.steps++;
  south.claimant = 1;
  upgrade(g,2,'spring',1);
  assert.ok(!south.outpost,'invasion freezes construction');
  south.claimant = null;
  upgrade(g,2,'spring',1);
  assert.ok(!cross.outpost);
  assert.equal(south.outpost.kind,'spring');
  assert.equal(north.outpost.seat,0);
  assert.equal(g.goldFor(1),0);
  assert.ok(outpostBlock(g,0,1,'spring'));
});

test('Ranger camp sends its owner’s scout alongside the ordinary wave and falls with the post', () => {
  const g = start(), post = secure(g,1);
  upgrade(g,1,'camp',1);
  const units = () => g.units.filter(u => u.conquestPost === 1);
  advanceConquest(g,WAVE_SECONDS);
  assert.deepEqual(units().map(u=>u.key),['soldier','soldier','ranger']);
  assert.equal(units()[2].ownerSeat,1);
  assert.deepEqual(g.conquest.scouts,[1,0]);
  assert.equal(g.conquest.reinforcements[0],3);
  const before = stateHash(g);
  units()[2].key = 'soldier';
  assert.notEqual(stateHash(g),before);
  units()[2].key = 'ranger';
  stand(g.heroes[2],post);
  advanceConquest(g,CAPTURE_SECONDS);
  assert.equal(post.owner,1);
  assert.ok(!post.outpost);
  assert.deepEqual(g.conquest.reinforcements,[3,3]);
  assert.deepEqual(g.conquest.scouts,[1,0]);
  upgrade(g,1,'camp',3);
  g.conquest.orders.pending[1]={ seat:2,side:1,until:g.time+30 };
  advanceConquest(g,WAVE_SECONDS);
  assert.deepEqual(g.conquest.reinforcements,[3,7]);
  const wave = g.conquest.orders.waves[0];
  assert.equal(wave.ids.length,4);
  assert.equal(g.units.find(u=>u.id===wave.ids[0]).key,'soldier');
  assert.equal(units().at(-1).ownerSeat,3);
});

test('A Spring heals both teammates only within a quiet, secure circle and caps HP and mana', () => {
  const g=start(), post=secure(g,2,1);
  g.update(SIM_DT);
  upgrade(g,2,'spring',2);
  const [foe,,a,b] = g.heroes;
  g.steps=30;
  for(const hero of [a,b,foe]){
    stand(hero,post);
    hero.hp=hero.maxHp-1;
    hero.spells.mana=hero.def.mana-1;
  }
  assert.equal(atSpring(g,foe,0,post),false);
  post.contested=true;
  pulseSpring(g,post);
  assert.equal(a.hp,a.maxHp-1);
  foe.x=10;
  post.contested=false;
  a.spells.keepHealAt=60;
  b.x+=post.radius+.01;
  pulseSpring(g,post);
  assert.equal(a.hp,a.maxHp-1);
  assert.equal(b.hp,b.maxHp-1);
  stand(b,post);
  b.weaveT=.25;
  pulseSpring(g,post);
  assert.equal(b.hp,b.maxHp-1);
  b.weaveT=0;
  g.steps=59;
  assert.equal(springReady(g,a,2,post),false);
  pulseSpring(g,post);
  assert.equal(b.hp,b.maxHp-1);
  g.steps=60;
  assert.equal(springReady(g,a,2,post),true);
  advanceConquest(g,SIM_DT);
  for(const h of [a,b]){
    assert.equal(h.hp,h.maxHp);
    assert.equal(h.spells.mana,h.def.mana);
  }
  assert.equal(foe.hp,foe.maxHp-1);
  assert.deepEqual(g.conquest.springHealing,[0,200]);
});

test('A computer partner leaves the first choice to the player', () => {
  const g=start();
  g.computerSeats[1]='normal';
  const bot = () => planOutpost(g,1,cmd=>g.exec({...cmd,p:1},{record:false}));
  const first = secure(g,1);
  bot();
  assert.ok(!first.outpost);
  upgrade(g,1,'camp');
  const second = secure(g,2);
  stand(g.heroes[1], second);
  g.heroes[1].hp=50;
  bot();
  assert.equal(second.outpost.kind,'spring');
  assert.equal(second.outpost.seat,1);
  assert.equal(first.outpost.seat,0);
});

test('Two live players choose buildings, restore, march and replay without transposing seats', () => {
  const g=start();
  g.inputLog=[];
  for(const [p,site] of [[0,2],[1,2],[2,1],[3,1]]) {
    const {x,z}=g.conquest.sites[site];
    g.exec({t:'horder',k:'attack',p,x,z});
  }
  run(g,19);
  assert.deepEqual(g.conquest.sites.map(s=>s.owner),[null,1,0]);
  upgrade(g,2,'camp',1);
  upgrade(g,1,'spring',2);
  run(g,10);
  const restored=start(JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(stateHash(g),stateHash(restored));
  assert.equal(restored.conquest.sites[2].outpost.seat,1);
  for(const match of [g,restored]) run(match,22);
  assert.ok(g.conquest.scouts[0]>0);
  assert.equal(stateHash(g),stateHash(restored));
  const replay=buildShareReplay(g);
  assert.equal(replayShare(replay).status,'verified');
  const cmd=replay.log.find(([,c])=>c.t==='outpost')[1];
  cmd.kind='not-a-building';
  assert.equal(validateShareReplay(replay).ok,false);
});
