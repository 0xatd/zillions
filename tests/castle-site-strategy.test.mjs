import assert from 'node:assert/strict';
import test from 'node:test';
import {castleSiteStrategy} from '../src/castle-site-strategy.js';
import {PLOT_KINDS,CUSTOM_LEVELS} from '../src/config.js';
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {compareCastleOpenings} from '../scripts/castle-strategy-audit.mjs';

test('33 saturated openings differ in actual fire, repair and redeployment without resource buffs',()=>{
 const rows=compareCastleOpenings(),r=Object.fromEntries(rows.map(r=>[r.id,r]));
 assert.equal(rows.length,33);assert.equal(new Set(rows.map(r=>r.id)).size,33);
 assert.equal(new Set(rows.map(r=>r.tactic)).size,6);assert.equal(new Set(rows.map(r=>r.startingGold)).size,1);
 for(const s of rows){assert.ok(s.camps.length===3&&s.camps.every(Number.isFinite),s.id);assert.ok(s.mills.every(Number.isFinite),s.id);assert.ok(s.cue.length<=90);}
 assert.ok(r.P01.probes[0].towerShots>=2);assert.equal(r.P01.probes[0].direction,'south');
 assert.ok(r.P09.probes.every(p=>p.towerShots>=1&&Number.isFinite(p.heroSeconds)));assert.equal(r.P09.probes.length,2);
 assert.ok(r.P06.probes[0].heroSeconds>2*r.P06.probes[1].heroSeconds);
 assert.ok(Math.min(...r.P08.mills)>Math.max(...r['played-south-central'].mills)+10);
 assert.ok(r['played-south-central'].probes[0].towerShots>=3);
});

test('legacy and current study saves restore original site, plot identities, geometry and purchases',()=>{
 const l=CUSTOM_LEVELS.find(l=>l.reconstruction),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
 const site=map.sites.findIndex(s=>s.referenceId==='P01'),result=[];
 const data=g=>g.plots.map(({id,kind,x,z,size,tier})=>[id,kind,x,z,size,tier]);
 for(const version of [0,1,2]){
  const g=new Game(map,'normal','scott',null,l.id,'campaign');g.castlePlanVersion=version;g.foundCity(site);
  g._construct(g.plots.find(p=>p.kind==='tower'),true);const s=g.snapshot();if(!version)delete s.castlePlanVersion;
  const restored=new Game(map,'normal','scott',s,l.id,'campaign');
  assert.equal(restored.site,site);assert.equal(restored.castlePlanVersion,version);assert.deepEqual(data(restored),data(g));result.push(data(g));
 }
 assert.notDeepEqual(result[0],result[1]);assert.notDeepEqual(result[1],result[2]);
 assert.deepEqual(result[0].map(p=>p[1]).sort(),result[1].map(p=>p[1]).sort());
});


test('fresh island shoulders cover the crossing from opposite dry banks at unmodified range',()=>{
 const l=CUSTOM_LEVELS.find(l=>l.reconstruction),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
 const i=m.sites.findIndex(s=>s.referenceId==='P01'),g=new Game(m,'normal','scott',null,l.id,'campaign');
 assert.equal(g.castlePlanVersion,2);g.foundCity(i);
 const f=castleSiteStrategy(m,m.sites[i]).primary,X=f.x+.5,Z=f.z+.5,range=PLOT_KINDS.tower.tiers[0].range;
 assert.ok(m.isWalkable(f.x,f.z)&&!m.isBuildable(f.x,f.z));
 const cover=g.plots.filter(p=>p.kind==='tower'&&Math.hypot(X-p.cx,Z-p.cz)<range);
 assert.ok(cover.some(p=>p.cx<X)&&cover.some(p=>p.cx>X));
 for(const p of cover)for(let z=p.z;z<p.z+p.size;z++)for(let x=p.x;x<p.x+p.size;x++)assert.ok(m.isBuildable(x,z));
});
