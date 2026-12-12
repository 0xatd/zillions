// Deterministic colony crew. Jobs use the existing plot actions and costs;
// only travel, prioritisation and the refundable construction escrow live here.
import {PLOT_KINDS, PAY_RADIUS, SIEGE, hiveInterval} from './config.js';
import { constructionTimeLeft } from './plot-presentation.js';
import { BUILDER_ORDERS } from './builder-orders.js';
export { BUILDER_ORDERS } from './builder-orders.js';
import { categoryOf, orderScope, scoreOption } from './builder-planner.js';
import { gameKit } from './wall-kit.js';
// A level running the full wall kit (its own doors, kill-gold and waves)
// starts its crew on Maintain: the builders, not the hero, keep the walls,
// gates and towers standing.
export const kitCrew = (g) => { const kit = gameKit(g); return !!kit && !kit.frame && g.mode !== 'labyrinth'; };
const KIT_KINDS = new Set(['wall', 'tower', 'hq']);
export function supportsBuilderOpening(level, mode) {
 return (mode==='campaign'||mode==='survival'||mode==='battle-or-ally') && !level.laneTest && !level.terrainStudy;
}

export function workforceForBuilding(kind, tier, hasWorkshop) {
 if(kind==='workshop')return {workers:Math.min(4, tier+1),rate:1+Math.min(3,tier)*.25};
 if(kind==='hq'&&!hasWorkshop)return {workers:Math.min(4,tier),rate:1+Math.min(3,tier-1)*.25};
 return {workers:1,rate:1};
}

export function refreshBuilderWorkforce(g, seat=0) {
 const crew=g.commanderBases?g.commanderBases[seat]?.crew:g.builders;
 if(!crew||!g.builderOpening)return;
 const hasWorkshop=g.plots.some(plot=>plot.kind==='workshop'&&g._ownsPlot(seat,plot));
 const best=g.buildings.reduce((result,building)=>{
  if(!building.alive||!g._ownsPlot(seat,building))return result;
  if(building.kind!=='workshop'&&(building.kind!=='hq'||hasWorkshop))return result;
  const plot=g.plots.find(plot=>plot.id===building.plotId);
  const workforce=workforceForBuilding(building.kind,plot?.tier||1,hasWorkshop);
  return workforce.workers>result.workers?workforce:result;
 },{workers:1,rate:1});
 Object.assign(crew,best);
}

