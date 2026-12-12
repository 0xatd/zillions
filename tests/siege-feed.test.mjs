import test from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { levelById, SIM_DT } from '../src/config.js';
import { claimTown } from './helpers/claim.mjs';

function recorder(t) {
  const painted = [], banners = [], removed = [];
  const feed = {
    children: [],
    replaceChildren() { this.children = []; },
    appendChild(el) { this.children.push(el); painted.push(el.textContent); },
    removeChild() { this.children.shift(); },
  };
  globalThis.document = { createElement: () => ({}) };
  t.after(() => { delete globalThis.document; });
  t.mock.method(globalThis, 'setTimeout', () => {});
  const ui = {
    root: { querySelector: () => feed },
    nav: { dismissToast: id => removed.push(id) },
    _paintToasts() {},
    showBanner: (text, kind) => banners.push({ text, kind }),
  };
  return { painted, banners, removed, feed, paint: (game, choosingTown = false, player = 0) => UI.prototype._paintMessages.call(ui, game, choosingTown, player) };
}

test('feed paints each append once across trims, repeated text and restarts', t => {
  const { paint, painted, feed } = recorder(t);
  const row = text => ({ text, kind: 'info' });
  const game = { messages: [row('first'), row('same')] };
  paint(game);
  paint(game);
  game.messages.shift();
  game.messages.push(row('same'));
  paint(game);
  game.messages.pop();
  paint(game);
  game.messages = [row('new tail')];
  paint(game);
  game.messages = [{ seq: 1, ...row('numbered') }];
  paint(game);
  game.messages = game.messages.map(m => ({ ...m }));
  paint(game);
  paint({ messages: [row('first')] });
  assert.deepEqual(painted, ['first', 'same', 'same', 'new tail', 'numbered', 'first']);
  assert.equal(feed.children.length, 1);
});

test('a restored Greenfall opening still paints the first siege and forwards the banner once', t => {
  const { paint, painted, banners, removed } = recorder(t);
  const level = levelById(1);
  const make = snap => new Game(new TerrainField(level.seed, level.theme, level), 'normal', 'scott', snap, 1, 'campaign');
  const game = claimTown(make(null));
  paint(game);
  game._construct(game.plots.find(p => p.kind === 'camp_militia'));
  paint(game);
  paint(game);
  assert.equal(painted.filter(text => text.includes('Opening chosen')).length, 1);
  const restored = make(game.snapshot());
  paint(restored);
  assert.match(painted.at(-1), /siege continues/);
  for (let i = 0; i < 330; i++) {
    restored.update(SIM_DT);
    paint(restored);
  }
  assert.equal(restored.firstSiege.stage, 'defend');
  assert.equal(painted.filter(text => text.includes('FIRST SIEGE')).length, 1);
  assert.equal(banners.filter(b => b.kind === 'bad' && b.text.includes('FIRST SIEGE')).length, 1);
  paint(game);
  assert.ok(removed.length);
});

test('Long Siege claim card replaces the competing Build hint only while choosing a town', t => {
  const { paint, painted } = recorder(t);
  const messages = [
    { kind: 'info', t: 0, text: 'Ride to a marked site and use Build to found your city.' },
    { kind: 'warn', t: 0, text: 'Scout warning' },
  ];
  const game = { ironRain: { longSiege: true }, messages };
  paint(game, true);
  paint(game);
  assert.deepEqual(painted, ['Scout warning']);
  paint({ ...game });
  assert.deepEqual(painted.slice(1), messages.map(m => m.text));
});

test('a guest sees their own builder notices and public warnings exactly once', t => {
  const { paint, painted, banners } = recorder(t);
  const game = { messages: [
    { player: 0, kind: 'info', text: 'Other queue' },
    { player: 1, kind: 'info', text: 'My queue' },
    { kind: 'bad', text: 'Public alert' },
    { player: 2, kind: 'info', text: 'Other refund' },
  ] };
  paint(game, false, 1);
  paint(game, false, 1);
  game.messages.push({ player: 1, kind: 'info', text: 'My refund' });
  paint(game, false, 1);
  assert.deepEqual(painted, ['My queue', 'Public alert', 'My refund']);
  assert.deepEqual(banners, [{ text: 'Public alert', kind: 'bad' }]);
});
