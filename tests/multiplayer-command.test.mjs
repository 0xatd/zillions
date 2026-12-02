import test from 'node:test';
import assert from 'node:assert/strict';
import {guestCommand} from '../src/multiplayer-command.js';

test('guest transport seat owns commands; packets cannot impersonate another hero',()=>{
 assert.deepEqual(guestCommand({t:'cast'},2,4),{t:'cast',p:2});
 assert.equal(guestCommand({t:'raise',p:0,id:3},2,4),null);
 assert.equal(guestCommand({t:'focus',p:3,id:7},2,4),null);
 for(const player of [-1,0,4,1.2,NaN]) assert.equal(guestCommand({t:'cast'},player,4),null);
});
test('valid existing guest controls preserve payloads',()=>{
 for(const input of [
  {t:'hdir',x:.6,z:-.8,s:true},{t:'dodge',x:0,z:1},
  {t:'raise',id:4},{t:'raise',id:4,b:'flame'},{t:'unraise',id:4},{t:'stance',s:'attack'},{t:'heroUpgrade',key:'damage'},
  {t:'found',s:2},{t:'drop',i:-1},
  {t:'restoreRuin',id:23},
  {t:'blessing',i:1},{t:'focus',id:27},{t:'focus',id:null},
  {t:'cast'},{t:'towerpri'},{t:'swapset'},
 ]) assert.deepEqual(guestCommand(input,1,2),{...input,p:1});
 assert.deepEqual(guestCommand({t:'raise',id:4,p:1,gold:999999},1,2),{t:'raise',id:4,p:1});
});
test('malformed or host-only commands cannot enter deterministic simulation',()=>{
 for(const input of [null,[],{},'cast',
  {t:'builderOrder',s:'expand'},{t:'builderPause',on:false},{t:'builderReserve',gold:0},{t:'builderDoctrine',kind:'tower',branch:'flame'},
  {t:'hdir',x:Infinity,z:0,s:false},{t:'hdir',x:2,z:0,s:false},
  {t:'hdir',x:0,z:0,s:'true'},{t:'raise',id:-1},{t:'raise',id:1,b:''},{t:'unraise',id:'x'},{t:'stance',s:'teleport'},
  {t:'choose',id:9,b:'defense'},{t:'choose',id:-1,b:'x'},{t:'focus',id:NaN},{t:'focus',id:'8'},
  {t:'restoreRuin',id:2.5},{t:'restoreRuin',id:'23'},{t:'restoreRuin',id:23,p:0},
 ]) assert.equal(guestCommand(input,1,2),null,JSON.stringify(input));
});
test('four seats only; rivals and personal crew commands depend on match rules',()=>{
 const co={commanderBases:[{},{},{},{}]},vs={...co,castleRelations:{}};
 const order={t:'horder',k:'attack',rival:2,x:3,z:4},offer={t:'diplomacy',action:'offer',to:3};
 for(const packet of [offer,order]){
   assert.deepEqual(guestCommand(packet,1,4,vs),{...packet,p:1});
   assert.equal(guestCommand(packet,1,4,co),null);assert.equal(guestCommand(packet,1,5,vs),null);
 }
 const crew={t:'builderDoctrine',kind:'wall',branch:'shock'};assert.deepEqual(guestCommand(crew,1,4,co),{...crew,p:1});
 assert.equal(guestCommand({...crew,branch:'ballista'},1,4,co),null);
});

test('builder focus accepts known orders on personal crews only', () => {
  const focus = { t: 'builderOrder', s: 'towers' };
  const game = { commanderBases: [{}, {}] };
  assert.deepEqual(guestCommand(focus, 1, 2, game), { ...focus, p: 1 });
  assert.equal(guestCommand(focus, 1, 2), null);
  assert.equal(guestCommand({ ...focus, p: 0 }, 1, 2, game), null);
  assert.equal(guestCommand({ ...focus, s: '__proto__' }, 1, 2, game), null);
});