export function createBuilders(g,p=0) {
 const h=g.heroes[p], active=g.builderOpening===true, kit=!active&&kitCrew(g);
 const crew={...(g.commanderBases?{ownerSeat:p}:{}),...(active?{workers:1,rate:1}:{}),order:active?'develop':'maintain',paused:!active&&!kit,reserve:10,x:h.x,z:h.z,hp:180,maxHp:180,job:null,route:[],paid:0,replan:0,recover:0,status:active||kit?'Planning':'Paused',frontier:null,branches:{tower:'ask',wall:'ask'},completed:0,spent:0,approved:[],reason:''};
 // A wall-kit hold starts with its own plots approved so Maintain can keep
 // the walls up. Custom Games and story crews wait for the player.
 if(!active&&kit)crew.approved=g.plots.filter(plot=>g._ownsPlot(p,plot)).map(plot=>plot.id).sort((a,c)=>a-c);
 return crew;
}
function open(g,x,z) {const n=g.map.size;return x>=0&&z>=0&&x<n&&z<n&&g.map.isWalkable(x,z)&&(!g.occ[z*n+x]||g.gateIds.has(g.occ[z*n+x]));}
function balance(g,b){return g.commanderBases?g.goldFor(b.ownerSeat):g.gold;}
function credit(g,b,v){if(g.commanderBases)g._creditSeat(b.ownerSeat,v);else g.gold+=v;}
function cancel(g,b) {
 const p=b.job&&g.plots.find(q=>q.id===b.job.id);
 if(p?.work?.owner==='crew'&&!p.work.manualCrew)g.cancelWork(p,'Replanning');
 b.paid=0;b.job=null;b.route=[];b.reason='';
}
export function builderCommand(g,c) {
 if((!g.commanderBases&&c.p!==0)||!g.heroes[c.p]||g.mode==='labyrinth'||g.phase!=='live'||g.over)return;
 const b=g.commanderBases?g.commanderBases[c.p]?.crew:g.builders;if(!b)return;
 if(c.t==='builderOrder'&&Object.hasOwn(BUILDER_ORDERS,c.s)){cancel(g,b);b.order=c.s;b.paused=false;b.replan=0;b.status='Planning';}
 if(c.t==='builderPause'&&typeof c.on==='boolean'){b.paused=c.on;if(c.on)cancel(g,b);b.replan=0;b.status=c.on?'Paused':'Planning';}
 if(c.t==='builderDoctrine'&&['tower','wall'].includes(c.kind)&&(['ask',...(c.kind==='tower'?['ballista','flame']:['shock','bastion'])].includes(c.branch))){cancel(g,b);b.branches[c.kind]=c.branch;b.replan=0;b.status=b.paused?'Paused':'Planning';}
 if(c.t==='builderReserve'&&Number.isInteger(c.gold)&&c.gold>=0&&c.gold<=1000){b.reserve=c.gold;if(balance(g,b)<b.reserve){cancel(g,b);b.status=b.paused?'Paused':'Saving gold';}}
 if(c.t==='builderZone'&&Array.isArray(c.ids)&&typeof c.on==='boolean'){
  const owned=new Set(g.plots.filter(plot=>g._ownsPlot(b.ownerSeat??0,plot)).map(plot=>plot.id));
  const ids=[...new Set(c.ids.filter(id=>Number.isInteger(id)&&owned.has(id)))].sort((a,n)=>a-n).slice(0,400);
  const set=new Set(b.approved||[]);
  for(const id of ids){if(c.on)set.add(id);else set.delete(id);}
  b.approved=[...set].sort((a,n)=>a-n);
  b.replan=0;
  if(!b.paused)b.status='Planning';
 }
}
function threat(g,x,z,r=7) {return g.zombies.some(e=>!e.dead&&e.hp>0&&Math.hypot(e.x-x,e.z-z)<r);}
function local(g,p) {
 if(p.role==='outer'||p.outerDefense!=null||p.nodeId!=null)return false;
 const plan=g.plots.find(q=>q.kind==='hq'&&q.ownerSeat===p.ownerSeat)?.plan;
 const base=plan?.perimeters?.find(q=>q.kind==='base');
 if(base)return Math.hypot(p.cx-base.cx,p.cz-base.cz)<base.radius+2;
 return g.builderOpening&&g.level.castleFlagship&&p.expansionSite==null;
}
function holdingKey(p){return p.keep?`fort:${p.keep.join(',')}`:p.nodeId!=null?`node:${p.nodeId}`:null;}
function established(g,p){
 if(p.nodeId!=null)return p.tier>0&&!p.ruined;
 if(!p.keep)return false;
 return g.plots.filter(q=>q.keep?.[0]===p.keep[0]&&q.keep?.[1]===p.keep[1]&&(q.kind==='wall'||q.outerDefense!=null)).every(q=>q.tier>0&&!q.ruined);
}
// Existing paid structures stay maintainable after a breach; a ruined wall
// must not turn safe owned property back into an unclaimed expansion.
function maintenance(p,a) {return p.tier>0&&(a?.mode==='repair'||a?.mode==='rebuild');}
function frontierSafe(g,p) {
 if(p.nodeId!=null)return g.nodes[p.nodeId]?.owner==='player';
 return g.units.some(u=>!u.dead&&u.hp>0&&Math.hypot(u.x-p.cx,u.z-p.cz)<12);
}
function noBuildingIncome(g) {
 return g.mode === 'survival' && g.economy?.income === 0;
}
function crewAction(g,p,branch){
 const action=g.plotAction(p);
 // Skip automatic purchases and upgrades, including unpaid jobs resumed
 // en route. Keep repairs and direct player orders remain available.
 if (noBuildingIncome(g) && categoryOf(p.kind) === 'economy'
     && !(p.kind === 'hq' && maintenance(p, action))) return null;
 if(action?.mode!=='branch')return action;
 const def=action.nt.options[branch];
 return def?{mode:'build',cost:def.cost,def,branch}:action;
}
function actionKey(p,a){return `${p.id}:${p.tier}:${a.mode}:${p.branch||''}`;}
function waveLength(g) {
 const kit = gameKit(g);
 if (kit?.wavePeriod) return kit.wavePeriod;
 return Math.max(5, hiveInterval(g.threat || 0));
}
// The soonest living hive, named by the compass from the Keep. -z is north.
function threatApproach(g, p) {
 const siege = typeof g.upcomingSiege === 'function' ? g.upcomingSiege() : [];
 const fronts = siege.map(front => front.nest).filter(Boolean);
 if (!fronts.length) {
  const live = (g.nests || []).filter(nest => nest.alive && !nest.offMap)
   .sort((a, c) => (a.musterT || 0) - (c.musterT || 0) || a.id - c.id);
  if (live[0]) fronts.push(live[0]);
 }
 if (!fronts.length) return { cover: 30, label: 'the colony', soon: false };
 let best = fronts[0], distance = Infinity;
 for (const nest of fronts) {
  const span = Math.hypot(nest.x - p.cx, nest.z - p.cz);
  if (span < distance) { distance = span; best = nest; }
 }
 const home = g.plots?.find(plot => plot.kind === 'hq' && (p.ownerSeat == null || plot.ownerSeat === p.ownerSeat)) || g.hq;
 const dx = best.x - (home?.cx ?? p.cx);
 const dz = best.z - (home?.cz ?? p.cz);
 const label = Math.abs(dx) > Math.abs(dz)
  ? (dx > 0 ? 'the east approach' : 'the west approach')
  : (dz < 0 ? 'the north approach' : 'the south approach');
 return { cover: distance, label, soon: siege.some(front => front.seconds != null && front.seconds <= 20) };
}
function criticalRepair(p, ratio) {
 return p.ruined || ratio < (p.kind === 'hq' ? 0.65 : 0.35);
}
function describeCandidate(g, b, p, a) {
 const def = a.def || {};
 const current = p.tier > 0 ? (g.tierDef(p, p.tier)?.income || 0) : 0;
 const mult = (g.economy?.income || 1) * (1 + (g.relicMods?.income || 0));
 const incomeDelta = a.mode === 'repair' || a.mode === 'rebuild' ? 0 : Math.max(0, ((def.income || 0) - current) * mult);
 const approach = threatApproach(g, p);
 const hp = g.plotHpState(p);
 const ratio = hp.maxHp ? hp.hp / hp.maxHp : 1;
 const critical = (a.mode === 'repair' || a.mode === 'rebuild') && criticalRepair(p, ratio);
 const option = {
  id: p.id, kind: p.kind, category: categoryOf(p.kind), mode: a.mode, tier: p.tier, cost: a.cost,
  name: def.name || a.label || PLOT_KINDS[p.kind]?.name || p.kind,
  incomeDelta, dps: (def.dmg || 0) * (def.rof || 0), range: def.range || 0, hp: def.hp || hp.maxHp || 0,
  cover: approach.cover, approach: approach.label, threatSoon: approach.soon,
  production: def.every ? (def.count || 0) / def.every : 0, every: def.every,
  repairRate: def.repairRate || (p.kind === 'workshop' ? 18 : 0),
  distance: Math.hypot(b.x - p.cx, b.z - p.cz), critical, ratio,
 };
 return { ...option, ...scoreOption(option, { period: SIEGE.incomePeriod, waveSeconds: waveLength(g) }) };
}
// Balanced has to field an army before the colony finishes every farm.
// Mix one camp and one tower into each of the first two income builds.
// Count living buildings across the seat, including manual orders. Approval
// still controls what the crew may buy, not what the town already has.
function openingNeeds(plots, noIncome) {
 let income = 0, camps = 0, towers = 0;
 for (const p of plots) {
  if (!p.tier || p.ruined || p.kind === 'hq') continue;
  const category = categoryOf(p.kind);
  if (category === 'economy') income++;
  else if (category === 'troops') camps++;
  else if (p.kind === 'tower') towers++;
 }
 // No farm milestone on these holds. Secure a camp and tower first,
 // then aim for three of each, counting the prebuilt defenses.
 const target = noIncome ? (camps && towers ? 3 : 1) : Math.min(2, income);
 return { camp: camps < target, tower: towers < target };
}

