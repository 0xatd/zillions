import test from 'node:test';
import assert from 'node:assert/strict';
import { allyStatus } from '../src/ally-card.js';
import { POSTS } from '../src/lane-conquest.js';

test('the ally glance names public landmarks and hides private targets on both sides', () => {
  for (const seat of [0,1,2,3]) {
    const home = { cx:seat<2?10:70,cz:40.5,alive:true,hp:1000 };
    const hero = { hp:35,x:home.cx,z:40.5 };
    const g = { heroes:{[seat]:hero}, hqFor:s=>s===seat && home,
      conquest:{sites:POSTS.map(p=>({...p,radius:4.5}))} };
    assert.equal(allyStatus(g,seat),'At home');
    Object.assign(hero,{ orderX:40,orderZ:57.5 });
    assert.equal(allyStatus(g,seat),'→ South Ford');
    hero.z=57.5;
    hero.x=41;
    assert.equal(allyStatus(g,seat),'South Ford');
    Object.assign(hero,{ orderX:33,orderZ:18,orderId:242,x:23,z:19 });
    assert.equal(allyStatus(g,seat),'In the field');
    hero.raidSeat = seat<2?2:0;
    assert.equal(allyStatus(g,seat),'Siege');
    Object.assign(hero,{ dead:true,reviveT:4.3 });
    assert.equal(allyStatus(g,seat),'Returns in 5s');
  }
});
