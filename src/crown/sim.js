import { layout, walkPoint, updateSight, separate } from './sim-field.js';
import { refreshStats, emit, trade } from './sim-gear.js';
import { spawn, ability, foe, checkFocus, heroTick, troopTick, towersTick, zonesTick } from './sim-combat.js';
import { dungeon, enter, delveTick, allyTick } from './sim-delve.js';
import { prepare, muster, goals } from './sim-missions.js';

export { ITEMS, POWERS, skills, getPrice } from './sim-gear.js';
export const STEP = 1/20;
// Live snapshots include positions on the new bridge grid. Campaign
// checkpoints are stored separately by journey.js and remain compatible.
const VERSION = 2;

export function createBattle(mission,options={}) {
  const m = { id:1,act:1,pattern:0,kind:'hold',duration:270, ...mission };
  const delve=m.kind==='delve';
  const hero = !delve && ['sniper','danny','turtle'].includes(options.hero) ? options.hero : 'sniper';
  const seed = (options.seed ?? 42) >>> 0;
  const choices={...options.choices};
  const previous = [5,10,15,20,25].filter(id=>id<m.id).map(id=>choices[id]);
  const difficulty = Math.max(.5,Math.min(1.5,Number(options.difficulty)||1));
  const relics = [...(options.relics || [])];
  const g = {
    version:VERSION, mission:m, seed, rng:seed^m.id, relics, choices, difficulty,
    aid:previous.filter(v=>v==='aid').length, force:previous.filter(v=>v==='force').length,
    scale:(1+.055*(m.act-1))*difficulty, steps:0, time:0, remainder:0, lastId:0, seq:0,
    units:[], structures:[], wards:[], zones:[], brush:[], events:[], log:[],
    wave:0, nextWave:25, lane:1, breaches:0, notice:'', outcome:null, reason:'',
    count:0, stats:{gold:0,kills:0,deaths:0,assists:0,bosses:0,captains:0,waves:0,saved:0,posts:0},
  };
  if (delve) dungeon(g,options);
  else layout(g);
  const h=g.hero=spawn(g,'hero',m.kind==='hold' ? g.lanes[1] : 40,m.kind==='hold' ? 42 : delve ? 55 : 44);
  Object.assign(h,{ key:hero, gold:relics.includes('ledger') ? 80 : 30, earned:0, kills:0,
    assists:0,deaths:0,streak:0,swings:0, level:1,xp:0,mana:160,cd:[0,0,0,0],dodgeCd:0,
    items:[],itemCd:{},respawn:0,goal:null,focusId:null,holdFire:false,holdPosition:false,shotFacing:null });
  refreshStats(g);
  if (delve) enter(g,options);
  else prepare(g);
  updateSight(g);
  return g;
}

// JSON removes aliasing. Rebind every convenience reference to the live
// unit or structure before accepting orders or advancing a restored clock.
export function restore(snapshot) {
  const g=JSON.parse(typeof snapshot==='string' ? snapshot : JSON.stringify(snapshot));
  if (g?.version!==VERSION) throw Error('This campaign save is incompatible.');
  g.hero=g.units.find(u=>u.kind==='hero');
  if (g.room) g.companion=g.units.find(u=>u.kind==='companion');
  else g.keep=g.structures.find(s=>s.kind==='keep' && !s.side);
  if (g.wagon?.hp) g.wagon=g.units.find(u=>u.kind==='wagon');
  if (!g.hero || !(g.room ? g.companion : g.keep)) throw Error('Incomplete campaign battle.');
  return g;
}

export function order(g,cmd) {
  if (!cmd || g.outcome) return false;
  const h=g.hero;
  g.notice='';
  const {type,x,z,target,key,slot}=cmd;
  const pointGiven=Number.isFinite(x) && Number.isFinite(z);
  if (['buy','sell','use'].includes(type)) {
    if (!trade(g,cmd)) return false;
  } else if (!h.hp) return false;
  else if (type==='cast' || type==='dodge') {
    if (!ability(g,cmd)) return false;
  } else if (type==='stop' || type==='hold') {
    h.goal=h.target=h.focusId=null;
    h.moving=false;
    h.holdFire=type==='stop';
    h.holdPosition=type==='hold';
  } else if (type==='attack' && Number.isInteger(target)) {
    const actor=foe(g,target);
    if (!actor) return false;
    h.holdFire=h.holdPosition=false;
    h.focusId=h.target=target;
    h.goal=null;
    emit(g,'order',actor,{action:type,target,side:0});
  } else if ((type==='attack' || type==='move') && pointGiven) {
    h.goal={...walkPoint(g,h,x,z),attack:type==='attack'};
    h.target=null;
    h.focusId=null;
    h.holdFire=h.holdPosition=false;
    emit(g,'order',h.goal,{action:type});
  } else return false;
  const record={type};
  if (pointGiven) Object.assign(record,{x,z});
  if (Number.isInteger(target)) record.target=target;
  if (Number.isInteger(slot)) record.slot=slot;
  if (typeof key==='string') record.key=key;
  g.log.push([g.steps,record]);
  return true;
}

function tick(g) {
  g.notice='';
  g.steps++;
  g.time=g.steps*STEP;
  if (!g.room) muster(g);
  for (const u of g.units) if (u.shield && u.coverUntil<=g.time) u.shield=0;
  zonesTick(g);
  updateSight(g);
  heroTick(g,STEP);
  if (g.room) allyTick(g,STEP);
  else towersTick(g);
  for (const u of g.units) if (u!==g.hero && u!==g.companion) troopTick(g,u,STEP);
  separate(g,g.units);
  if (g.room) delveTick(g,STEP);
  else goals(g,STEP);
  g.units=g.units.filter(u=>u.hp>0 || u===g.hero || u===g.companion);
  checkFocus(g);
}

export function advance(g,dt) {
  if (g.outcome || !Number.isFinite(dt) || dt<=0) return;
  g.remainder+=dt;
  while (!g.outcome && g.remainder+1e-9>=STEP) {
    g.remainder-=STEP;
    tick(g);
  }
  if (g.outcome || Math.abs(g.remainder)<1e-9) g.remainder=0;
}
