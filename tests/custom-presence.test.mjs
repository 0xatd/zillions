import {test} from 'node:test';
import assert from 'node:assert/strict';
import {OnlineLobby} from '../src/online.js';
test('header source counts unique recent signed-in IDs, never seats or failed reads',async()=>{
 let snapshot, response={data:[{id:'a',handle:'one'},{id:'a',handle:'one'},{id:'b',handle:'two'}]};
 const lobby=new OnlineLobby({onOnline: m=>snapshot=m?.size??null});
 lobby.sb={from(table){assert.equal(table,'profiles');return {select(){return this;},gt(column){assert.equal(column,'last_seen_at');return this;},limit(n){assert.equal(n,100);return response;}};}};
 await lobby.refreshOnline();assert.equal(snapshot,2);assert.ok(lobby.onlineSeenAt);
 response={error:Error('offline')};await assert.rejects(lobby.refreshOnline());assert.equal(snapshot,null);assert.equal(lobby.onlineSeenAt,0);
});
