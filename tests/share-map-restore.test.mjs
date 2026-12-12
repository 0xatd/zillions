import test from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui.js';
import { CASTLE_FLAGSHIP_ID } from '../src/config.js';

test('campaign progress arriving after a custom invite keeps the restored map and room controls', () => {
  const ui = Object.create(UI.prototype);
  const rebuilt = [];
  ui._buildLevelRow = cleared => {
    rebuilt.push(cleared);
    ui.selectedLevel = cleared + 1;
  };
  ui._shareLive = true;
  ui._customBattle = true;
  for (const level of [CASTLE_FLAGSHIP_ID, 3]) {
    ui.selectedLevel = level;
    ui.setCampaign(0); // local profile at boot
    ui.setCampaign(4); // later auth sync
    assert.equal(ui._campaignCleared, 4);
    assert.equal(ui.selectedLevel, level);
    assert.deepEqual(rebuilt, []);
  }
  ui._shareLive = false;
  ui.setCampaign(4);
  assert.deepEqual(rebuilt, [4]);
  ui._customBattle = false;
  ui._shareLive = true;
  ui.setCampaign(2);
  assert.deepEqual(rebuilt, [4, 2]);
});
