import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three.module.js';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById,TILE} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';import {fogVisionSources}from'../src/fog-of-war.js';import{syncWhale,gradeWhale}from'../src/castle-lantern-whale.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),game=s=>new Game(m,'normal','scott',s,l.id,'campaign'),SE=m.sites.findIndex(s=>s.referenceId==='played-SE'),P19=m.sites.findIndex(s=>s.referenceId==='P19');
function move(g,x,z){const h=g.heroes[0];h.x=x;h.z=z;}
function inspect(g,terrain=new T.Group(),v=fogVisionSources(g)){syncWhale({game:g,map:m,terrain},T,v);const root=terrain.userData.lanternWhale;const skeleton=root?.children.filter(n=>n.userData.fossil)||[];return{terrain,root,skeleton,seen:skeleton.filter(n=>root.visible&&n.visible).length};}
test('same natural sight at southeast ridge shows no whale in scout, claim, paid or reload; exploring the whale remains possible',()=>{
 const g=game();move(g,250.6,280.6);const scout=inspect(g);assert.equal(scout.seen,0);assert.equal(scout.skeleton.length,6);
 for(const n of scout.skeleton){const b=new T.Box3().setFromObject(n);assert.ok(b.min.x>264,'western rib invaded the refuge');assert.ok(b.min.z>291,'rib crosses southeast frontage');}
 g.foundCity(SE);move(g,250.6,280.6);const claim=inspect(g,scout.terrain);assert.equal(claim.seen,0);for(const p of g.plots)if(!p.tier)g._construct(p,true);
 assert.equal(inspect(g,scout.terrain).seen,0);const reload=game(g.snapshot());assert.equal(inspect(reload).seen,0);move(reload,274.4,295.5);const visitor=inspect(reload);assert.equal(visitor.seen,6);assert.ok(!visitor.root.children.some(n=>n.userData.plotId!=null));assert.equal(inspect(reload,visitor.terrain,[]).seen,0);
});
test('at the whale, a live scout, owner and reloaded owner retain the landmark within sight; no ribs render outside vision',()=>{
 const g=game();move(g,277.2,295.2);assert.equal(inspect(g).seen,6);g.foundCity(P19);move(g,277.2,295.2);const owner=inspect(g);assert.equal(owner.seen,6);assert.ok(owner.root.children.some(n=>n.userData.plotId!=null));const re=game(g.snapshot());assert.equal(inspect(re).seen,6);assert.equal(inspect(re,owner.terrain,[]).seen,0);
});
test('the whale grader no longer changes original southeast ground classes, pigment or heights',()=>{
 const n=384,tiles=new Uint8Array(n*n).fill(TILE.FOREST),h=new Float32Array(n*n).fill(2),mm={size:n,tiles,ledgeH:h,idx:(x,z)=>z*n+x};
 gradeWhale(mm);for(let z=278;z<=294;z++)for(let x=248;x<=263;x++)if(Math.hypot(x-247,z-279)<Math.hypot(x-286,z-301)){const k=mm.idx(x,z);assert.equal(mm.tiles[k],TILE.FOREST);assert.equal(mm.ledgeH[k],2);assert.equal(mm.whaleDust[k],0);}
});