// No automatic irreversible branch choice. The crew skips it and the UI
// reports that the player must choose a specialisation when no other job exists.
// Automatic work never leaves approved ground.
export function builderCandidates(g,b) {
 const choices=[];let branches=false;
 const scope = orderScope(b.order);
 const approved = new Set(b.approved || []);
 const owned=g.commanderBases?g.plots.filter(plot=>g._ownsPlot(b.ownerSeat,plot)):g.plots;
 const needs = g.builderOpening && b.order === 'develop' ? openingNeeds(owned, noBuildingIncome(g)) : null;
 for(const p of owned){
  if(!approved.has(p.id))continue;
  if(!g.firstSiegePlotActionable(p))continue;
  const cat = categoryOf(p.kind);
  const a=crewAction(g,p,b.branches?.[p.kind]);if(!a)continue;
  const inScope = !!cat && scope.categories.has(cat) && (!scope.kinds || scope.kinds.has(p.kind));
  if(a.mode==='branch'){if(inScope)branches=true;continue;}
  const inBase=local(g,p),inHolding=inBase||established(g,p),damage=a.mode==='repair'||a.mode==='rebuild';
  if(!inHolding&&!maintenance(p,a)&&!frontierSafe(g,p))continue;
  if(threat(g,p.cx,p.cz,5))continue;
  const hp=g.plotHpState(p),ratio=hp.hp/Math.max(1,hp.maxHp);
  const critical=damage&&criticalRepair(p,ratio);
  // A falling Keep or a ruin inside the approved area outranks the current focus.
  if(!inScope && !critical)continue;
  if(!cat && !critical)continue;
  if(scope.repairOnly && !damage)continue;
  if(a.mode==='repair'&&b.order!=='maintain'&&!critical&&hp.maxHp-hp.hp<Math.max(30,hp.maxHp*.15))continue;
  if(b.order==='expand'&&!inHolding){
   if(b.frontier&&holdingKey(p)!==b.frontier)continue;
   const keep=p.keep;const needsDefense=keep&&g.plots.some(q=>q.keep?.[0]===keep[0]&&q.keep?.[1]===keep[1]&&q.tier===0&&(q.kind==='wall'||q.outerDefense!=null));
   if(needsDefense&&p.kind!=='wall'&&p.outerDefense==null&&!damage)continue;
  }
  const plan = describeCandidate(g, b, p, a);
  if(kitCrew(g)&&damage&&KIT_KINDS.has(p.kind))plan.score+=(p.ruined?150:Math.round((1-ratio)*100))+(p.gate?40:0);
  let priority = 0;
  if (g.builderOpening && critical) priority = p.kind === 'hq' ? 4 : 3;
  else if (needs?.camp && !p.tier && cat === 'troops') priority = 2;
  else if (needs?.tower && !p.tier && p.kind === 'tower') priority = 1;
  choices.push({p,a,priority,score:plan.score,reason:plan.reason,key:actionKey(p,a),branch:a.branch});
 }
 choices.sort((a,c)=>c.priority-a.priority||c.score-a.score||a.p.id-c.p.id);
 return {choices,branches};
}
function routeTo(g,b,accept) {
 const n=g.map.size,start=(b.z|0)*n+(b.x|0),previous=new Int32Array(n*n).fill(-2),queue=new Int32Array(n*n);let head=0,tail=1,end=-1;
 queue[0]=start;previous[start]=-1;
 while(head<tail){const k=queue[head++],x=k%n,z=k/n|0;if(accept(x+.5,z+.5)){end=k;break;}
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){const nx=x+dx,nz=z+dz,ni=nz*n+nx;if(!open(g,nx,nz)||previous[ni]!==-2)continue;previous[ni]=k;queue[tail++]=ni;}
 }
 if(end<0)return null;if(end===start)return [[start%n+.5,(start/n|0)+.5]];const path=[];for(let k=end;k!==start;k=previous[k])path.push([k%n+.5,(k/n|0)+.5]);return path.reverse();
}
function atWork(g,p,x,z){
 // Stay outside a purchased footprint so completing it cannot bury the crew.
 if(p.kind!=='wall'&&x>=p.x&&x<p.x+p.size&&z>=p.z&&z<p.z+p.size)return false;
 const [px,pz]=g.payPoint(p,{x,z});return Math.hypot(px-x,pz-z)<=Math.min(PAY_RADIUS-.2,2.2);
}
function walk(g,b,dt){
 while(b.route.length&&Math.hypot(b.route[0][0]-b.x,b.route[0][1]-b.z)<1e-6)b.route.shift();
 const target=b.route[0];if(!target)return;
 if(!open(g,target[0]|0,target[1]|0)){b.route=[];b.replan=0;return;}
 const dx=target[0]-b.x,dz=target[1]-b.z,d=Math.hypot(dx,dz),step=Math.min(d,3.4*dt);
 b.x+=dx/d*step;b.z+=dz/d*step;
}
export function crewUpgradeReady(game, crew, plot) {
 return !!crew && !crew.recover && crew.hp > 0 && crew.job?.id === plot.id
  && crew.job.manual === true && atWork(game, plot, crew.x, crew.z)
  && !threat(game, crew.x, crew.z) && !threat(game, plot.cx, plot.cz, 5);
}

