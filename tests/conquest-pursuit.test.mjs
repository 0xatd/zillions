import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../src/game.js';
import { CONQUEST_ID, HEROES, SIM_DT, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { applyUnitBuff } from '../src/combat-buffs.js';
import { stateHash } from '../src/lockstep-hash.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed,level.theme,level);
const match = (key,snapshot=null) => new Game(map,'normal',[key,'draco','turtle','aaron'],
  snapshot,level.id,'campaign',{ rngSeed:221 });
const tick = (g,n=1) => { for (let i=0; i<n; i++) g.update(SIM_DT); };
const run = (g,x=1,s=false) => g.exec(guestCommand({ t:'hdir', x, z:0, s },2,4,g));
function pursue(g) {
  const rival = g.heroes[2];
  g.exec({ t:'horder', p:0, k:'attack', id:rival.id, x:rival.x, z:rival.z });
}

// An empty stretch of the main road isolates the attack clock and steering
// from troops, enemies casting and incoming damage disabling sprint.
function road(key='sven') {
  const g=match(key), [h,,rival]=g.heroes;
  g.zombies=[];
  g.units=g.heroes.slice();
  for (let p=0; p<4; p++) g.exec({ t:'hhalt', p, k:'stop' });
  Object.assign(h, { x:30, z:40.5, cooldown:0 });
  Object.assign(rival, { x:h.x+g.heroRange(h)+.8, z:h.z });
  g.exec({ t:'hdir', p:0, x:0, z:0, s:true });
  run(g);
  pursue(g);
  return g;
}

test('all captains can catch and attack a slower rival without extra reach or attack speed', () => {
  for (const key of Object.keys(HEROES)) {
    const g=road(key), [h,,rival]=g.heroes;
    const releases=[];
    for (let i=0; i<120; i++) {
      // Repeating the order must not return us to the first swing.
      if (i%4===0) pursue(g);
      tick(g);
      for (const e of g.events) if (e.type==='herorelease' && e.fromId===h.id) {
        assert.equal(e.targetId,rival.id,key);
        assert.ok(Math.hypot(e.tx-e.fx,e.tz-e.fz)<=g.heroRange(h),key);
        releases.push(i);
      }
      g.events.length=0;
    }
    assert.ok(releases.length>=2 && rival.hp<rival.maxHp,key);
    assert.ok(releases.length<=Math.ceil(4*h.weapon.rof),key);
  }
});

test('a slowed chase matches the runner’s stride, stops with them and obeys Hold', () => {
  const g=road(), [h,,rival]=g.heroes;
  h.cooldown=2; // Isolate steering from reflected damage breaking a sprint.
  applyUnitBuff(h,'slow',rival.id,2,{speed:-.2});
  tick(g,30);
  for (let i=0; i<20; i++) {
    const x=h.x, other=rival.x;
    tick(g);
    assert.ok(h.moving && Math.abs((h.x-x)-(rival.x-other))<1e-6);
  }
  run(g,0);
  tick(g,2);
  const stopped=h.x;
  tick(g,15);
  assert.equal(h.x,stopped);
  g.exec({ t:'hhalt', p:0, k:'hold' });
  run(g);
  tick(g,40);
  assert.equal(h.x,stopped);
  assert.equal(h.orderId,null);
  assert.equal(h.orderKind,'hold');
});

test('a shot at a stationary hero at the edge of reach never steps into danger', () => {
  const g=road('sniper'), [h,,rival]=g.heroes;
  run(g,0);
  rival.x = h.x + g.heroRange(h);
  const start = h.x;
  tick(g,30);
  assert.equal(h.x,start);
  assert.equal(h.attackSerial,1);
  assert.ok(rival.hp<rival.maxHp);
});

test('a fleeing rival, hard interruption or fresh order can still cancel a closing swing', () => {
  for (const interrupt of [
    g=>g.exec({ t:'hhalt', p:0, k:'stop' }),
    g=>g.exec({ t:'hdir', p:0, x:-1, z:0, s:true }),
    g=>g.exec({ t:'horder', p:0, x:22, z:40.5, k:'move' }),
    g=>g.exec({ t:'dodge', p:0, x:-1, z:0 }),
    g=>applyUnitBuff(g.hero,'stun',1,2,{stun:1}),
    g=>applyUnitBuff(g.hero,'root',1,2,{root:1}),
    g=>run(g,1,true),
  ]) {
    const g=road(), [h,,rival]=g.heroes;
    // Without sprint, the rival can outrun the attacker on command.
    for (let i=0; i<30 && !h.attack; i++) tick(g);
    assert.ok(h.attack && h.moving);
    g.exec({ t:'hdir', p:0, x:0, z:0, s:false });
    interrupt(g);
    tick(g,12);
    assert.equal(h.attackSerial,0,String(interrupt));
    assert.equal(rival.hp,rival.maxHp,String(interrupt));
  }
});

test('a full-field pursuit survives a mid-stride JSON restore and plays back from input alone', () => {
  for (const key of ['sven','sniper']) {
    const g=match(key), [h,,rival]=g.heroes;
    g.inputLog=[];
    g.exec({ t:'hdir', p:0, x:1, z:0, s:true });
    run(g,-1,true);
    while (g.steps<180 && rival.x-h.x>g.heroRange(h)+.8) tick(g);
    run(g);
    pursue(g);
    for (let i=0; i<30 && !h.attack; i++) tick(g);
    assert.equal(h.attack?.id,rival.id);
    assert.ok(h.moving);
    const peer=match(key,JSON.parse(JSON.stringify(g.snapshot())));
    for (let i=0; i<90; i++) {
      tick(g);
      tick(peer);
      assert.equal(stateHash(peer),stateHash(g),key+' at tick '+g.steps);
    }
    assert.ok(g.events.some(e => e.type==='heroimpact' && e.fromId===h.id && e.targetId===rival.id));
    assert.equal(replayShare(buildShareReplay(g)).status,'verified');
  }
});
