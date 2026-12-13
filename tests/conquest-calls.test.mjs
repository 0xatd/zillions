import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { calledPost, postAt, orderedPostRoute, callGesture, readBannerPad } from '../src/conquest-calls.js';

function match() {
  const l = levelById(CONQUEST_ID);
  return new Game(new TerrainField(l.seed, l.theme, l), 'normal', ['sniper', 'draco'], null, l.id);
}

test('one side sees only its own live call, and no call creates a move or changes the stance', () => {
  const g = match();
  const [middle, north, south] = g.conquest.sites;
  const send = (seat, post) => {
    const order = guestCommand({ t: 'rally', x: post.x, z: post.z }, seat, 4);
    assert.equal(order.p, seat);
    g.exec(order);
  };
  assert.equal(postAt(g, { x: middle.x + middle.radius, z: middle.z }), middle);
  assert.equal(postAt(g, { x: middle.x + middle.radius + .01, z: middle.z }), null);
  send(1, middle);
  assert.equal(calledPost(g, 0), middle);
  assert.equal(calledPost(g, 2), null);
  send(3, north);
  send(1, south);
  for (const seat of [0, 1, 2, 3]) {
    assert.equal(calledPost(g, seat), seat < 2 ? south : north);
    assert.equal(g.heroes[seat].orderX, null);
    assert.equal(g.stanceFor(seat), 'attack');
  }
  assert.equal(calledPost(g, null), null);
  g.time += 12;
  assert.equal(calledPost(g, 0), null);
});

test('minimap guides follow terrain to the local order without borrowing any remote order', () => {
  const g = match();
  for (const seat of [0, 3]) {
    const hero = g.heroes[seat];
    assert.equal(orderedPostRoute(g, seat), null);
    for (const site of g.conquest.sites) {
      g.exec({ t: 'horder', p: seat, k: 'attack', x: site.x, z: site.z });
      const hash = stateHash(g), cache = g._goalFields?.size;
      const path = orderedPostRoute(g, seat);
      assert.deepEqual(path[0], [site.x, site.z]);
      assert.ok(path.every(([x, z]) => g.map.isWalkable(x | 0, z | 0)));
      assert.ok(Math.hypot(path.at(-1)[0] - hero.x, path.at(-1)[1] - hero.z) < 1);
      assert.equal(stateHash(g), hash);
      assert.equal(g._goalFields?.size, cache, 'rendering must not churn simulation path caches');
    }
    hero.orderId = 1234;
    assert.equal(orderedPostRoute(g, seat), null);
    assert.equal(orderedPostRoute(g, 1), null);
  }
});

test('a call gesture never steals a drag, shift selection, short tap or off-post click', () => {
  const touch = { post: {}, touch: true, downAt: 10 };
  assert.equal(callGesture(touch, 509), false);
  assert.ok(callGesture(touch, 510));
  assert.equal(callGesture({ ...touch, moved: true }, 510), false);
  assert.equal(callGesture({ ...touch, post: null }, 510), false);
  assert.ok(callGesture({ calling: true, post: {} }, 20));
  assert.ok(callGesture({ shift: true, post: {} }, 20));
  assert.equal(callGesture({ shift: true, unit: {}, post: {} }, 20), false);
  assert.ok(callGesture({ shift: true, unit: {}, enemy: true, post: {} }, 20));
});

test('controller post requests use the D-pad and face buttons, leaving sticks and triggers alone', () => {
  const pad = { buttons: [], axes: [-1, -1, 1, 1] };
  for (const id of [6, 7]) pad.buttons[id] = { pressed: true };
  assert.ok(!Object.values(readBannerPad(pad)).some(Boolean));
  for (const [id, action] of [[0, 'accept'], [1, 'cancel'], [2, 'upgrade'], [3, 'call'], [14, 'previous'], [15, 'next']]) {
    pad.buttons[id] = { pressed: true };
    assert.equal(readBannerPad(pad)[action], true);
    pad.buttons[id].pressed = false;
  }
});

test('A Keep call respects team, intent, cooldown and order ownership even on acknowledgement', () => {
  const g = match();
  for (const [p, attack, home] of [[1,true,1],[3,false,1],[1,false,0],[3,true,0]]) {
    const cmd = guestCommand({t:'callKeep', attack, x:11, z:15}, p, 4, g);
    assert.deepEqual(cmd,{t:'callKeep', p, attack});
    g.exec(cmd);
    const team = p >> 1, mate = p ^ 1;
    const call = calledPost(g, mate);
    assert.equal(call.name,g.map.sites[home].name);
    assert.equal(call.id,attack ? -2 : -1);
    const deadline = g.conquest.pings[team].until;
    g.time += .3;
    g.exec(cmd);
    g.exec({...cmd,p:mate});
    assert.deepEqual(g.conquest.pings[team],{player:p,site:call.id,until:deadline,ack:true});
    assert.equal(g.heroes[mate].orderKind,null);
    assert.equal(g.stanceFor(p),'attack');
  }
  assert.equal(guestCommand({t:'callKeep', p:3, attack:true},1,4,g),null);
  assert.equal(guestCommand({t:'callKeep',attack:'no'},1,4,g),null);
  assert.equal(guestCommand({t:'callKeep',attack:true},1,4,{}),null);
});

test('A bot can respond at either Keep while its own commander stays put', () => {
  const l = levelById(CONQUEST_ID);
  for (const attack of [false,true]) {
    const g = new Game(new TerrainField(l.seed,l.theme,l),'normal',['sniper'],null,l.id);
    g.exec({t:'callKeep',attack});
    for (let i=0;i<30;i++) g.update(1/30);
    assert.equal(g.conquest.pings[0]?.ack,true);
    assert.equal(g.heroes[0].orderX,null);
    if (attack) assert.equal(g.heroes[1].raidSeat,2);
    else assert.ok(g.heroes[1].orderX < 20);
  }
});