export function builderGrowth(game, player, crew) {
 if (!game.builderOpening || !crew) return null;
 const owned = game.plots.filter(plot => game._ownsPlot(player, plot));
 const workshops = owned.filter(plot => plot.kind === 'workshop');
 const facility = (workshops.length ? workshops : owned.filter(plot => plot.kind === 'hq'))
  .sort((a, b) => b.tier - a.tier || Number(a.ruined) - Number(b.ruined) || a.id - b.id)
  .find(plot => !game.plotLocked(plot) && game.firstSiegePlotVisible(plot));
 if (!facility) return null;
 const tier = facility.ruined ? facility.tier : facility.tier + 1;
 const workforce = workforceForBuilding(facility.kind, tier, workshops.length > 0);
 if (workforce.workers <= (crew.workers ?? 1)) return null;
 const name = facility.kind === 'hq' ? 'Keep' : 'Workshop';
 const action = facility.ruined ? 'Rebuild' : facility.tier ? 'Upgrade' : 'Build';
 return { id: facility.id, label: `${action} ${name} · ${workforce.workers} builders` };
}

// The plot holds the paid work. The queue records its order and survives retreat.
function updateManualUpgrade(g, b, dt) {
 const id = b.manualQueue?.[0];
 if (id == null) return false;
 const plot = g.plots.find(candidate => candidate.id === id);
 if (!plot?.work?.manualCrew) return false;
 if (b.job?.id !== id || !b.job.manual) {
  if (b.job) cancel(g, b);
  b.job = { id, manual: true, mode: 'upgrade', cost: plot.work.cost };
  b.replan = 0;
 }
 if (threat(g, plot.cx, plot.cz, 5)) {
  b.route = [];
  b.status = 'Waiting for a clear worksite';
  return true;
 }
 if (!atWork(g, plot, b.x, b.z)) {
  if (!b.route.length && !b.replan) {
   b.route = routeTo(g, b, (x, z) => atWork(g, plot, x, z)) || [];
   if (b.route.some(([x, z]) => threat(g, x, z, 4))) b.route = [];
   if (!b.route.length) b.replan = 2;
  }
  b.status = b.route.length ? 'Travelling' : 'Route blocked';
  walk(g, b, dt);
  return true;
 }
 b.route = [];
 const mode = plot.work.mode;
 b.status = mode === 'repair' ? 'Repairing' : mode === 'rebuild' ? 'Rebuilding' : mode === 'upgrade' || plot.tier ? 'Upgrading' : 'Building';
 if (!b.reason || !b.reason.includes(':')) b.reason = `${b.status} ${PLOT_KINDS[plot.kind]?.name || plot.kind}: player order`;
 return true;
}

