import test from 'node:test';import assert from 'node:assert/strict';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID as id,levelById} from '../src/config.js';import{Game}from'../src/game.js';import{TerrainField}from'../src/terrain.js';
enableLocalCastleTrial();const l=levelById(id);
test('Pearl Bell: pay one crib and keep the original neighboring breaches; restore both modern and old founding layouts',()=>{const m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='played-SW'));const walls=g.plots.filter(p=>p.ruinSection),p=walls.find(p=>p.name.startsWith('Pearl')&&p.wallWalk.length);assert.equal(walls.length,16);const h=g.heroes[0];h.x=p.cx;h.z=p.cz+.5;const before=g.gold;g.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(g.gold,before-g.tierDef(p,1).cost);let snap=g.snapshot(),r=new Game(m,'normal','scott',snap,id,'campaign');assert.deepEqual(r.plots.filter(p=>p.ruinSection&&p.tier).map(p=>p.id),[p.id]);delete snap.pearlBell;snap.plots=snap.plots.filter(p=>p.id<20);const legacy=new Game(m,'normal','scott',snap,id,'campaign');assert.equal(legacy.plots.length,19);});
test('Pearl Bell: closed passes shelter all four tower footprints, the mine and regular housing; the pearl mill remains exposed',()=>{
 const m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='played-SW'));
 const wards=g.plots.filter(p=>p.ruinSection),busy=new Set(wards.flatMap(p=>p.tiles.map(String))),inside=new Set(),q=[[92,223]];
 for(let i=0;i<q.length;i++){const [x,z]=q[i],k=String(q[i]);if(inside.has(k)||busy.has(k)||!m.isWalkable(x,z)||Math.abs(x-92)>30||Math.abs(z-223)>30)continue;inside.add(k);q.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);}
 const towers=g.plots.filter(p=>p.kind==='tower');for(const t of towers)for(let x=t.x;x<t.x+t.size;x++)for(let z=t.z;z<t.z+t.size;z++)assert.ok(inside.has(String([x,z])));
 for(const p of wards.filter(p=>p.gate))assert.ok(towers.filter(t=>Math.hypot(t.cx-p.cx,t.cz-p.cz)<=g.tierDef(t,1).range).length>=1,p.name);
 const annex = g.plots.find(plot => plot.id === 6 && plot.kind === 'mill');
 assert.deepEqual([annex.x, annex.z], [102, 246]);
 assert.ok(!inside.has(String([annex.x, annex.z])));
 const mine = g.plots.find(plot => plot.kind === 'mine');
 assert.ok(inside.has(String([mine.x, mine.z])));
});
import {pondSurveyOwner} from '../src/castle-pond-survey.js';
test('shared pond survey uses the local living scout, then locks to the founding choice on claim and restore',()=>{
const m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,id,'campaign'),sw=m.sites.find(s=>s.referenceId==='played-SW'),grip=m.sites.find(s=>s.referenceId==='P13');assert.equal(pondSurveyOwner(g,m.sites,sw),'played-SW');assert.equal(pondSurveyOwner(g,m.sites,grip),'P13');assert.equal(pondSurveyOwner(g,m.sites,{...sw,dead:true}),null);assert.equal(pondSurveyOwner(g,m.sites,{x:1,z:1}),null);
for(const [owner,away]of [[sw,grip],[grip,sw]]){const f=new Game(m,'normal','scott',null,id,'campaign');f.foundCity(m.sites.indexOf(owner));assert.equal(pondSurveyOwner(f,m.sites,away),owner.referenceId);const r=new Game(m,'normal','scott',f.snapshot(),id,'campaign');assert.equal(pondSurveyOwner(r,m.sites,away),owner.referenceId);}
});
