import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heroChipAllowed, heroIndicator, tilesLabel } from '../src/hero-indicator.js';

// 1280x720 viewport, 40px margin, and a 200px bottom lane standing in for the
// command bar (cx = 640, cy = 360).
const opts = { width: 1280, height: 720, margin: 40, inset: { bottom: 200 } };

test('hero on screen: no chip, even right at the edge', () => {
  assert.equal(heroIndicator({ x: 0, y: 0, z: 0.5 }, opts), null);
  assert.equal(heroIndicator({ x: 0.98, y: -0.99, z: 0.5 }, opts), null);
  assert.equal(heroIndicator({ x: 1, y: 1, z: 0.5 }, opts), null);
});

test('a projected hero covered by HUD still gets a recenter chip', () => {
  const marker = heroIndicator({ x: 0.1, y: -0.8, z: 0.5 }, { ...opts, covered: true });
  assert.equal(marker.y, 520);
  assert.ok(marker.x > 640);
});

test('hero off to the right: chip on the right inset edge, pointing right', () => {
  const m = heroIndicator({ x: 1.4, y: 0, z: 0.5 }, opts);
  assert.equal(m.x, 1280 - 40);
  assert.equal(m.y, 360);
  assert.equal(Math.abs(m.angle), 0);
});

test('hero below the view: chip clears the command bar lane, pointing down', () => {
  const m = heroIndicator({ x: 0, y: -1.5, z: 0.5 }, opts);
  assert.equal(m.y, 720 - 200);
  assert.equal(m.x, 640);
  assert.ok(Math.abs(m.angle - Math.PI / 2) < 1e-9);
});

test('hero up-left: the top and left insets apply', () => {
  const m = heroIndicator({ x: -1.3, y: 0.9, z: 0.5 }, opts);
  // dx = -832, dy = -324: roomX 600 -> scale .721, roomY 320 -> scale .988: hits the left edge first.
  assert.equal(m.x, 40);
  assert.ok(Math.abs(m.y - (360 - 324 * (600 / 832))) < 1e-9);
});

test('diagonal down-right: lands on the first edge the ray meets', () => {
  // dx = 768, dy = 360: roomX 600 -> .781, roomY 160 -> .444: the bottom lane wins.
  const m = heroIndicator({ x: 1.2, y: -1.0, z: 0.5 }, opts);
  assert.equal(m.y, 520);
  assert.ok(Math.abs(m.x - (640 + 768 * (160 / 360))) < 1e-9);
});

test('behind the camera: the mirrored projection flips back to a real direction', () => {
  // Behind and to the camera's right projects to negative x; the chip points right.
  const m = heroIndicator({ x: -1.2, y: 0, z: 1.3 }, opts);
  assert.equal(m.x, 1240);
  assert.equal(Math.abs(m.angle), 0);
  // Directly behind the center there is nothing to point at.
  assert.equal(heroIndicator({ x: 0, y: 0, z: 1.3 }, opts), null);
});

test('distance rounds and the label agrees in singular and plural', () => {
  assert.equal(heroIndicator({ x: 1.4, y: 0, z: 0.5 }, { ...opts, distance: 37.4 }).tiles, 37);
  assert.equal(heroIndicator({ x: 1.4, y: 0, z: 0.5 }, { ...opts, distance: -3 }).tiles, 0);
  assert.equal(tilesLabel(1), '1 tile');
  assert.equal(tilesLabel(12), '12 tiles');
});

test('a viewport too small for the insets, or a non-finite projection, pins nothing', () => {
  assert.equal(heroIndicator({ x: 2, y: 0, z: 0.5 }, { width: 40, height: 40 }), null);
  assert.equal(heroIndicator({ x: NaN, y: 0, z: 0.5 }, opts), null);
  assert.equal(heroIndicator(null, opts), null);
  assert.equal(heroIndicator({ x: 2, y: 0, z: 0.5 }), null);
});

// The integration gate: every condition that hides the chip regardless of
// where the hero is. One live match through the player's own eyes, nothing
// covering the field.
const live = { game: { over: false }, replay: false, preparing: false, intro: null, role: 'player', overlayHidden: true, paused: false };

test('the chip shows for a live match and each gate condition alone hides it', () => {
  assert.equal(heroChipAllowed(live), true);
  assert.equal(heroChipAllowed({ ...live, game: null }), false, 'no match');
  assert.equal(heroChipAllowed({ ...live, game: { over: true } }), false, 'match over');
  assert.equal(heroChipAllowed({ ...live, replay: true }), false, 'replay');
  assert.equal(heroChipAllowed({ ...live, preparing: true }), false, 'battlefield still preparing');
  assert.equal(heroChipAllowed({ ...live, intro: { elapsed: 0 } }), false, 'mission intro');
  assert.equal(heroChipAllowed({ ...live, role: 'spectator' }), false, 'spectator');
  assert.equal(heroChipAllowed({ ...live, overlayHidden: false }), false, 'menu or screen up');
  assert.equal(heroChipAllowed({ ...live, paused: true }), false, 'paused');
  assert.equal(heroChipAllowed(), false, 'no state at all');
});

test('the gate is wired into the frame update and the chip recovers from a direct hide', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const update = main.slice(main.indexOf('_updateHeroIndicator() {'), main.indexOf('_hudInsets() {'));
  assert.match(update, /const show = heroChipAllowed\(\{/, 'the gate lives in one named function');
  for (const key of ['game:', 'replay:', 'preparing:', 'intro:', 'role:', 'overlayHidden:', 'paused:']) {
    assert.ok(update.includes(key), `the gate is fed ${key}`);
  }
  const insets = main.slice(main.indexOf('_hudInsets() {'), main.indexOf('_updateWaveApproach() {'));
  assert.match(insets, /classList\.contains\('hidden'\)/, 'the command bar\'s visibility is read without laying out');
  assert.match(insets, /\|\$\{barsUp \? 'bar' : 'nobar'\}/, 'and is part of the inset cache key, so a hidden bar\'s estimate never sticks');
  assert.match(insets, /r\.top > height \/ 2/, 'only bottom-anchored HUD boxes bound the bottom lane');
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const setter = ui.slice(ui.indexOf('setHeroIndicator(marker) {'), ui.indexOf('suppressPauseVeil() {'));
  assert.doesNotMatch(setter, /_heroIndicatorShown/, 'no shadow flag: visibility follows the DOM');
  assert.match(setter, /classList\.contains\('hidden'\) !== hidden/, 'a marker after hideMatchChrome() brings the chip straight back');
  assert.doesNotMatch(setter, /querySelector\('b'\)\.|querySelector\('small'\)\./, 'the arrow and label are read once, not per frame');
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.hero-indicator:focus-visible \{ outline:2px solid #ffd75e; outline-offset:2px; \}/, 'keyboard focus keeps a visible ring');
});
