// The base runs without the hero: founding, construction, upgrades, repairs
// and tower doctrine all take orders while the hero stands 150 tiles away.
// Only the purse and the plot's own state decide. Proximity stays where it is
// physical — coins, enemies, shops — and is not re-tested here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { levelById, SIM_DT } from '../src/config.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { buildCardHtml, levelLabel, offerState } from '../src/build-panel.js';
import { claimTown } from './helpers/claim.mjs';
import { builderStatus, placeCrewAtWork } from '../src/builders.js';

function fresh(seedLevel = 5) {
  const level = levelById(seedLevel);
  const map = () => new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const game = new Game(map(), 'normal', 'scott', null, seedLevel);
  game.foundCity(0, 0);
  game.gold = 500;
  game.zombies = [];
  return { game, level };
}

function workCard(game, plot) {
  return buildCardHtml({
    kind: 'plot', plotId: plot.id, plotKind: plot.kind, tier: plot.tier,
    work: plot.work, workStatus: game.crewUpgradeStatus(plot), canCancel: game.canCancelWork(plot, 0),
  });
}

// Park the hero 150 tiles from the plot, on the far side of the map from it,
// and prove the distance before the test relies on it.
function parkFar(game, plot) {
  const hero = game.heroes[0];
  const far = plot.cx < 100 ? { x: plot.cx + 150, z: plot.cz } : { x: plot.cx - 150, z: plot.cz };
  hero.x = far.x;
  hero.z = far.z;
  hero.route = null;
  const d = Math.hypot(hero.x - plot.cx, hero.z - plot.cz);
  assert.ok(d >= 149, `hero should be 150 tiles from the plot, is ${d}`);
  assert.equal(game.heroInRange(hero, plot), false, 'the standing-at-the-plate test must read false');
  return hero;
}

test('founding is the one order that needs the hero on the ground', () => {
  // Everything else on the base works from anywhere (the tests below); the
  // claim itself is a purchase made in person — see claim-town.test.mjs.
  const level = levelById(5);
  const map = () => new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const game = new Game(map(), 'normal', 'scott', null, 5);
  const hero = game.heroes[0];
  hero.x = 2; hero.z = 2;
  for (const s of game.map.sites) assert.ok(Math.hypot(hero.x - s.x, hero.z - s.z) > 50);
  game.exec({ t: 'found', p: 0, s: 0 });
  assert.equal(game.phase, 'found', 'no claim from afar');
  assert.equal(game.hq, undefined);
  assert.equal(game.claims.length, 0);
  assert.equal(game.events.filter((e) => e.type === 'claimDenied' && e.reason === 'far').length, 1);
});

test('the founding flag accepts its command straight from the validator', () => {
  assert.deepEqual(guestCommand({ t: 'found', s: 2 }, 1, 2), { t: 'found', s: 2, p: 1 });
});

test('a build order pays and starts with the hero 150 tiles away', () => {
  const { game } = fresh();
  const plot = game.plots.find((item) => item.kind === 'tower' && item.tier === 0 && !game.plotLocked(item));
  parkFar(game, plot);
  const offer = game.plotOffers(plot)[0];
  const gold = game.gold;
  game.exec({ t: 'raise', p: 0, id: plot.id });
  assert.equal(game.gold, gold - offer.cost);
  assert.equal(plot.work?.owner, 'crew');
  assert.equal(plot.work?.cost, offer.cost);
  assert.ok(Math.hypot(game.heroes[0].x - plot.cx, game.heroes[0].z - plot.cz) >= 149);
  assert.match(workCard(game, plot), /Queued for builders<span hidden>/);
  assert.match(workCard(game, plot), /Full refund/);
  assert.equal(placeCrewAtWork(game, game.builders, plot), true);
  assert.match(workCard(game, plot), /aria-label="Building"/);
  const steps = Math.ceil(plot.work.time / SIM_DT) + 2;
  for (let i = 0; i < steps; i++) game._updatePlots(SIM_DT);
  assert.equal(plot.tier, 1);
  assert.ok(game.buildings.some((b) => b.plotId === plot.id && b.alive));
});

test('an upgrade of the Keep works from across the map', () => {
  const { game } = fresh();
  const keep = game.plots.find((item) => item.kind === 'hq');
  parkFar(game, keep);
  const offer = game.plotOffers(keep)[0];
  assert.equal(offer.mode, 'upgrade');
  const gold = game.gold;
  game.exec({ t: 'raise', p: 0, id: keep.id });
  assert.equal(game.gold, gold - offer.cost);
  assert.equal(keep.work?.mode, 'upgrade');
  assert.equal(keep.work?.owner, 'crew');
  assert.equal(placeCrewAtWork(game, game.builders, keep), true);
  assert.match(workCard(game, keep), /aria-label="Upgrading"/);
  const steps = Math.ceil(keep.work.time / SIM_DT) + 2;
  for (let i = 0; i < steps; i++) game._updatePlots(SIM_DT);
  assert.equal(keep.tier, 2);
  assert.ok(Math.hypot(game.heroes[0].x - keep.cx, game.heroes[0].z - keep.cz) >= 149);
});