// A paid plot is absent from builderCandidates. Another ruin must not
// reset its timer at every replan. A critical Keep can still take priority.
function interruptForEmergency(g, b, p, emergency) {
 if (!emergency || emergency.p.id === p.id) return false;
 if (!g.builderOpening || !['repair', 'rebuild'].includes(p.work?.mode)) return true;
 const hp = g.plotHpState(p);
 if (!criticalRepair(p, hp.hp / Math.max(1, hp.maxHp))) return true;
 if (p.kind === 'hq' || emergency.p.kind !== 'hq') return false;
 const route = routeTo(g, b, (x, z) => atWork(g, emergency.p, x, z));
 return route !== null && !route.some(([x, z]) => threat(g, x, z, 4));
}

export function updateBuilders(g,dt,b=g.builders) {
 const home=g.commanderBases?g.hqFor(b?.ownerSeat):g.hq;if(!b||g.mode==='labyrinth'||g.phase!=='live'||g.over)return;
 b.replan=Math.max(0,b.replan-dt);
 if(b.recover>0){b.recover=Math.max(0,b.recover-dt);b.status='Crew recovering';if(!b.recover){const seat=g._reseat(home.cx,home.cz,8);if(seat){[b.x,b.z]=seat;b.hp=b.maxHp;}else b.recover=2;}return;}
 // A crew caught in melee takes damage and returns to HQ after a recovery
 // delay. No permanent soft-lock and no free replacement gold reward.
 // Opportunistic bites use the enemy's real attack cadence, not invisible
 // proximity DPS. A stunned, resting, or already-engaged enemy cannot hit it.
 for(const e of g.zombies){
  if(e.dead||e.hp<=0||e.state!==2||e.stunT>0||e.windup||e.atkT>0||e.def?.ranged||e.def?.siege||(e.targetU&&!e.targetU.dead))continue;
  if(Math.hypot(e.x-b.x,e.z-b.z)>=.75)continue;
  const ex=e.x|0,ez=e.z|0,bx=b.x|0,bz=b.z|0;
  if(!open(g,ex,ez)||!open(g,bx,bz)||(ex!==bx&&ez!==bz&&(!open(g,ex,bz)||!open(g,bx,ez))))continue;
  e.atkT=.8;b.hp-=Math.max(0,e.def?.dmg||0);
  g.emit({type:'bite',fromId:e.id,fx:e.x,fz:e.z,tx:b.x,tz:b.z,x:b.x,z:b.z,targetScale:.8});
 }
 if(b.hp<=0){cancel(g,b);b.hp=0;b.recover=25;b.status='Crew recovering';return;}
 if(threat(g,b.x,b.z)){
  if(b.job){cancel(g,b);b.replan=0;}b.status='Retreating';
  if(b.replan===0){b.route=routeTo(g,b,(x,z)=>Math.hypot(x-home.cx,z-home.cz)<5&&!threat(g,x,z))||[];b.replan=2;}
  walk(g,b,dt);return;
 }
 if (updateManualUpgrade(g, b, dt)) return;
 if(b.paused){b.status='Paused';return;}
 if(b.hp<b.maxHp&&Math.hypot(b.x-home.cx,b.z-home.cz)<6)b.hp=Math.min(b.maxHp,b.hp+8*dt);
 const heroWork=new Set(g.plots.filter(p=>p.work?.owner==='hero').map(p=>p.id));
 if(b.frontier){const target=g.plots.find(p=>holdingKey(p)===b.frontier);if(!target||established(g,target)||!frontierSafe(g,target))b.frontier=null;}
 let p=b.job&&g.plots.find(p=>p.id===b.job.id);
 const owned=!!(p?.work?.owner==='crew');
 let a=owned?{mode:p.work.mode==='upgrade'?'build':p.work.mode,cost:p.work.cost,branch:p.work.branch}:p&&crewAction(g,p,b.job.branch);
 if(b.job&&( !p||!g._ownsPlot(b.ownerSeat,p)||g.plotLocked(p)||heroWork.has(p.id)||threat(g,p.cx,p.cz,5)||(p&&!b.job.manual&&!(b.approved||[]).includes(p.id))||(!owned&&(!a||a.mode==='branch'||actionKey(p,a)!==b.job.key||(!local(g,p)&&!established(g,p)&&!maintenance(p,a)&&!frontierSafe(g,p))||p.work)))){const reason=p&&g.plotLocked(p)?'Territory lost':p&&(heroWork.has(p.id)||p.work?.owner==='hero')?'Manual work':'Replanning';cancel(g,b);b.status=reason;b.replan=1;p=null;a=null;}
 // Reconsider discretionary work at a bounded cadence when a genuine
 // emergency appears; the interrupted purchase is completely refundable.
 if(b.job&&b.replan===0){
  const emergency=builderCandidates(g,b).choices.find(c=>c.score>800&&(c.a.mode==='repair'||c.a.mode==='rebuild'));
  if(interruptForEmergency(g,b,p,emergency)){cancel(g,b);p=null;a=null;}
  else b.replan=2;
 }
 if(!b.job&&b.replan===0){
  const {choices,branches}=builderCandidates(g,b);let poor=false,blocked=false,saveForRepair=false;
  if(!(b.approved||[]).length){b.replan=2;b.status='Approve an area';b.reason='Approve an area';}
  else{
  for(const c of choices.slice(0,20)){
   if(heroWork.has(c.p.id)||c.p.work)continue;
   const route=routeTo(g,b,(x,z)=>atWork(g,c.p,x,z));if(route===null){blocked=true;continue;}
   if(route.some(([x,z])=>threat(g,x,z,4))){blocked=true;continue;}
   // An unaffordable critical repair waits. A lesser affordable job can
   // still be taken when the repair is not the thing that is failing.
   if(balance(g,b)-b.reserve<c.a.cost){if(c.score>=4000){saveForRepair=true;break;}poor=true;continue;}
   if(b.order==='expand'&&!local(g,c.p)&&!established(g,c.p))b.frontier=holdingKey(c.p);
   if(g.commanderBases && c.p.kind==='outpost' && c.p.ownerSeat==null)c.p.ownerSeat=b.ownerSeat;
   b.job={id:c.p.id,key:c.key,mode:c.a.mode,cost:c.a.cost,branch:c.branch||null,reason:c.reason||''};b.route=route;b.reason=c.reason||'';p=c.p;a=c.a;break;
  }
  b.replan=2;
  if(!b.job){b.status=saveForRepair||poor?'Saving gold':blocked?'Route blocked':branches?'Choose a specialisation':'No eligible work';b.reason=b.status;}
  }
 }
 if(!b.job)return;
 if(!atWork(g,p,b.x,b.z)){
  if(!b.route.length){b.route=routeTo(g,b,(x,z)=>atWork(g,p,x,z))||[];if(!b.route.length){cancel(g,b);b.status='Route blocked';b.replan=2;return;}}
  b.status='Travelling';walk(g,b,dt);return;
 }
 b.route=[];
 if(p.work?.owner==='crew'){b.status=p.work.mode==='repair'?'Repairing':p.work.mode==='rebuild'?'Rebuilding':p.work.mode==='upgrade'||p.tier?'Upgrading':'Building';return;}
 if(p.work){b.job=null;b.route=[];b.replan=1;b.status='Manual work';return;}
 if(balance(g,b)-b.reserve<a.cost){b.status='Saving gold';b.reason=b.job?.reason||'Saving gold';return;}
 if(!g.beginWork(p,{mode:a.mode,cost:a.cost,branch:a.branch||b.job.branch||null,label:a.def?.name},{owner:'crew',player:b.ownerSeat??0})){b.status='Saving gold';return;}
 b.status=a.mode==='repair'?'Repairing':a.mode==='rebuild'?'Rebuilding':p.tier?'Upgrading':'Building';
 if(b.job?.reason)b.reason=b.job.reason;
}
export function placeCrewAtWork(g, crew, plot) {
 const b = crew || g.builders;
 if (!b || !plot) return false;
 const [px, pz] = g.payPoint(plot, { x: plot.cx, z: plot.cz });
 const spots = [[px, pz], [px + 1.2, pz], [px - 1.2, pz], [px, pz + 1.2], [px, pz - 1.2], [plot.x + (plot.size || 1) + 0.3, plot.cz], [plot.cx, plot.z - 0.4]];
 for (const [x, z] of spots) if (atWork(g, plot, x, z)) { b.x = x; b.z = z; break; }
 b.hp = b.maxHp; b.recover = 0; b.route = [];
 b.job = { id: plot.id, manual: true, mode: plot.work?.mode || 'build', cost: plot.work?.cost || 0 };
 return atWork(g, plot, b.x, b.z);
}

