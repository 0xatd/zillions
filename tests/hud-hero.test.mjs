import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HERO_SELECT_DOUBLE_MS, commandButtonsHtml, commandRowMode, heroKeyIntent, normalizeCommandActions, unitGridHtml,
} from '../src/hud-commands.js';
import { selectionOrders } from '../src/combat-input.js';
import { defaultBinds, allConflicts, actionFor } from '../src/keybinds.js';

test('select hero is Backtick and does not take a stance key', () => {
  const binds = defaultBinds();
  assert.equal(binds.select_hero, '`');
  assert.deepEqual(['f1', 'f2', 'f3', 'f4'].map((key) => actionFor(binds, key)), [
    'stance_defend', 'stance_follow', 'stance_push', 'stance_rally',
  ]);
  assert.equal(actionFor(binds, '`'), 'select_hero');
  assert.equal(actionFor(binds, ' '), 'camera_center');
  assert.equal(allConflicts(binds).length, 0);
});

test('hero key selects, and a second press inside the window centers', () => {
  assert.equal(heroKeyIntent({ now: 1000, last: 0, alive: true }), 'select');
  assert.equal(heroKeyIntent({ now: 1200, last: 1000, alive: true }), 'select-center');
  assert.equal(heroKeyIntent({ now: 1000 + HERO_SELECT_DOUBLE_MS, last: 1000, alive: true }), 'select-center');
  assert.equal(heroKeyIntent({ now: 1000 + HERO_SELECT_DOUBLE_MS + 1, last: 1000, alive: true }), 'select');
  assert.equal(heroKeyIntent({ now: 500, last: 0, alive: false }), 'center');
});

test('the command row shows build actions instead of stances', () => {
  assert.equal(commandRowMode({}), 'stance');
  assert.equal(commandRowMode({ plotSelected: true }), 'build');
  assert.equal(commandRowMode({ groupOrders: true }), 'build');
  assert.equal(commandRowMode({ buildActions: [{ id: 'wall', label: 'Walls' }] }), 'build');
  const actions = normalizeCommandActions([
    { id: 'walls', label: 'Walls', hotkey: '7', detail: '40 gold', disabled: true },
    null,
  ]);
  assert.equal(actions[0].id, 'walls');
  assert.equal(actions[0].disabled, true);
  const html = commandButtonsHtml(actions);
  assert.match(html, /data-command-id="walls"/);
  assert.match(html, />7</);
  assert.match(html, /Walls/);
  assert.match(html, /disabled/);
});

test('a multi-selection renders one grid cell per unit', () => {
  const html = unitGridHtml([
    { id: 4, name: 'Glaive Guard', icon: '⚔', hp: 100, maxHp: 100 },
    { id: 9, name: 'Repeater Archer', icon: '🏹', hp: 50, maxHp: 100 },
  ]);
  assert.match(html, /data-select-unit="4"/);
  assert.match(html, /data-select-unit="9"/);
  assert.match(html, /Glaive Guard/);
  assert.match(html, /width:50%/);
});

test('an empty selection still orders the hero', () => {
  const orders = selectionOrders({ troops: [], hero: false, k: 'move', x: 3, z: 4 });
  assert.equal(orders.length, 1);
  assert.equal(orders[0].t, 'horder');
  assert.equal(orders[0].k, 'move');
});
