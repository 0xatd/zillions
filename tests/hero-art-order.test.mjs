import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { wilds } from '../src/briarford.js';
import { HEROES } from '../src/config.js';
import { leaderHeroKey, leaderRoster } from '../src/first-run.js';
import {
  MARINE_HERO_ART_TIER,
  MARINE_HERO_LOD_NAMES,
  MARINE_HERO_NAMES,
  UNKNOWN_HERO_ART_TIER,
  heroArtTier,
  heroesByArtQuality,
} from '../src/marine-hero-art.js';

test('every selectable hero has exactly one art tier, taken from what ships', () => {
  const roster = Object.keys(HEROES);
  assert.deepEqual(Object.keys(MARINE_HERO_ART_TIER).sort(), [...roster].sort());
  for (const key of roster) {
    assert.ok([1, 2, 3].includes(heroArtTier(key)), `${key} needs a real tier`);
  }
  // Tier 1 is the marine GLB line that also ships a Low-preset LOD file.
  for (const key of roster) {
    if (heroArtTier(key) === 1) {
      assert.ok(MARINE_HERO_NAMES.includes(key), `${key} must be a marine hero GLB`);
      assert.ok(MARINE_HERO_LOD_NAMES.includes(key), `${key} must ship a LOD file`);
    }
    // Tier 2 uses a dedicated GLB, the serpent or an articulated captain.
    if (heroArtTier(key) === 2) assert.ok(MARINE_HERO_NAMES.includes(key) || key === 'nightshed' || wilds.includes(key), `${key} needs dedicated art`);
    if (heroArtTier(key) === 3) assert.ok(!MARINE_HERO_NAMES.includes(key), `${key} must not claim a GLB`);
  }
  assert.equal(heroArtTier('tynor'), 1);
  assert.equal(heroArtTier('draco'), 1);
  assert.equal(heroArtTier('nightshed'), 2);
});

test('heroesByArtQuality puts the best art first and keeps roster order inside a tier', () => {
  const ordered = heroesByArtQuality().map(([key]) => key);
  const roster = Object.keys(HEROES);
  assert.deepEqual(ordered, [
    ...roster.filter(key => ['sniper', 'tynor', 'draco'].includes(key)),
    'scott', 'alexander', 'danny', 'turtle', 'john', 'tiger', 'aaron', 'nightshed', ...wilds,
    'lina', 'axe', 'sven',
  ]);
  // Every hero appears exactly once.
  assert.deepEqual([...ordered].sort(), [...roster].sort());
  assert.equal(new Set(ordered).size, roster.length);
  // Tiers never go backwards down the list.
  const tiers = ordered.map(heroArtTier);
  assert.deepEqual(tiers, [...tiers].sort((a, b) => a - b));
  // Stable within a tier: the relative roster order is unchanged.
  for (const tier of [1, 2, 3]) {
    const inList = ordered.filter((key) => heroArtTier(key) === tier);
    const inRoster = roster.filter((key) => heroArtTier(key) === tier);
    assert.deepEqual(inList, inRoster, `tier ${tier}`);
  }
  // The HEROES object itself is not reordered (repo-check pins it).
  assert.deepEqual(Object.keys(HEROES), roster);
});

test('heroesByArtQuality sorts other selection lists by hero key and drops unknown heroes to the end', () => {
  const leaders = [
    { key: 'sven' }, { key: 'sniper' }, { key: 'vanguard' }, { key: 'axe' }, { key: 'alexander' },
  ];
  const sorted = heroesByArtQuality(leaders, (leader) => leaderHeroKey(leader.key));
  assert.deepEqual(sorted.map((leader) => leader.key), ['sniper', 'vanguard', 'alexander', 'sven', 'axe']);
  assert.deepEqual(leaders.map((leader) => leader.key), ['sven', 'sniper', 'vanguard', 'axe', 'alexander'], 'input untouched');

  // Unknown heroes sort after every known tier, in input order among themselves.
  const mixed = [['scott', {}], ['rykus', {}], ['sniper', {}], ['draco', {}], ['lina', {}]];
  assert.deepEqual(heroesByArtQuality(mixed).map(([key]) => key), ['sniper', 'draco', 'scott', 'lina', 'rykus']);
  assert.equal(heroArtTier('nope'), UNKNOWN_HERO_ART_TIER);
  assert.equal(heroArtTier(undefined), UNKNOWN_HERO_ART_TIER);
  assert.deepEqual(heroesByArtQuality([]), []);
  // The real leader grid (founder + chapter leaders) orders by its hero's art.
  const grid = heroesByArtQuality(leaderRoster({}), (leader) => leaderHeroKey(leader.key));
  assert.equal(grid[0].key, 'sniper');
  assert.equal(grid.length, leaderRoster({}).length);
  assert.ok(grid.findIndex((leader) => leader.key === 'vanguard') < grid.findIndex((leader) => leader.key === 'sven'));
});

test('every hero selection surface lists heroes through heroesByArtQuality', async () => {
  const ui = await readFile(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /import \{ heroesByArtQuality \} from '\.\/marine-hero-art\.js';/);
  // Setup hero cards (#herorow); #play-heroes mirrors that row in the Custom Games picker.
  assert.match(ui, /for \(const \[key, h\] of heroesByArtQuality\(\)\) \{/);
  // Leader chips on the setup and quick-setup screens (#setup-leaders, #q-leaders).
  assert.match(ui, /heroesByArtQuality\(leaderRoster\(this\._profile\), \(leader\) => leaderHeroKey\(leader\.key\)\)/);
  // No selection list falls back to raw roster order.
  assert.doesNotMatch(ui, /Object\.(entries|keys)\(HEROES\)\s*\)\s*\{/);
  assert.match(ui, /this\._mirrorHeroRow\('#play-heroes'\)/);
  // The helper itself is the only place the tier table is read for ordering.
  const art = await readFile(new URL('../src/marine-hero-art.js', import.meta.url), 'utf8');
  assert.match(art, /export function heroesByArtQuality\(/);
  assert.match(art, /export const MARINE_HERO_ART_TIER = Object\.freeze\(\{/);
});
