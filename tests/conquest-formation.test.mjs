import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { stateHash } from '../src/lockstep-hash.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
const pair = ['sniper','turtle','sniper','turtle'];
const match = (keys=pair, save=null) => new Game(map,'normal',keys,save,level.id,'campaign',{rngSeed:221});
const gap = (u,v) => Math.hypot(u.x-v.x,u.z-v.z);
const tick = (g, n=1) => { for (let i=0; i<n; i++) g.update(SIM_DT); };

function order(g,p,post,k='attack') {
  const cmd = {t:'horder',k,x:post.x,z:post.z};
  g.exec(p ? guestCommand(cmd,p,4,g) : {...cmd,p});
}

function clearRoad(keys) {
  const g = match(keys);
  g.zombies = [];
  g.units = g.heroes.slice();
  for (let p=0; p<4; p++) g.exec({t:'hhalt',k:'stop',p});
  return g;
}

test('Fen and Pell take both bends in stride and share each post on either side of the map', () => {
  for (const lane of [0,1,2]) {
    const games = [clearRoad(),clearRoad()];
    for (const [side,g] of games.entries()) {
      const post = g.conquest.sites[lane];
      order(g,2*side,post);
      order(g,2*side+1,post);
    }
    for (let i=0; i<330; i++) {
      for (const [side,g] of games.entries()) {
        const [hero,partner] = g.heroes.slice(2*side);
        const before = [{x:hero.x,z:hero.z},{x:partner.x,z:partner.z}];
        tick(g);
        for (const [index,u] of [hero,partner].entries()) {
          assert.ok(g._safeTile(u.x,u.z));
          assert.ok(gap(u,before[index]) <= u.def.speed * SIM_DT + 1e-8);
        }
        assert.ok(gap(hero,partner) >= 1, lane+' at '+i);
      }
      for (const p of [0,1]) {
        const west = games[0].heroes[p], east = games[1].heroes[2+p];
        assert.ok(Math.abs(west.x+east.x-map.size)<1e-8 && Math.abs(west.z-east.z)<1e-8);
      }
    }
    for (const [side,g] of games.entries()) {
      const post = g.conquest.sites[lane], [hero,partner] = g.heroes.slice(2*side);
      assert.equal(post.owner,side);
      assert.ok(gap(hero,partner)>2);
      for (const u of [hero,partner]) assert.ok(!u.orderKind && !u.moving && gap(u,post)<1.5);
    }
  }
});

test('a stationary partner never moves, and ordinary ground clicks on the court stay exact', () => {
  for (const [kind,offset] of [['attack',0],['move',0],['attack',1/64]]) {
    const g = clearRoad(), [hero,partner] = g.heroes, post = g.conquest.sites[0];
    Object.assign(hero,{x:36,z:post.z});
    Object.assign(partner,{x:post.x,z:post.z});
    g.exec({t:'hhalt',p:1,k:'hold'});
    const goal = {x:post.x+offset,z:post.z};
    order(g,0,goal,kind);
    tick(g,65);
    assert.equal(gap(partner,post),0);
    assert.equal(partner.orderKind,'hold');
    assert.equal(hero.orderKind,null);
    if (kind==='attack' && !offset) assert.ok(gap(hero,partner)>1);
    else assert.ok(gap(hero,goal)<=.45);
  }
});

test('opposing frontliners still engage when their ranged partners fire from outside the flag', () => {
  for (const seats of [[0,3],[1,2]]) for (const lane of [0,1,2]) {
    const g = clearRoad(pair.map((_,p) => seats.includes(p) ? 'axe' : 'sniper'));
    for (let p=0; p<4; p++) order(g,p,g.conquest.sites[lane]);
    tick(g,270);
    for (const p of seats) {
      const hero = g.heroes[p], foe = g.heroes[3-p];
      assert.ok(g.events.some(e => e.type==='heroimpact' && e.fromId===hero.id && e.targetId===foe.id));
    }
  }
});

test('a guarded approach with a computer partner restores at the bend and replays from input', () => {
  const keys = ['sniper',{k:'turtle',computer:'normal'},'sven','axe'];
  const g = match(keys);
  g.inputLog = [];
  g.exec({t:'callPost',p:0,site:1});
  order(g,0,g.conquest.sites[1]);
  tick(g,110);
  const peer = match(keys,JSON.parse(JSON.stringify(g.snapshot())));
  for (let i=0; i<310; i++) {
    tick(g);
    tick(peer);
    if (i%30===0) assert.equal(stateHash(g),stateHash(peer));
    assert.ok(gap(g.heroes[0],g.heroes[1])>=1);
  }
  assert.equal(g.conquest.sites[1].owner,0);
  assert.equal(stateHash(g),stateHash(peer));
  assert.equal(replayShare(buildShareReplay(g)).status,'verified');
});
