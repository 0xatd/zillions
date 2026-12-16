import test from 'node:test';
import assert from 'node:assert/strict';
import {admit,canStart,choose,lineup,readSeats,swap} from '../src/underkeep/lobby.js';
import {frame,history,accept,input,newRound,queue,substitute,tick,checksum} from '../src/underkeep/round.js';
import {records,result,mastery} from '../src/underkeep/records.js';
import {inviteCode,randomCode} from '../src/underkeep/transport.js';

const initial={seed:19,keys:['sniper','turtle','lina','danny'],bots:[false,true,false,true]};
const copy=p=>JSON.parse(JSON.stringify(p));

test('The Underkeep seats friends together, allows rivals and protects occupied seats',()=>{
  const s=lineup('turtle');
  assert.equal(new Set(s.map(p=>p.key)).size,4);
  assert.equal(admit(s,'sniper'),1);
  assert.equal(choose(s,0,'sniper'),false);
  assert.ok(!canStart(s));
  s[1].ready=true;
  assert.ok(canStart(s));
  assert.ok(swap(s,1,2));
  assert.equal(s[2].key,'sniper');
  assert.ok(!s[2].ready);
  assert.equal(admit(s,'axe'),1);
  assert.equal(admit(s,'lina'),3);
  assert.equal(admit(s,'danny'),-1);
  assert.ok(!swap(s,2,1));
  assert.deepEqual(s,readSeats(copy(s)));
  s[3].key='prototype';
  assert.equal(readSeats(s),null);
});

test('Underkeep invitation accepts only a room ID, never a redirect target',()=>{
  const room=randomCode();
  assert.equal(inviteCode('  '+room+'  '),room);
  assert.equal(inviteCode('https://zillions.taborlin.co/underkeep.html?room='+room),room);
  for (const value of ['?room='+room,'https://example.org/?room='+room,
    'https://example.org/underkeep.html?room=<i>','javascript:underkeep.html?room='+room,room+'!']) {
    assert.equal(inviteCode(value),null);
  }
});

test('Only the channel seat can issue bounded player orders on the next tick',()=>{
  for(const cmd of [null,false,{type:'gold',amount:200},{type:'cast',slot:-1},
    {type:'move',x:NaN,z:1},{type:'move',x:12,z:Infinity},{type:'buy',key:'__proto__'},
    {type:'sell',slot:8},{type:'cast',slot:5,x:8,z:9}]) assert.equal(input(cmd),null);
  assert.deepEqual(input({type:'hold',seat:3,target:45}),{type:'hold'});
  const r=newRound(initial);
  assert.ok(queue(r,2,{type:'buy',key:'tonic',seat:1,price:-1}));
  assert.ok(!queue(r,-1,{type:'stop'}));
  tick(r);
  assert.deepEqual(r.game.heroes.map(h=>h.items),[[],[],['tonic'],[]]);
  for(let i=0;i<6;i++) assert.ok(queue(r,2,{type:'stop'}));
  assert.ok(!queue(r,2,{type:'stop'}));
  assert.ok(queue(r,0,{type:'stop'}));
});

test('Both teams agree on commands, bot cover, reconnect, final outcome and every turn hash',()=>{
  const a=newRound(initial), b=newRound(initial);
  let c;
  for(let i=0;i<18001 && !a.game.outcome;i++) {
    if(i===0) {
      queue(a,0,{type:'attack',x:22,z:16});
      queue(a,2,{type:'buy',key:'tonic'});
      queue(a,2,{type:'attack',x:58,z:16});
    }
    if (i===90) queue(a,0,{type:'cast',slot:0,x:21,z:16});
    if (i===100) queue(a,0,{type:'stop'});
    if (i===110) queue(a,0,{type:'hold'});
    if (i===120) substitute(a,2,true);
    if (i===240) {
      c=newRound(a.initial);
      history(a,p=>assert.ok(accept(c,copy(p))));
      assert.deepEqual(c.game.heroes[2].items,a.game.heroes[2].items);
      substitute(a,2,false);
      queue(a,2,{type:'ping',x:50,z:18});
    }
    if (i===300) {substitute(a,0,true);substitute(a,2,true);}
    tick(a);
    const packet=copy(frame(a));
    assert.ok(accept(b,packet));
    if(c) assert.ok(accept(c,packet));
  }
  assert.ok(a.game.outcome);
  assert.deepEqual(b.game,a.game);
  assert.equal(checksum(c.game),checksum(a.game));
  assert.deepEqual(initial.bots,[false,true,false,true]);
});

test('Ordered resync chunks rebuild a match, skipping or repeating frames fails closed',()=>{
  const r=newRound(initial),dst=newRound(initial);
  for(let i=0;i<400;i++) {
    queue(r,i%2?0:2,{type:'move',x:15.123456789+i%50,z:30});
    tick(r);
  }
  const chunks=[];
  history(r,p=>chunks.push(copy(p)));
  assert.ok(chunks.length>1);
  assert.equal(accept(dst,chunks[1]),false);
  for(const p of chunks) {
    assert.ok(JSON.stringify(p).length<15600);
    assert.ok(accept(dst,p));
    assert.equal(accept(dst,p),false);
  }
  assert.deepEqual(r.game,dst.game);
  assert.ok(!accept(dst,{from:400,to:400,orders:[],hash:1}));
});

test('Device mastery counts an ending once and tolerates private browsing',()=>{
  const g=newRound(initial).game;
  g.outcome={winner:0};
  const entry=result(g,0,'room-one',2);
  const memory=new Map();
  const storage=()=>({getItem:k=>memory.get(k) || null,setItem:(k,v)=>memory.set(k,v)});
  for (const shelf of [records(storage),records(()=>{throw Error('offline');})]) {
    assert.ok(shelf.finish(entry));
    assert.ok(!shelf.finish(entry));
    assert.equal(shelf.load().heroes.sniper.wins,1);
    assert.equal(shelf.load().history.length,1);
    assert.equal(mastery(shelf.load().heroes.sniper.points).remaining,20);
  }
  assert.equal(records(storage).load().history[0].won,true);
  assert.equal(memory.size,1);
});
