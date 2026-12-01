import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
function endpoints(){
 let now=50000;
 const clock={now:()=>now},tick=ms=>now+=ms;
 function method(name){
  const begin=src.search(new RegExp('^  (?:async )?'+name+'\\(','m'));
  const tail=src.slice(begin+1),end=tail.search(/\n  (?:async )?[A-Za-z_]\w*\(/);
  return new Function('Date','performance','NET_STEP','return ({'+src.slice(begin,begin+1+end)+'\n}).'+name)(clock,clock,2);
 }
 const guestPackets=[],share=[],hostPackets=[];
 const peer={send:m=>hostPackets.push(m),sendFast:m=>hostPackets.push(m)};
 const host={peers:[peer],netMode:true,game:{snapshot:()=>({diff:'normal'})},_windowHistory:new Map(),simFrame:180,_sharedMatchFields:()=>({})};
 const guest={_sharedMatch:m=>m,mpRole:'guest',_shareCode:'abc',net:{send:m=>guestPackets.push(m)},_sharePublish:m=>share.push(m),ui:{setWaiting(){},showBanner(){}},loads:0,async startGame(){this.loads++}};
 for(const n of ['_onHostMsg','_sendGuestResync'])host[n]=method(n);
 for(const n of ['_onGuestMsg','_requestMissingWindow','_canAskForSnapshot','_askForSnapshot','_finishRecovery','_recoveryId'])guest[n]=method(n);
 return {host,guest,guestPackets,hostPackets,share,tick};
}
test('lost request/response retry without duplicate costly rebuilds; lost ACK is safe',async()=>{
 const {host,guest,guestPackets,hostPackets,share,tick}=endpoints();
 guest._requestMissingWindow(0);const missing=guestPackets.pop(),id=missing.recovery;assert.ok(id);
 // Lose the first needWindow request. Later fallback is one ID on both transports.
 guest._askForSnapshot(false);assert.equal(share.at(-1).recovery,id);assert.equal(guestPackets.at(-1).recovery,id);
 host._onHostMsg(0,guestPackets.at(-1));host._sendGuestResync(0,share.at(-1).recovery);assert.equal(hostPackets.length,1);
 tick(5999);host._onHostMsg(0,missing);assert.equal(hostPackets.length,1);
 // Lose first response entirely. Repeated window-gap request at TTL returns a fresh response.
 tick(1);host._onHostMsg(0,missing);assert.equal(hostPackets.length,2);const good=hostPackets[1];assert.equal(good.recovery,id);
 await guest._onGuestMsg(good);await new Promise(setImmediate);assert.equal(guest.loads,1);assert.equal(guest.simFrame,180);
 const ack=guestPackets.at(-1);assert.deepEqual(ack,{t:'snapDone',recovery:id});
 // Lost ACK permits a later resend, but guest no longer accepts it.
 tick(6000);host._onHostMsg(0,missing);assert.equal(hostPackets.length,3);
 await guest._onGuestMsg(hostPackets[2]);assert.equal(guest.loads,1);
 host._onHostMsg(0,ack);tick(6000);host._onHostMsg(0,missing);assert.equal(hostPackets.length,3);
 guest._requestMissingWindow(96);assert.notEqual(guest._pendingRecovery,id);
 await guest._onGuestMsg(hostPackets[0]);assert.equal(guest.loads,1,'superseded response cannot overwrite a newer recovery');
});
test('untagged fresh-page catchup still restores; old page tagged reply does not',async()=>{
 const {host,guest,hostPackets}=endpoints();
 await guest._onGuestMsg({t:'resync',recovery:crypto.randomUUID()});assert.equal(guest.loads,0);
 host._sendGuestResync(0);await guest._onGuestMsg(hostPackets[0]);await new Promise(setImmediate);
 assert.equal(guest.loads,1);assert.equal(guest.simFrame,180);
});
