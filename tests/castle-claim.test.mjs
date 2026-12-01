import test from 'node:test';
import assert from 'node:assert/strict';
import {castleClaimNotes,claimSiteIndex} from '../src/castle-claim.js';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
test('all founding centers resolve their own reviewed scouting decision',()=>{
 enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
 assert.equal(m.sites.length,33);for(const [i,s] of m.sites.entries()){assert.equal(claimSiteIndex(m.sites,s),i);const [name,note]=castleClaimNotes[s.referenceId];assert.ok(name&&note);}
});
test('nearest in overlap, stable tie, exclusive radius and dead scouts',()=>{
 const sites=[{x:0,z:0},{x:6,z:0}],h=x=>({x,z:0});assert.equal(claimSiteIndex(sites,h(3)),0);assert.equal(claimSiteIndex(sites,h(3.01)),1);assert.equal(claimSiteIndex(sites,h(14)),-1);assert.equal(claimSiteIndex(sites,{...h(0),dead:true}),-1);
});
