import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { TILE } from '../src/config.js';
import { stateHash } from '../src/lockstep-hash.js';
import { UI, upgradePipMarkup } from '../src/ui.js';

const map = () => {
  const size = 48;
  return {
    size, seed: 81818, sites: [], nestSpots: [], nodeSpots: [],
    tiles: new Uint8Array(size * size).fill(TILE.GRASS),
    idx: (x, z) => z * size + x,
    inBounds: (x, z) => x >= 0 && z >= 0 && x < size && z < size,
    isBuildable: (x, z) => x >= 0 && z >= 0 && x < size && z < size,
    isWalkable: (x, z) => x >= 0 && z >= 0 && x < size && z < size,
  };
};

function career(key, upgrades) {
  return new Game(map(), 'normal', [{ k: key, camp: { level: 5, xp: 0, upgrades } }], null, 1);
}

function withDocument(run) {
  const buttons = [];
  const make = () => ({
    className: '',
    classList: { toggle() {} },
    dataset: {},
    innerHTML: '',
    disabled: false,
    onclick: null,
    children: [],
    querySelector() { return make(); },
    appendChild(child) { this.children.push(child); buttons.push(child); return child; },
    setAttribute() {},
  });
  const previous = globalThis.document;
  globalThis.document = { createElement: () => make() };
  try {
    run(make, buttons);
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
  return buttons;
}

function paintPanel(game, hero, choices = null) {
  return withDocument((make, buttons) => {
    const ui = Object.create(UI.prototype);
    ui.root = { querySelector: (sel) => (sel === '#upgradepanel' ? make() : null) };
    ui.cb = {};
    ui._upgradePanelKey = null;
    ui._upgradesOpen = true;
    ui._hudCharacter = null;
    const source = choices
      ? { heroUpgradeChoices: () => choices }
      : game;
    assert.doesNotThrow(() => ui._updateUpgradePanel(source, hero));
    assert.doesNotThrow(() => ui._updateUpgradePanel(source, hero));
  });
}

test('upgrade pips never repeat a negative count', () => {
  assert.equal(upgradePipMarkup(3, 2), '●●');
  assert.equal(upgradePipMarkup(5, 2), '●●');
  assert.equal(upgradePipMarkup(-1, 2), '○○');
  assert.equal(upgradePipMarkup(1, 0), '');
  assert.equal(upgradePipMarkup(4, undefined), '');
  assert.equal(upgradePipMarkup(undefined, undefined), '');
  assert.throws(() => '○'.repeat(2 - 3), /Invalid count value/);
});

test('a saved spell rank of 3 does not crash the upgrade panel or rewrite the career', () => {
  const game = career('alexander', { aura: 3, passive1: 0, passive2: 0, ult: 0 });
  const hero = game.heroes[0];
  assert.equal(hero.skillPoints, 1, 'an unspent point is what opens the panel');
  assert.equal(hero.upgrades.aura, 3);
  const before = stateHash(game);
  const radiusAtThree = game.heroAuraRadius(hero);
  const choices = game.heroUpgradeChoices(hero);
  assert.equal(choices.length, 4);
  for (const choice of choices) {
    assert.ok(choice.rank >= 0 && choice.rank <= choice.max, `${choice.key} rank ${choice.rank} past max ${choice.max}`);
  }
  const first = choices.find((choice) => choice.key === 'aura');
  assert.equal(first.rank, 2);
  assert.equal(first.max, 2);
  assert.equal(stateHash(game), before);
  assert.equal(hero.upgrades.aura, 3, 'the saved rank stays 3');
  assert.equal(game.heroAuraRadius(hero), radiusAtThree);

  game.upgradeHero(0, 'aura');
  assert.equal(hero.upgrades.aura, 3, 'a rank already past the spell cap cannot be bought again');
  assert.equal(stateHash(game), before);

  const buttons = paintPanel(game, hero);
  const pips = buttons.map((button) => button.innerHTML.match(/class="uppips">([^<]*)</)?.[1]);
  assert.deepEqual(pips, ['●●', '○○', '○○', '○○']);

  const hostile = paintPanel(null, { id: 7, skillPoints: 2, def: { name: 'Alexander Thomas' } }, [
    { key: 'aura', icon: '🎯', name: 'Trueflight', desc: 'A shot.', rank: 3, max: 2 },
    { key: 'passive1', icon: '💣', name: 'Kickback', desc: 'A blast.', rank: -4, max: 2 },
  ]);
  const hostilePips = hostile.map((button) => button.innerHTML.match(/class="uppips">([^<]*)</)?.[1]);
  assert.deepEqual(hostilePips, ['●●', '○○']);
});

test('heroes without spell kits still show a saved rank of 3', () => {
  const game = career('scott', { aura: 3, passive1: 0, passive2: 0, ult: 0 });
  const hero = game.heroes[0];
  const aura = game.heroUpgradeChoices(hero).find((choice) => choice.key === 'aura');
  assert.equal(aura.max, 3);
  assert.equal(aura.rank, 3);
  assert.equal(hero.upgrades.aura, 3);
  const buttons = paintPanel(game, hero);
  assert.equal(buttons[0].innerHTML.match(/class="uppips">([^<]*)</)[1], '●●●');
});

test('Rykus can bank a point and inspect the next rank until level four', () => {
  const game = career('sniper', {});
  const hero = game.heroes[0];
  hero.level = 3;
  hero.skillPoints = 2;
  withDocument(make => {
    const panel = make();
    const ui = Object.create(UI.prototype);
    ui.root = { querySelector: () => panel };
    ui._upgradesOpen = true;
    ui._updateUpgradePanel(game, hero);
    assert.match(panel.innerHTML, /Close/);
    game.upgradeHero(0, 'aura');
    assert.equal(hero.skillPoints, 1);
    const hash = stateHash(game);
    ui._updateUpgradePanel(game, hero);
    assert.equal(ui._upgradesOpen, false);
    assert.match(panel.innerHTML, /Next rank at level 4/);
    assert.doesNotMatch(panel.innerHTML, /Choose/);
    assert.equal(stateHash(game), hash);
    hero.level = 4;
    ui._updateUpgradePanel(game, hero);
    assert.match(panel.innerHTML, /Choose/);
    hero.skillPoints = 0;
    ui._upgradesOpen = true;
    ui._updateUpgradePanel(game, hero);
    assert.equal(ui._upgradesOpen, false);
    assert.equal(panel.innerHTML, '', 'no stale open row hiding the tutorial');
  });
});
