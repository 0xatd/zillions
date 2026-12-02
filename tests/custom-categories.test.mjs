import test from 'node:test';
import assert from 'node:assert/strict';
import {CASTLE_FLAGSHIP_ID, LEVELS, levelById, LABYRINTH_LEVELS} from '../src/config.js';
import {customCategory,CUSTOM_CATEGORY_LABEL} from '../src/custom-categories.js';
import {scriptedOpponent} from '../src/custom-map-catalog.js';
import {LANE_TEST_ID, LANE_DUEL_ID} from '../src/lane-test.js';

test('five original missions remain Campaign; a shared campaign mode is not Iron Rain designation',()=>{
 assert.deepEqual(LEVELS.map(l=>l.id),[1,2,3,4,5]);
 for(const l of LEVELS)assert.equal(CUSTOM_CATEGORY_LABEL[customCategory('campaign',levelById(l.id))],'Campaign');
 assert.equal(customCategory('campaign',{name:'Custom Castle Defense'}),'campaign');
 assert.equal(customCategory('campaign',{customCategory:'iron-rain'}),'iron-rain');
 assert.equal(customCategory('survival',levelById(1)),'survival');
 for(const l of LABYRINTH_LEVELS)assert.equal(customCategory('labyrinth',l),'labyrinth');
});

test('scripted enemies match the map and stay separate from computer commanders', () => {
 assert.equal(scriptedOpponent(levelById(CASTLE_FLAGSHIP_ID), 'campaign'), 'Invasion Forces');
 assert.equal(scriptedOpponent(levelById(CASTLE_FLAGSHIP_ID), 'battle-or-ally'), 'Invasion Forces');
 assert.equal(scriptedOpponent(levelById(LANE_TEST_ID), 'campaign'), 'East Outpost');
 assert.equal(scriptedOpponent(levelById(LANE_DUEL_ID), 'campaign'), null);
 assert.equal(scriptedOpponent({ terrainStudy: true, nests: 4 }, 'campaign'), null);
 assert.equal(scriptedOpponent({ castleTrial: true, nests: 0 }, 'campaign'), 'Hive Forces');
 assert.equal(scriptedOpponent(levelById(1), 'campaign'), 'Hive Forces');
 assert.equal(scriptedOpponent(levelById(1), 'survival'), 'Endless Horde');
 assert.equal(scriptedOpponent(LABYRINTH_LEVELS[0], 'labyrinth'), 'Labyrinth Brood');
});
