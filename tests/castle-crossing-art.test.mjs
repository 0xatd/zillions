import assert from 'node:assert/strict';
import test from 'node:test';
import '../scripts/resolve-three.mjs';
const { Box3 } = await import('../vendor/three.module.js');
const { buildCastleIndexedBridge } = await import('../src/castle-indexed-art.js');
import { TILE } from '../src/config.js';
test('registered crossing art reads above and below the deck, without extending a parallel crossing',()=>{
 const map=Object.freeze({deckY:()=>2.8,tiles:[TILE.DECK],idx:()=>0,heightAt:()=>.08});
 const bridge=Object.freeze({x0:10,z0:20,x1:10,z1:28,hw:1.2});
 const body=buildCastleIndexedBridge(map,bridge),bounds=new Box3().setFromObject(body);
 assert.ok(bounds.min.z>=19.9 && bounds.max.z<=28.1);
 assert.ok(bounds.min.x>=8.5 && bounds.max.x<=11.5);
 assert.ok(bounds.min.y<1 && bounds.max.y<3.2);
 let meshes=0;body.traverse(m=>{if(m.isMesh)meshes++;});
 assert.ok(meshes<=6,'repeat beam elements must share batches');
});
