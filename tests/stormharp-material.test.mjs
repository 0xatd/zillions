import test from 'node:test';import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
const {groundControl}=await import('../src/environment-art.js');
import {TILE} from '../src/config.js';
test('Broken Choir wear erodes a squared soil mask without changing tiles or neighboring materials',()=>{
 const N=384,tiles=new Uint8Array(N*N).fill(TILE.GRASS);
 for(let z=40;z<49;z++)for(let x=239;x<248;x++)tiles[z*N+x]=TILE.PATH;
 const m={size:N,tiles,referenceStudy:true,theme:{castleStorySurfaces:true}},before=groundControl(m);m.stormHarpYard=true;
 const after=groundControl(m),at=(t,x,z)=>t.image.data[(z*N+x)*4];
 assert.equal(at(before,243,44),255);assert.ok(at(after,243,44)<85);
 assert.ok(at(after,236,43)>at(before,236,43),'the worn approach extends beyond the old rectangle');
 assert.equal(at(before,212,50),at(after,212,50));assert.equal(tiles[44*N+243],TILE.PATH);
 before.dispose();after.dispose();
});
