import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS,levelById,LABYRINTH_LEVELS} from '../src/config.js';
import {customCategory,CUSTOM_CATEGORY_LABEL} from '../src/custom-categories.js';
test('five original missions remain Campaign; a shared campaign mode is not Iron Rain designation',()=>{
 assert.deepEqual(LEVELS.map(l=>l.id),[1,2,3,4,5]);
 for(const l of LEVELS)assert.equal(CUSTOM_CATEGORY_LABEL[customCategory('campaign',levelById(l.id))],'Campaign');
 assert.equal(customCategory('campaign',{name:'Custom Castle Defense'}),'campaign');
 assert.equal(customCategory('campaign',{customCategory:'iron-rain'}),'iron-rain');
 assert.equal(customCategory('survival',levelById(1)),'survival');
 for(const l of LABYRINTH_LEVELS)assert.equal(customCategory('labyrinth',l),'labyrinth');
});
