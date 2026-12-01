import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reapStaleSeats} from '../src/share-link.js';
const src=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const fn=new Function('reapStaleSeats','return ({'+src.slice(src.indexOf('  _reapShareSeats('),src.indexOf('  _dropShareHand('))+'})._reapShareSeats')(reapStaleSeats);
test('launch tolerates missing guest heartbeats during battlefield construction but eventually reaps',()=>{
 const host={id:'host',host:true}, guest={id:'guest',joinedAt:Date.now()-35000};
 const app={mpRole:'host',_shareLobby:{seats:[host,guest]},_shareBeginNeed:new Set(['guest']),_shareBeginAt:Date.now()-30000,_shareOpenIds:()=>new Set(),_cancelShareBegin(){this.cancelled=true},_dropShareHand(){},_renderShareHost(){}};
 fn.call(app); assert.equal(app._shareLobby.seats.length,2);assert.ok(!app.cancelled);
 app._shareBeginAt-=65000;fn.call(app);assert.equal(app._shareLobby.seats.length,1);assert.ok(app.cancelled);
});
