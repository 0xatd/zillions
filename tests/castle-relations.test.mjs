import test from 'node:test';
import assert from 'node:assert/strict';
import {newCastleRelations as make, castleCanAttackSeat as hostile, offerCastleAlliance as offer, eliminateCastleSeat as out, castleSideResult as result} from '../src/castle-relations.js';

test('default co-op never acquires PvP targets or a PvP victory condition',()=>{
  for (const mode of [undefined,'coop','campaign']) {
    const s=make(mode,4);
    assert.equal(s,null);assert.equal(hostile(s,0,1),false);assert.equal(result(s),null);
  }
});

test('explicit opt-in: mutual offers, duplicate delivery, independent foes and deterministic rejoin',()=>{
  const s=make('battle-or-ally',4);
  assert.equal(result(s),null);
  for(const to of [0,4,-1,'1',null]) assert.equal(offer(s,0,to),false);
  assert.equal(offer(s,0,1),true);
  assert.equal(hostile(s,0,1),true);assert.equal(offer(s,0,1),false);
  const peer=JSON.parse(JSON.stringify(s));
  for(const t of [s,peer]){
    offer(t,1,0);
    assert.equal(hostile(t,1,0),false);
    offer(t,2,0);offer(t,0,2);assert.equal(hostile(t,0,2),true);
    offer(t,2,1);offer(t,1,2);assert.equal(hostile(t,2,0),false);
    assert.equal(hostile(t,3,2),true);assert.equal(result(t),null);
    out(t,3);assert.equal(hostile(t,3,2),false);
    assert.deepEqual(result(t),{draw:false,winners:[0,1,2]});
  }
  assert.deepEqual(s,peer);
});

test('unclaimed or disconnected seats remain live; explicit mutual wipe draws',()=>{
  const s=make('battle-or-ally',2);
  assert.equal(result(s),null);
  assert.equal(out(s,1),true);assert.equal(out(s,1),false);
  assert.deepEqual(result(s),{draw:false,winners:[0]});
  out(s,0);assert.deepEqual(result(s),{draw:true,winners:[]});
});
