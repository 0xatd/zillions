// Claiming a town: the one order that needs the hero on the ground.
//
// The hero must stand within CLAIM_RADIUS of the flag, the Keep's price must
// be in the purse, and the claim settles over CLAIM_SECONDS — leave the
// ground and it breaks. Everything else on the base keeps working from
// anywhere (base-without-hero.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { levelById, SIM_DT } from '../src/config.js';
import { CLAIM_RADIUS, CLAIM_SECONDS, KEEP_PRICE, claimState, heroOnSite } from '../src/claim.js';
import { TerrainField } from '../src/terrain.js';
import { buildCardHtml } from '../src/build-panel.js';

function fresh() {
  const level = levelById(5);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const game = new Game(map, 'normal', 'scott', null, 5);
  game.inputLog = [];
  return game;
}
const stand = (game, site = 0) => { const h = game.heroes[0]; h.x = game.map.sites[site].x; h.z = game.map.sites[site].z; h.route = null; return h; };
const run = (game, seconds) => { for (let i = 0; i < Math.round(seconds / SIM_DT); i++) game.update(SIM_DT); };
const events = (game, type) => game.events.filter((e) => e.type === type);

test('a claim from afar is denied and nothing changes', () => {
  const g = fresh();
  const h = g.heroes[0];
  h.x = 2; h.z = 2;
  for (const s of g.map.sites) assert.ok(Math.hypot(h.x - s.x, h.z - s.z) > CLAIM_RADIUS);
  const gold = g.gold;
  g.exec({ t: 'found', s: 0, p: 0 });
  run(g, CLAIM_SECONDS + 1);
  assert.equal(g.phase, 'found');
  assert.equal(g.hq, undefined);
  assert.equal(g.claims.length, 0);
  assert.equal(g.gold, gold);
  assert.deepEqual(events(g, 'claimDenied').map((e) => e.reason), ['far']);
});

test('the hero on the ground claims after three seconds and pays the Keep price', () => {
  const g = fresh();
  stand(g);
  const gold = g.gold;
  g.exec({ t: 'found', s: 0, p: 0 });
  assert.equal(g.claims.length, 1, 'the claim is live');
  assert.equal(events(g, 'claimStarted').length, 1);
  run(g, CLAIM_SECONDS - 0.2);
  assert.equal(g.phase, 'found', 'not yet');
  assert.equal(g.gold, gold, 'paid when it settles, not before');
  run(g, 0.4);
  assert.equal(g.phase, 'live');
  assert.ok(g.hq, 'the Keep rises with the claim');
  assert.equal(g.site, 0);
  assert.equal(g.gold, gold - KEEP_PRICE);
  assert.equal(g.claims.length, 0);
  assert.deepEqual(events(g, 'claimEnded').map((e) => e.reason), ['founded']);
  assert.equal(events(g, 'founded').length, 1);
});

test('leaving the ground breaks the claim', () => {
  const g = fresh();
  const h = stand(g);
  g.exec({ t: 'found', s: 0, p: 0 });
  run(g, 1);
  h.x = 2; h.z = 2;
  run(g, 0.1);
  assert.equal(g.phase, 'found');
  assert.equal(g.claims.length, 0);
  assert.deepEqual(events(g, 'claimEnded').map((e) => e.reason), ['left']);
  run(g, CLAIM_SECONDS + 1);
  assert.equal(g.phase, 'found', 'and it does not settle later');
});

test('no gold, no claim — before or during', () => {
  const poor = fresh();
  stand(poor);
  poor.gold = KEEP_PRICE - 1;
  poor.exec({ t: 'found', s: 0, p: 0 });
  assert.equal(poor.claims.length, 0);
  assert.deepEqual(events(poor, 'claimDenied').map((e) => e.reason), ['gold']);

  const spent = fresh();
  stand(spent);
  spent.exec({ t: 'found', s: 0, p: 0 });
  run(spent, 1);
  spent.gold = 0; // the purse was spent elsewhere mid-claim
  run(spent, CLAIM_SECONDS + 1);
  assert.equal(spent.phase, 'found');
  assert.deepEqual(events(spent, 'claimEnded').map((e) => e.reason), ['gold']);
});

test('a hero who dies on the ground loses the claim', () => {
  const g = fresh();
  const h = stand(g);
  g.exec({ t: 'found', s: 0, p: 0 });
  run(g, 1);
  g._damageUnit(h, 1e9); // a real death, through the sim's own kill path
  assert.equal(h.dead, true);
  run(g, 0.1);
  assert.equal(g.claims.length, 0);
  assert.deepEqual(events(g, 'claimEnded').map((e) => e.reason), ['left']);
});

