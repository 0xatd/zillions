import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, order, step, LIMIT, STEP } from '../src/underkeep/sim.js';
import { dist } from '../src/underkeep/sim-field.js';

function plainSnapshot(g) {
  const seen=new Set();
  const encoded=JSON.stringify(g,(_,value)=>{
    if (typeof value==='number') assert.ok(Number.isFinite(value));
    if (value && typeof value==='object') {
      assert.ok(!seen.has(value),'the snapshot must not need reference repair');
      seen.add(value);
    }
    return value;
  });
  const restored=JSON.parse(encoded);
  assert.deepEqual(restored,g);
  return restored;
}

test('human input, pings and bot substitutions give matching results after a JSON snapshot',()=>{
  const opts={seed:3973511962,bots:[true,true,false,true],keys:['axe','lina','vesper','turtle']};
  const live=createMatch(opts);
  let replay=createMatch(opts);
  const inputs={
    0:{type:'attack',x:22,z:16},
    36:{type:'ping',x:40,z:10},
    49:{type:'cast',slot:0,x:39,z:16},
    138:{type:'dodge',x:49,z:19},
    400:{type:'move',x:40,z:10},
    1210:{type:'buy',key:'boots'},
    1260:{type:'ping',x:40,z:54},
    1500:{type:'attack',x:22,z:48},
  };
  for (let i=0;i<1800;i++) {
    for (const g of [live,replay]) {
      if (i===425) g.bots[2]=true;
      if (i===1200) g.bots[2]=false;
      if (inputs[i]) order(g,2,inputs[i]);
      step(g);
    }
    if (i%237===0) replay=plainSnapshot(replay);
  }
  assert.deepEqual(live,replay);
  assert.deepEqual(opts.bots,[true,true,false,true]);
  assert.ok(live.events.length<=72);
});

test('a human in any seat can rally their partner with a map ping',()=>{
  for (let seat=0;seat<4;seat++) {
    const bots=[0,1,2,3].map(i=>i===(seat^1));
    const g=createMatch({bots,seed:5,practiceSeat:seat});
    const ally=g.heroes[seat^1];
    const p={type:'ping',x:seat<2?12:68,z:43};
    assert.ok(order(g,seat,p));
    assert.equal(order(g,seat,p),false);
    assert.ok(g.events.some(e=>e.type==='ping' && e.seat===seat));
    assert.equal(g.pings[1-ally.side],null);
    for (let i=0;i<100;i++) step(g);
    const rally=g.pings[ally.side];
    assert.equal(rally.z,41); // the ping on a wall snaps to the near face
    assert.ok(dist(ally,rally)<1);
    assert.equal(g.practiceSeat,seat);
  }
});

test('both sides extract naturally in seeded four-bot games with no scripted orders',()=>{
  const winners=new Set();
  let stolen=false;
  for (const seed of [12,42]) {
    const g=createMatch({seed,bots:[true,true,true,true]});
    let last=0, carrier=null;
    const types=new Set();
    for (let i=0;i<=LIMIT/STEP && !g.outcome;i++) {
      step(g);
      if (g.seq!==last) {
        for (const e of g.events) if (e.id>last) {
          last=e.id;
          types.add(e.type);
          if (e.type==='pickup' && e.kind==='treasure') {
            if (carrier!==null && carrier!==e.side) stolen=true;
            carrier=e.side;
          }
        }
      }
      if (i%1000===0) plainSnapshot(g);
    }
    assert.ok(g.time<LIMIT && g.outcome);
    assert.match(g.outcome.reason,/brought the treasure home/);
    assert.equal(g.outcome.winner,carrier);
    winners.add(carrier);
    for (const type of ['buy','capture','bank','unlock','summon','break','slain','death','end']) {
      assert.ok(types.has(type),'missing '+type+' in seed '+seed);
    }
  }
  assert.deepEqual(winners,new Set([0,1]));
  assert.ok(stolen);
});
