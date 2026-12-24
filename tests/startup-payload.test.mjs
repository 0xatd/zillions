import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import '../scripts/resolve-three.mjs';
import { fieldedHeroNames, MARINE_HERO_NAMES } from '../src/marine-hero-art.js';

// The title screen fetches no marine hero GLB unless it shows one. These
// models are 0.3–10 MB each and three of them (Rykus, Tynor, Draco) were 69%
// of every cold load before they went lazy. fetch is replaced so the loads
// fail offline; the request list is what matters.
const requested = [];
globalThis.fetch = async (url) => { requested.push(String(url)); throw new TypeError('offline'); };
const assets = await import('../src/assets.js');
const marines = () => requested.filter((u) => u.includes('assets/art-marines/hero_')).map((u) => u.split('/').pop().split('?')[0]);

test('fieldedHeroNames reads the Game heroKeys shapes and keeps only marine heroes, once each', () => {
  assert.deepEqual(fieldedHeroNames('scott'), ['scott']);
  assert.deepEqual(fieldedHeroNames(['scott', 'sniper', 'scott']), ['scott', 'sniper']);
  assert.deepEqual(fieldedHeroNames([{ k: 'alexander', camp: { level: 2 } }, { k: 'tynor' }]), ['alexander', 'tynor']);
  assert.deepEqual(fieldedHeroNames(['scott', 'not-a-model', null, { camp: 1 }]), ['scott']);
  assert.deepEqual(fieldedHeroNames(null), []);
  assert.deepEqual(fieldedHeroNames([]), []);
  for (const name of fieldedHeroNames([{ k: 'sniper' }, 'draco'])) assert.ok(MARINE_HERO_NAMES.includes(name));
});

test('the siege kit still loads its terrain once across concurrent requests', async () => {
  requested.length = 0;
  const siege = assets.loadKitCulture('european');
  assert.equal(assets.loadKitCulture('european'),siege);
  await siege;
  assert.equal(assets.loadKitCulture('european'),siege);
  const names = requested.map(path=>path.split('/').pop().split('?')[0]);
  const props = ['bridge_span.glb','prop_cliff.glb','prop_rock_a.glb','prop_rock_b.glb'];
  // The offline stub can see both the CDN and the local fallback.
  for (const name of props) {
    const paths = requested.filter(path=>path.endsWith('/'+name));
    assert.ok(paths.length);
    assert.equal(paths.length,new Set(paths).size,name);
  }
  assert.ok(names.includes('unit_soldier.glb'));
  assert.ok(names.includes('hero_scott.glb'));
});

test('loadAssets without heroes requests no marine hero GLB', async () => {
  requested.length = 0;
  await assets.loadAssets();
  assert.deepEqual(marines(), []);
});

test('loadAssets loads only the marine heroes it is told to', async () => {
  requested.length = 0;
  await assets.loadAssets({ heroes: ['scott', 'not-a-model'] });
  // The R2 host is tried first, then this origin; only the hero's file either way.
  assert.deepEqual([...new Set(marines())], ['hero_scott.glb']);
  assert.equal(assets.marineHeroLoaded('scott'), false, 'offline: the stand-in stays');
});

test('loadMarineHero fetches one hero once and a failed load is not retried', async () => {
  requested.length = 0;
  assert.equal(await assets.loadMarineHero('sniper'), false);
  assert.deepEqual(marines(), ['hero_sniper.glb']);
  requested.length = 0;
  assert.equal(await assets.loadMarineHero('sniper'), false);
  assert.equal(await assets.loadMarineHero('sniper', 'low'), false);
  assert.deepEqual(marines(), []);
  assert.equal(await assets.loadMarineHero('never-a-hero'), false);
  assert.deepEqual(marines(), []);
});

test('reloadMarineHeroes leaves heroes this page never loaded alone', async () => {
  requested.length = 0;
  await assets.reloadMarineHeroes('low');
  assert.deepEqual(marines(), [], 'a quality toggle must not pull in the LOD files of unloaded heroes');
});

test('the deployment awaits the fielded heroes and a missing model is requested on first use', async () => {
  const main = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /await Promise\.all\(\[loadKitCulture\(cultureId\), this\._loadArt\(\{ heroes: fieldedHeroes \}\)\]\)/);
  assert.match(main, /const fieldedHeroes = fieldedHeroNames\(heroKeys\)/);
  assert.match(main, /'Loading colony kit and heroes'/);
  assert.match(main, /this\._requestHeroModel\(u\.key\)/);
  assert.match(main, /_requestHeroModel\(name\) \{/);
  const startup = main.slice(main.indexOf('  _ensurePresentation() {'),main.indexOf('  showMenuBackdrop('));
  assert.doesNotMatch(startup, /_loadArt\(|loadMarineKit\(|loadKitCulture\(/);
  // Replays field the recorded heroes through the same mesh path.
  assert.match(main, /const replayHeroes = fieldedHeroNames\(opened\.replay\.leaders\)/);
  assert.match(main, /'Loading replay heroes'/);
});

test('the title screen preloads its own fonts and backdrop', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const weight of [500, 600, 700]) {
    assert.match(html, new RegExp(`<link rel="preload" as="font" type="font/woff2" crossorigin href="assets/fonts/rajdhani-latin-${weight}-normal\\.woff2">`));
  }
  assert.match(html, /<link rel="preload" as="image" href="assets\/crown\/watchman\.webp">/);
  const title = await readFile(new URL('../guild.css', import.meta.url), 'utf8');
  assert.match(title, /#screen-account\.title-screen\.story-home\s*\{[^}]*url\(assets\/crown\/watchman\.webp\)/);
  const briefing = await readFile(new URL('../crown.html', import.meta.url), 'utf8');
  assert.match(briefing, /<link rel="preload" href="assets\/crown\/reels\/gate\.webp" as="image">/);
});
