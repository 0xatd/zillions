// Night surges and the breach cue. Every other surge on a night-rules kit
// comes in the dark (nightLevel fades in), flares go up over the worst press,
// and a breach tells the presentation to shake and slow. Sim state only.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { SPILLWAY_ID, CAULDRON_ID, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { WALL_KITS, waveTypeAt } from '../src/wall-kit.js';
import { nightSurge } from '../src/night.js';
import { districtAt } from '../src/breach.js';

const R = WALL_KITS.bulkhead.swarm.night;
const make = (id, seed = 5, snap = null) => {
  const l = levelById(id);
  return new Game(new TerrainField(l.seed, l.theme, { size: l.size, nests: l.nests }), 'normal', 'scott', snap, l.id, 'survival', { rngSeed: seed });
};
function quiet(g) { for (const n of g.nests) n.musterT = 1e9; g.update(1 / 30); return g; }
function hold(g) {
  for (const h of g.heroes) { h.hp = h.maxHp || 999; h.dead = false; }
  for (const b of g.buildings) if (b.alive) b.hp = b.maxHp;
  g.zombies = g.zombies.filter((z) => z.swarm || z.dead);
}
const run = (g, s, each) => { for (let i = 0; i < Math.round(s * 30); i++) { hold(g); each?.(g); g.update(1 / 30); } };
const surges = (g, upTo = 30) => [...Array(upTo).keys()].filter((w) => w > 0 && waveTypeAt(g, w)?.surround);
// Pin the wave number (the wave clock would otherwise move it on).
const pin = (w) => (g) => { g.waveNo = w; };

test('Surges alternate night and dusk, starting at night; levels without surges never go dark', () => {
  const g = quiet(make(SPILLWAY_ID));
  const s = surges(g);
  assert.ok(s.length >= 3);
  assert.deepEqual(s.slice(0, 4).map((w) => nightSurge(g, w)), [true, false, true, false]);
  for (let w = 1; w < 30; w++) if (!s.includes(w)) assert.equal(nightSurge(g, w), false);
  const c = quiet(make(CAULDRON_ID));
  for (let w = 1; w < 30; w++) assert.equal(nightSurge(c, w), false);
  run(c, 2);
  assert.equal(c.nightLevel || 0, 0);
});

test('Night fades in over a night surge and out after it; flares go up over the press', () => {
  const g = quiet(make(SPILLWAY_ID));
  const [night, dusk] = surges(g);
  let flares = 0;
  g.emit = ((emit) => (e) => { if (e.type === 'flare') flares++; return emit(e); })(g.emit.bind(g));
  g._spawnSurround(260, { skitter: 1 });
  run(g, R.fade / 2, pin(night));
  assert.ok(g.nightLevel > 0.3 && g.nightLevel < 0.7, `half dark at ${g.nightLevel}`);
  run(g, R.fade + 14, pin(night));
  // (the wave clock nudges a pinned wave for a tick now and then)
  assert.ok(g.nightLevel > 0.95, `dark: ${g.nightLevel}`);
  assert.ok(flares >= 1, `${flares} flares`);
  assert.ok(g.flares.length <= R.maxFlares);
  for (const f of g.flares) assert.equal(districtAt(g, f.x, f.z), null, 'flares light the approaches, outside the walls');
  run(g, R.fade + 1, pin(dusk));
  assert.ok(g.nightLevel < 0.05, `light again: ${g.nightLevel}`);
});

test('A breach fires the presentation cue', () => {
  const g = quiet(make(SPILLWAY_ID));
  const seen = [];
  g.emit = ((emit) => (e) => { if (e.type === 'breach') seen.push(e); return emit(e); })(g.emit.bind(g));
  const w = g.buildings.find((b) => b.alive && b.kind === 'wall' && !g.gateIds.has(b.id) && g.plots.find((p) => p.id === b.plotId)?.role === 'rampart');
  g._damageBuilding(w, 1e6, null);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].gate, false);
  const door = g.buildings.find((b) => b.alive && b.gate && g.plots.find((p) => p.id === b.plotId)?.role === 'rampart');
  g._damageBuilding(door, 1e6, null);
  assert.equal(seen.length, 2);
  assert.equal(seen[1].gate, true);
});

test('A night surge with a breach is deterministic, and a save in the dark restores to the same run', () => {
  const go = (g) => {
    quiet(g);
    const [night] = surges(g);
    g._spawnSurround(300, { skitter: 1 });
    run(g, 9, pin(night));
    g._damageBuilding(g.buildings.find((b) => b.alive && b.kind === 'wall' && !g.gateIds.has(b.id) && g.plots.find((p) => p.id === b.plotId)?.role === 'rampart'), 1e6, null);
    run(g, 4, pin(night));
  };
  const a = make(SPILLWAY_ID, 17);
  go(a);
  const snap = JSON.parse(JSON.stringify(a.snapshot()));
  assert.ok(snap.night && snap.night.level > 0.95, 'dark in the save');
  assert.ok(snap.night.flares.length > 0, 'flares in the save');
  const [night] = surges(a);
  const tail = (g) => { run(g, 6, pin(night)); return JSON.parse(JSON.stringify(g.snapshot())); };
  const after = tail(a);
  const b = make(SPILLWAY_ID, 17);
  go(b);
  assert.deepEqual(JSON.parse(JSON.stringify(b.snapshot())), snap);
  assert.deepEqual(tail(make(SPILLWAY_ID, 17, snap)), after);
});