// Keep the synchronized planner reason intact. Its payback estimate assumes
// buildings generate gold, which is disabled on Survival holds.
export function builderJobReason(game, crew, plot) {
  if (game.economy?.income === 0 && categoryOf(plot.kind) === 'economy'
      && ['build', 'upgrade'].includes(crew.job?.mode)) {
    const name = game.tierDef(plot, plot.tier + 1)?.name || PLOT_KINDS[plot.kind].name;
    return `${plot.tier ? 'Upgrading' : 'Building'} ${name} · no building income`;
  }
  return crew.reason;
}

export function builderStatus(game, crew = game.builders) {
  if (!crew) return '';
  // The last reason can describe a later order in the queue. Read the
  // current job from its plot without changing the synchronized crew state.
  const id = crew.job?.id ?? crew.manualQueue?.[0];
  if (id == null && crew.status === 'No eligible work' && noBuildingIncome(game)
      && ['economy', 'prosper', 'houses', 'farms', 'industry', 'keep'].includes(crew.order)) {
    return 'No building income · choose Troops and approve a camp';
  }
  const plot = id != null && game.plots.find(candidate => candidate.id === id);
  if (!plot || (!crew.job && !plot.work?.manualCrew)) return crew.status || crew.reason;
  if (plot.work?.manualCrew) {
    const delay = game.crewUpgradeStatus(plot);
    const verb = { build: 'Building', upgrade: 'Upgrading', repair: 'Repairing', rebuild: 'Rebuilding' }[plot.work.mode];
    const detail = delay ? `${Math.ceil(plot.work.cost)} gold paid` : constructionTimeLeft(plot.work, game.workRate(plot.work));
    return `${delay || verb} · ${plot.name || PLOT_KINDS[plot.kind].name} · ${detail}`;
  }
  const work = plot.work?.owner === 'crew' ? plot.work : null;
  const detail = work ? constructionTimeLeft(work, game.workRate(work)) : `${Math.ceil(crew.job.cost)} gold`;
  const lead = builderJobReason(game, crew, plot) || `${crew.status} ${PLOT_KINDS[plot.kind]?.name || plot.kind}`;
  return `${lead} · ${detail}`;
}