test('the first claim to settle owns the town; rivals are beaten', () => {
  const level = levelById(5);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const g = new Game(map, 'normal', ['scott', 'alexander'], null, 5); // two commanders on one team
  const [a, b] = g.heroes;
  const site = g.map.sites[0];
  a.x = site.x; a.z = site.z; a.route = null;
  b.x = site.x + 2; b.z = site.z; b.route = null;
  g.exec({ t: 'found', s: 0, p: 0 });
  run(g, 1);
  g.exec({ t: 'found', s: 0, p: 1 }); // the second arrives a second later
  assert.equal(g.claims.length, 2);
  run(g, CLAIM_SECONDS + 1);
  assert.equal(g.phase, 'live');
  assert.equal(g.claims.length, 0);
  const ended = events(g, 'claimEnded');
  assert.ok(ended.some((e) => e.reason === 'founded' && e.p === 0), 'the first claim founds');
  assert.ok(ended.some((e) => e.reason === 'beaten' && e.p === 1), 'the rival is beaten');
  assert.equal(events(g, 'founded').length, 1);
});

test('a claim in progress survives a snapshot round-trip', () => {
  const g = fresh();
  stand(g);
  g.exec({ t: 'found', s: 0, p: 0 });
  run(g, 1);
  const snap = g.snapshot();
  const back = new Game(g.map, 'normal', 'scott', snap, 5);
  assert.equal(back.claims.length, 1);
  assert.ok(Math.abs(back.claims[0].t - 1) < 0.05, `progress carried: ${back.claims[0].t}`);
  run(back, CLAIM_SECONDS);
  assert.equal(back.phase, 'live');
  assert.ok(back.hq);
});

test('claimState reads the panel facts', () => {
  const g = fresh();
  const h = g.heroes[0];
  h.x = 2; h.z = 2;
  let c = claimState(g, 0, 0);
  assert.equal(c.near, false); assert.equal(c.can, false); assert.equal(c.reason, 'far');
  assert.equal(heroOnSite(h, g.map.sites[0]), false);
  stand(g);
  c = claimState(g, 0, 0);
  assert.equal(c.near, true); assert.equal(c.afford, true); assert.equal(c.can, true); assert.equal(c.reason, null);
  assert.equal(c.price, KEEP_PRICE); assert.equal(c.seconds, CLAIM_SECONDS);
  g.gold = 5;
  c = claimState(g, 0, 0);
  assert.equal(c.afford, false); assert.equal(c.reason, 'gold');
  g.gold = 100;
  g.exec({ t: 'found', s: 0, p: 0 });
  run(g, 1.5);
  c = claimState(g, 0, 0);
  assert.ok(c.progress > 0.45 && c.progress < 0.55, `half way: ${c.progress}`);
  assert.equal(c.can, true, 'still on the ground and solvent');
});

test('the founding panel explains a claim it cannot make', () => {
  const far = buildCardHtml({ kind: 'site', siteIndex: 2, title: 'Crag Shelf', icon: '🏳️', blurb: 'Ore inside the walls.', keys: { found: 'B' }, claim: { near: false, afford: true, price: 40, seconds: 3, progress: 0, rival: false } });
  assert.doesNotMatch(far, /disabled/, 'far away the button rides the hero there');
  assert.match(far, /Ride there and claim/);
  assert.match(far, /Ride to the flag and claim it · 40 gold/);
  const poor = buildCardHtml({ kind: 'site', siteIndex: 2, title: 'Crag Shelf', icon: '🏳️', blurb: '', keys: { found: 'B' }, claim: { near: true, afford: false, price: 40, seconds: 3, progress: 0, rival: false } });
  assert.match(poor, /disabled title="Need 40 gold"/);
  assert.match(poor, /Need 40 gold/);
  const ready = buildCardHtml({ kind: 'site', siteIndex: 2, title: 'Crag Shelf', icon: '🏳️', blurb: '', keys: { found: 'B' }, claim: { near: true, afford: true, price: 40, seconds: 3, progress: 0, rival: true } });
  assert.doesNotMatch(ready, /disabled/);
  assert.match(ready, /Claim the town/);
  assert.match(ready, /Stand here 3s · 40 gold · a rival is claiming too!/);
  const mid = buildCardHtml({ kind: 'site', siteIndex: 2, title: 'Crag Shelf', icon: '🏳️', blurb: '', keys: { found: 'B' }, claim: { near: true, afford: true, price: 40, seconds: 3, progress: 0.5, rival: false } });
  assert.match(mid, /Claiming…/);
  assert.match(mid, /Claiming · 1\.5s · hold your ground/);
});
