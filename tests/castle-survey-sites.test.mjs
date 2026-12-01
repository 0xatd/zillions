import test from 'node:test';
import assert from 'node:assert/strict';
import {TerrainField} from '../src/terrain.js';
import {CUSTOM_LEVELS} from '../src/config.js';
import {Game} from '../src/game.js';
import {DEFENDED_CASTLE_SITES,RECOVERED_BASE_PINGS} from '../src/castle-survey-sites.js';

const l=CUSTOM_LEVELS.find(x=>x.reconstruction);
const map=()=>new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
test('defended adaptation sites append to the historic study save indexes',()=>{
 const m=map();
 const ids=['played-SE','played-south','P01','P02','P03','P04','P05','P06','P07','P08','P09','P10','P11','P12','P13','P14','P15','P16','P17','P19','P20','P21','P22','P23','played-SW','played-south-central'];
 assert.deepEqual(m.sites.map(s=>s.referenceId),[...ids,...DEFENDED_CASTLE_SITES.map(s=>s.id),'P25','P26','P27','P18']);
 assert.equal(m.referenceCandidates.length,28);
 for(const p of RECOVERED_BASE_PINGS){const candidate=m.referenceCandidates.find(c=>c.id===p.id);assert.ok(candidate);
  assert.ok(m.sites.some(s=>s.referenceId===(p.representedBy||p.id)));
 }
 assert.equal(new Set(m.sites.map(s=>s.name)).size,m.sites.length);
});
for(const id of [...DEFENDED_CASTLE_SITES.map(s=>s.id),'P25','P26','P27','P18'])test(`${id}: fits an HQ, camp and exit without substituting a player tower grid`,()=>{
 const m=map(),i=m.sites.findIndex(s=>s.referenceId===id),s=m.sites[i];
 assert.ok(s&&Math.hypot(s.x-s.referenceCenter[0],s.z-s.referenceCenter[1])<(id==='P18'?8:6));
 const g=new Game(m,'normal','scott',null,l.id,'campaign'),before=m.tiles.slice();
 g.foundCity(i,0);
 assert.ok(g.hq&&g.plots.some(p=>p.kind==='camp_militia'));
 assert.equal(g.plots.filter(p=>p.kind==='tower'&&p.tier>0).length,0);
 for(const p of g.plots)for(let z=p.z;z<p.z+p.size;z++)for(let x=p.x;x<p.x+p.size;x++)assert.ok(m.isBuildable(x,z));
 const seen=new Set(),q=[[s.x,s.z+3]];let maxDist=0;
 for(let j=0;j<q.length;j++){const [x,z]=q[j];
  if(!m.isWalkable(x,z)||g.occ[z*m.size+x]||seen.has(z*m.size+x))continue;
  seen.add(z*m.size+x);maxDist=Math.max(maxDist,Math.hypot(x-s.x,z-s.z));
  if(maxDist>24)break;
  for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]])q.push([x+dx,z+dz]);
 }
 assert.ok(maxDist>24,'HQ blocks the only exit');
 const restored=new Game(map(),'normal','scott',g.snapshot(),l.id,'campaign');
 assert.equal(restored.map.sites[restored.site].referenceId,id);
 assert.deepEqual(m.tiles,before);
});