test('a repair works with the hero 150 tiles away', () => {
  const { game } = fresh();
  const plot = game.plots.find((item) => item.kind === 'camp_militia' && !game.plotLocked(item));
  game._construct(plot, true);
  const building = game.buildings.find((b) => b.plotId === plot.id);
  building.hp = building.maxHp * 0.4;
  parkFar(game, plot);
  const offer = game.plotOffers(plot).find((item) => item.mode === 'repair');
  assert.ok(offer, 'a damaged building offers a repair');
  const gold = game.gold;
  game.exec({ t: 'raise', p: 0, id: plot.id, b: offer.branch || offer.key });
  assert.ok(game.gold < gold);
  assert.equal(plot.work?.mode, 'repair');
  assert.equal(plot.work?.owner, 'crew');
  assert.equal(placeCrewAtWork(game, game.builders, plot), true);
  assert.match(workCard(game, plot), /aria-label="Repairing"/);
  assert.match(builderStatus(game), /^Repairing · Militia Camp · /);
  assert.match(game.messages.at(-1).text, /Queued for builders · Repair Militia Camp/);
  const steps = Math.ceil(plot.work.time / SIM_DT) + 2;
  for (let i = 0; i < steps; i++) game._updatePlots(SIM_DT);
  assert.ok(building.hp >= building.maxHp - 1e-6);
});

test('the purse, not the walk, refuses an order', () => {
  const { game } = fresh();
  const plot = game.plots.find((item) => item.kind === 'tower' && item.tier === 0 && !game.plotLocked(item));
  parkFar(game, plot);
  game.gold = 0;
  game.exec({ t: 'raise', p: 0, id: plot.id });
  assert.ok(!plot.work, 'no gold, no order — from anywhere');
});

test('tower doctrine cycles from anywhere: the picked tower, else the nearest', () => {
  const { game } = fresh();
  const plots = game.plots.filter((item) => item.kind === 'tower' && !game.plotLocked(item));
  for (const plot of plots) game._construct(plot, true);
  const towers = plots.map((plot) => game.buildings.find((b) => b.plotId === plot.id));
  const picked = towers[towers.length - 1];
  const sum = () => towers.reduce((n, b) => n + (b.priority || 0), 0);
  parkFar(game, plots[0]);
  game.exec({ t: 'towerpri', p: 0, id: picked.plotId });
  assert.equal(picked.priority, 1, 'the tower picked in the panel cycles');
  assert.equal(sum(), 1, 'the other towers are untouched');
  game.exec({ t: 'towerpri', p: 0 });
  assert.equal(sum(), 2, 'with no pick, exactly one tower cycles (the nearest, however far)');
  game.exec({ t: 'towerpri', p: 0, id: 9999 });
  assert.equal(sum(), 3, 'an unknown pick falls back to the nearest tower');
  assert.deepEqual(guestCommand({ t: 'towerpri', id: 7 }, 1, 2), { t: 'towerpri', id: 7, p: 1 });
  assert.equal(guestCommand({ t: 'towerpri', id: 'seven' }, 1, 2), null);
  assert.deepEqual(guestCommand({ t: 'towerpri' }, 1, 2), { t: 'towerpri', p: 1 });
});

test('the building panel shows name, level and health, and gates orders on gold alone', () => {
  const card = {
    kind: 'plot', plotId: 4, plotKind: 'tower', title: 'Watchtower', tier: 1, hp: 300, maxHp: 400, gold: 100,
    offers: [{ key: 'flame', branch: 'flame', label: 'Flame Tower', cost: 40, time: 4, icon: '🔥', blurb: 'Burns' }],
    keys: { confirm: 'B', alt: 'D', cancel: 'N' },
  };
  assert.equal(levelLabel(card), 'Level 1');
  assert.equal(levelLabel({ kind: 'plot', tier: 0 }), 'Foundation');
  assert.equal(levelLabel({ kind: 'site' }), 'Founding site');
  const html = buildCardHtml(card);
  assert.match(html, /Watchtower/);
  assert.match(html, /Level 1/);
  assert.match(html, /300 \/ 400 HP/);
  assert.match(html, /<button type="button" data-build-choice="flame" data-plot="4">/, 'an affordable order is enabled');
  assert.doesNotMatch(html, /Hero too far|too far|reach/i, 'no proximity state exists in the panel');
  const poor = buildCardHtml({ ...card, gold: 10 });
  assert.match(poor, /<button type="button" data-build-choice="flame" data-plot="4" disabled title="Need 40 gold">/, 'an unaffordable order is disabled and says why');
  assert.deepEqual(offerState({ gold: 10 }, { cost: 40, time: 4 }), { disabled: true, note: 'Need 40 gold', title: 'Need 40 gold' });
  assert.deepEqual(offerState({ gold: 40 }, { cost: 40, time: 4 }), { disabled: false, note: '4.0s', title: '' });
});

test('the building panel uses the crew rate and shows completion only after active work ends', () => {
  const card = {
    kind: 'plot', plotId: 4, plotKind: 'tower', title: 'Watchtower', tier: 1,
    work: { mode: 'upgrade', cost: 40, time: 4, left: 1.25 },
  };
  assert.match(buildCardHtml(card), /data-build-time>2s<\/span>/);
  assert.match(buildCardHtml({ ...card, workRate: 1.5 }), /data-build-time>&lt;1s<\/span>/);
  assert.match(buildCardHtml({ ...card, work: { ...card.work, left: 0.01 } }), /aria-valuenow="99"/);
  assert.doesNotMatch(buildCardHtml({ ...card, tier: 2, work: null }), /build-progress|data-build-time/);
});

test('the founding flag panel offers Found with its site index', () => {
  const html = buildCardHtml({ kind: 'site', siteIndex: 2, title: 'Crag Shelf', icon: '🏳️', blurb: 'Ore inside the walls.', keys: { found: 'B' } });
  assert.match(html, /Crag Shelf/);
  assert.match(html, /Founding site/);
  assert.match(html, /<button type="button" data-build-found data-site="2">/);
  assert.match(html, /Claim the town/);
  assert.match(html, /40 gold · B/, 'the price and the hotkey are on the button');
  assert.doesNotMatch(html, /disabled/, 'nothing but distance or gold gates the claim');
  assert.equal(buildCardHtml(null), '');
});
