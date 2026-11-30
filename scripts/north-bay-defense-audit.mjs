import {CUSTOM_LEVELS,CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,PLOT_KINDS} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
import {applyCoastalRuinTerrain,coastPoint} from '../src/castle-coastal-ruins.js';
enableLocalCastleTrial();const l=CUSTOM_LEVELS.find(l=>l.id===CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
applyCoastalRuinTerrain(m);const i=m.sites.findIndex(s=>s.referenceId==='P01'),s=m.sites[i],g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(i);
const [cx,cz]=coastPoint(m,.329,.097),row=Math.floor(cz);
function flood(cut){let q=[[s.x,s.z]],v=new Set([m.idx(s.x,s.z)]);for(let j=0;j<q.length;j++){const [x,z]=q[j];for(const [dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,k=m.idx(X,Z);if(!m.inBounds(X,Z)||v.has(k)||!m.isWalkable(X,Z)||cut&&Z===row&&Math.abs(X-cx)<18)continue;v.add(k);q.push([X,Z]);}}return v;}
const dry=flood(true),whole=flood(false);let runs=[],run=[];for(let x=Math.floor(cx)-18;x<=cx+18;x++){if(m.isWalkable(x,row))run.push(x);else if(run.length){runs.push(run);run=[];}}if(run.length)runs.push(run);
let heights={low:0,mid:0,high:0},econ={island:{},mainland:{}};
for(const id of dry){const x=id%m.size,z=Math.floor(id/m.size);if(!m.isBuildable(x,z))continue;const h=m.heightAt(x,z);heights[h<.6?'low':h<1.4?'mid':'high']++;}
for(const p of g.plots){const c=PLOT_KINDS[p.kind];if(p.kind==='hq'||!c?.tiers[0]?.income)continue;const side=dry.has(m.idx(Math.floor(p.cx),Math.floor(p.cz)))?'island':'mainland';econ[side][p.kind]=(econ[side][p.kind]||0)+1;}
const footprints={protected:{},exposed:{}};
for(const p of g.plots){const t=p.coastalSalvage?footprints.exposed:footprints.protected;t[p.kind]=(t[p.kind]||0)+1;}
const [MX,MZ]=coastPoint(m,.329,.125),hero=g.heroes[0],p=g.plots.find(p=>p.coastalSalvage&&p.kind==='mine');
for(const plot of g.plots)if(plot.kind!=='hq')g._construct(plot,true); // maximum-density footprint fixture; not free match construction.
const [tx,tz]=[p.x+p.size+.5,p.z+.5],start=[hero.x,hero.z];g.exec({t:'horder',k:'move',x:tx,z:tz,p:0});
let ticks=0;for(;ticks<2200&&Math.hypot(hero.x-tx,hero.z-tz)>.6;ticks++)g.update(1/30);
if(ticks===2200)throw Error('actual hero order did not reach forward mine');
console.log(JSON.stringify({widths:runs.map(r=>r.length),afterCutReachable:dry.has(m.idx(Math.floor(MX),Math.floor(MZ))),beforeCutReachable:whole.has(m.idx(Math.floor(MX),Math.floor(MZ))),buildableHeightBands:{thresholds:'Low <0.6; middle [0.6,1.4); high >=1.4. Buildable island cells; not maximum footprints.',...heights},economicPlots:econ,footprints,travel:{hero:hero.key,start,goal:[tx,tz],seconds:+(ticks/30).toFixed(2),method:'real move order through fully occupied layout; no enemy injected'},limits:'Exposure means beyond the ford, not historical win rates. No extra path to the Keep.'},null,2));
