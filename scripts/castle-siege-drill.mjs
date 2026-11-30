// Opt-in, local CLI benchmark only. Nothing in the game imports this module.
// These staggered injections are STRESS FIXTURES, not recovered WC3 spawn rules.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {TerrainField} from '../src/terrain.js';
import {CUSTOM_LEVELS} from '../src/config.js';
import {Game} from '../src/game.js';
import {castlePoint} from '../src/castle-reference.js';

const level=CUSTOM_LEVELS.find(l=>l.reconstruction);
const STEP=1/30;
const KEEP_RADIUS=8;
export const SIEGE_TRIALS={
 P01:{name:'North bay island',choke:[.329,.079],fronts:[[.318,.142],[.346,.152]],gather:[[.329,.111],[.329,.091]]},
 'defended-river-fortress':{name:'River fortress peninsula',choke:[.555,.342],fronts:[[.553,.301],[.658,.433]],gather:[[.556,.337],[.628,.418]]},
};
const ROSTER=['runner','walker','runner','walker','brute','spitter','walker','runner','spitter','walker','brute','walker'];
const TIMES=[12,26,40,54];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const rounded=x=>Number(x.toFixed(2));
function registered(map,uv){
 const [x,z]=castlePoint(...uv,map.size);return {x:x+.5,z:z+.5};
}
// Stable local fit to real walkable, reachable ground. No terrain edits.
function floor(g,wanted,radius=7){
 const m=g.map,points=[];
 for(let z=Math.floor(wanted.z)-radius;z<=Math.floor(wanted.z)+radius;z++)for(let x=Math.floor(wanted.x)-radius;x<=Math.floor(wanted.x)+radius;x++){
  if(!m.inBounds(x,z)||!m.isWalkable(x,z)||g.occ[m.idx(x,z)]||!Number.isFinite(g.flow.distAt(x,z)))continue;
  const pt={x:x+.5,z:z+.5};points.push({...pt,d:dist(pt,wanted)});
 }
 points.sort((a,b)=>a.d-b.d||a.z-b.z||a.x-b.x);assert.ok(points.length,'no connected staging ground near '+JSON.stringify(wanted));return points[0];
}
export function runCastleSiegeTrial(site,strategy){
 const s=SIEGE_TRIALS[site];assert.ok(s && ['hold','mobile'].includes(strategy),'unknown scenario');
 const m=new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});
 const g=new Game(m,'normal','scott',null,level.id,'campaign');
 g.foundCity(m.sites.findIndex(p=>p.referenceId===site),0);assert.ok(g.hq);assert.equal(g.nests.length,0);assert.ok(g.zombies.every(z=>!z.wave));const ambientOmitted=g.zombies.length;g.zombies.length=0;assert.equal(g.builders.paused,true);
 const chokePos=registered(m,s.choke);
 const price=p=>g.tierDef(p,1).cost;
 const tower=g.plots.filter(p=>p.kind==='tower').sort((a,b)=>dist({x:a.cx,z:a.cz},chokePos)-dist({x:b.cx,z:b.cz},chokePos)||a.id-b.id)[0];
 const spend=price(tower);assert.ok(g.gold>=spend);g.gold-=spend;g.stats.spent+=spend;assert.ok(g._construct(tower)); // paid, precommissioned fixture
 g._updateFlow(0);
 const choke=floor(g,chokePos),rally=s.gather.map(v=>floor(g,registered(m,v))),fronts=s.fronts.map(v=>floor(g,registered(m,v)));
 const formation=fronts.map(o=>ROSTER.map((_,j)=>floor(g,{x:o.x+((j%4)-1.5)*1.1,z:o.z+(Math.floor(j/4)-1)*1.1},5)));
 const initial=g.units.map(u=>u.key),maxHp=g.hq.hp,watch=g.buildings.find(b=>b.plotId===tower.id),initialTowerHp=watch.hp;
 const issued=[],order=(kind,target)=>{
  if(kind==='mobile')g.exec({t:'stance',s:'guard',p:0});else g.exec({t:'rally',x:target.x,z:target.z,p:0});
  g.exec({t:'horder',k:'move',x:target.x,z:target.z,p:0});issued.push([g.steps,kind,target.x,target.z]);
 };
 if(strategy==='hold')order('hold',choke);else order('mobile',rally[0]);
 const tracked=[],hero=g.heroes[0];let largestStep=0,firstKill=null,clearTime=null,heroDistance=0,minHeroHp=hero.hp;
 let at115=null,elapsed=0;
 const status=()=>({kills:g.stats.kills,living:tracked.filter(a=>!a.b.dead&&a.b.hp>0).length,keepHp:Math.max(0,Math.round(g.hq.hp)),defeat:!!g.over&&!g.won});
 for(let tick=0;tick<30*210&&!g.over;tick++){
  const at=tick/30,w=TIMES.indexOf(at);
  if(strategy==='mobile'&&[22,36,50].includes(at))order('mobile',rally[([22,36,50].indexOf(at)+1)%2]);
  if(w!==-1)for(const [i,type]of ROSTER.entries()){
   const {x,z}=formation[w%2][i],b=g._spawnZombie(type,x,z,true,true);assert.ok(b);const closest=Math.hypot(x-g.hq.cx,z-g.hq.cz);
   tracked.push({b,oldX:x,oldZ:z,closest,crossedAt:closest<KEEP_RADIUS?at:null,done:false});
  }
  const hx=hero.x,hz=hero.z;g.update(STEP);elapsed=rounded(at+STEP);
  heroDistance+=Math.hypot(hero.x-hx,hero.z-hz);minHeroHp=Math.min(minHeroHp,hero.hp);
  for(const a of tracked){if(a.done)continue;const b=a.b;largestStep=Math.max(largestStep,Math.hypot(b.x-a.oldX,b.z-a.oldZ));a.oldX=b.x;a.oldZ=b.z;
   const distance=Math.hypot(b.x-g.hq.cx,b.z-g.hq.cz);a.closest=Math.min(a.closest,distance);
   if(distance<KEEP_RADIUS&&a.crossedAt===null)a.crossedAt=rounded(at+STEP);
   a.done=b.dead||b.hp<=0; // final movement tick counts; never resample corpses
  }
  if(firstKill===null&&g.stats.kills)firstKill=rounded(at+STEP);
  if(tick+1===30*115)at115=status();
  if(at>=TIMES.at(-1)&&!g.zombies.some(z=>!z.dead)){clearTime=rounded(at+STEP);break;}
 }
 if(!at115 && (g.over || clearTime))at115=status(); // terminal result persists at the comparison horizon
 assert.ok(at115,'missing matched-time sample');
 const soldiers=g.units.filter(u=>!u.hero&&!u.dead);
 const crossed=tracked.filter(a=>a.crossedAt!==null);
 const closestKeepDistance=Math.min(...tracked.map(a=>a.closest));
 return{site,name:s.name,strategy,spend,towerId:tower.id,ambientOmitted,startingArmy:initial,waves:TIMES.length,injected:tracked.length,enemyKills:g.stats.kills,
  living:tracked.filter(a=>!a.b.dead&&a.b.hp>0).length,keepRadius:KEEP_RADIUS,closestKeepDistance,insideKeepRadius:crossed.length,firstBreach:crossed.length?Math.min(...crossed.map(a=>a.crossedAt)):null,firstKill,clearTime,
  keepHpLost:rounded(maxHp-Math.max(0,g.hq.hp)),towerHpLost:rounded(initialTowerHp-Math.max(0,watch.hp)),survivingSquad:soldiers.length,
  at115,elapsed,minHeroHp:Math.max(0,rounded(minHeroHp)),heroDistance:rounded(heroDistance),maxEnemyStep:rounded(largestStep),
  assaultTimes:[...TIMES],enemyComposition:[...ROSTER],launchFormation:formation.map(w=>w.map(({x,z})=>[x,z])),launchPoints:fronts.map(({x,z})=>[x,z]),orders:issued,defeat:g.over&&!g.won};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 const sites=process.argv[2]?[process.argv[2]]:Object.keys(SIEGE_TRIALS);const out=[];
 for(const site of sites){for(const tactic of ['hold','mobile']){out.push(runCastleSiegeTrial(site,tactic));console.error(site,tactic,'complete');}}
 process.stdout.write(JSON.stringify(out,null,2)+'\n');
}
