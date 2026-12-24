import { script, paths, companions } from './chronicle.js';
import { savedItems, KEY_GIFTS, POWERS } from './sim-gear.js';
import { islandMission, readCamp } from './settlement.js';
import { voices } from './voices.js';

export const difficulties={Story:.8,Standard:1,Veteran:1.17};
export const bookKey='zillions:fen:1';

function score(value,ceiling=99999) {
  return Number.isSafeInteger(value) && value>=0 ? Math.min(ceiling,value) : 0;
}

export function newRun(seed,prior) {
  const others=Object.keys(companions).filter(k=>k!==prior?.companion);
  const skip=prior?.records.length===paths.length;
  return {
    seed:seed>>>0,level:prior?.level || 'Story',companion:others[(seed>>>0)%others.length],
    route:skip?['gate','cells']:['gate'],records:skip?[prior.records[0]]:[],
    powers:[],carry:null,after:false,escapes:prior?.escapes || 0,revision:prior?.revision || 0,
  };
}
export function stage(j) {
  if (j.camp) return 'camp';
  if (j.after) return 'result';
  const done=j.records.length;
  if (done===paths.length) return 'end';
  if (done>=2 && j.powers.length<done-1) return 'power';
  if (j.route.length===done) return 'path';
  return done===0?'cover':'brief';
}
export function activeRoom(j) {
  return j.route[j.records.length-Number(j.after)];
}
export function offers(j) {
  // Deterministic draft. Reloading never changes the choice. Offer skills
  // Fen can use now before situational upgrades he has yet to unlock.
  const candidates=POWERS.filter(p=>!j.powers.includes(p.key));
  let bits=j.seed ^ (j.records.length*0x9e3779b9);
  for(let i=candidates.length-1;i>0;i--) {
    bits=(Math.imul(bits,1664525)+1013904223)>>>0;
    const k=bits%(i+1);
    [candidates[k],candidates[i]]=[candidates[i],candidates[k]];
  }
  const ready=p=>p.slot<(j.carry?.level || 1);
  return [...candidates.filter(ready),...candidates.filter(p=>!ready(p))].slice(0,3);
}
export function proceed(j,key) {
  switch(stage(j)) {
    case 'end':
      if (key==='land') return {...j,camp:{nights:0,houses:[]}};
      break;
    case 'result':return {...j,after:false};
    case 'power':
      if (offers(j).some(p=>p.key===key)) return {...j,powers:[...j.powers,key]};
      break;
    case 'path':
      if (paths[j.records.length].includes(key)) return {...j,route:[...j.route,key]};
      break;
  }
  return j;
}
export function missionSetup(j,job) {
  if(j.camp) {
    const m=islandMission(j,job);
    return m?[m,{seed:(j.seed+83*m.night)>>>0,difficulty:difficulties[j.level],
      hero:'sniper',companion:j.companion,powers:j.powers,carry:j.carry,gift:j.gift}]:null;
  }
  if (!['cover','brief'].includes(stage(j))) return null;
  const id=j.records.length+1, first=id===1;
  const key=activeRoom(j), info=script[key];
  return [{
    id, act:1, title:info.title, kind:first?'hold':'delve', duration:first?270:180,
    pattern:Math.max(0,id-2),biome:first?'city':'dungeon',room:key,
    keepName:'River Gate',cargo:'people',bossName:key==='warden'?'The Gaoler':undefined,
    objective:info.goal,flavor:info.shots[0],tip:info.tip,beats:voices(key,companions[j.companion]),
  },{
    seed:first?63374:(j.seed+83*id)>>>0,difficulty:difficulties[j.level],hero:'sniper',
    companion:j.companion,powers:j.powers,carry:j.carry,gift:j.gift,
  }];
}
function report(g) {
  return {kills:g.stats.kills,deaths:g.stats.deaths,gold:g.stats.gold,time:Math.ceil(g.time)};
}
function pack(c,index) {
  if(!Array.isArray(c?.items)) return null;
  const carry={items:savedItems(c.items)};
  if(index>=2) Object.assign(carry,{gold:score(c.gold),xp:score(c.xp),level:score(c.level,8)||1});
  return carry;
}
// Rebuild a single room at its entrance. Old records predate entry packs,
// so only those rooms borrow the current loadout. Never copy camp or a
// pending decision into the replay.
export function replayMission(j,index) {
  if(!Number.isInteger(index) || index<0 || index>=j.records.length) return null;
  const entry=j.records[index].entry;
  const replay={...newRun(j.seed),companion:j.companion,level:j.level,
    route:j.route.slice(0,index+1),records:j.records.slice(0,index),
    powers:j.powers.slice(0,Math.max(0,index-1)),
    carry:index?pack(entry ?? j.carry,index):null};
  if(index>=2 && j.gift) replay.gift=j.gift;
  return replay;
}
export function record(j,g) {
  if(g.outcome!=='won') return j;
  if(j.camp) {
    const plan=islandMission(j,g.mission.job);
    if(!plan || g.room!=='coast' || plan.night!==g.mission.night || !g.coast?.built) return j;
    const {level,items,xp,gold}=g.hero;
    const houses=plan.houses;
    if(houses.length<3) houses.push(plan.job);
    return {...j,carry:{level,xp,gold,items:savedItems(items)},camp:{nights:Math.min(plan.night,999999),houses}};
  }
  if(!missionSetup(j) || g.mission.room!==activeRoom(j)) return j;
  const {level,items,xp,gold}=g.hero;
  const cleared=report(g);
  if(j.records.length) cleared.entry=pack(j.carry,j.records.length) || {items:[]};
  const next={...j,after:true,records:[...j.records,cleared]};
  // The escape has its own level and purse. Fen keeps his pack at the gate.
  next.carry={items:savedItems(items)};
  if(j.records.length) Object.assign(next.carry,{level,xp,gold});
  if (g.room==='cells' && g.gift) next.gift=g.gift;
  if(next.records.length===paths.length) next.escapes++;
  else if(paths[next.records.length].length===1) next.route=[...j.route,paths[next.records.length][0]];
  return next;
}

export function readJourney(value) {
  // Reject malformed routes as a unit, so no unchecked strings reach UI
  // templates, inventory, dialogue lookup or a room's simulation options.
  if (!value || !Number.isInteger(value.seed) || !Array.isArray(value.records) ||
      !Array.isArray(value.powers) || !Array.isArray(value.route)) return null;
  const j=newRun(value.seed);
  if(Object.hasOwn(companions,value.companion)) j.companion=value.companion;
  if(Object.hasOwn(difficulties,value.level)) j.level=value.level;
  j.revision=score(value.revision,Number.MAX_SAFE_INTEGER);
  j.escapes=score(value.escapes);
  const n=value.records.length;
  if (n>paths.length || value.route.length<n || value.route.length>n+1) return null;
  if (n<paths.length && paths[n].length===1 && value.route.length===n) return null;
  if (!value.route.every((key,i)=>paths[i]?.includes(key))) return null;
  j.route=[...value.route];
  if(n>=2 && typeof value.gift==='string' && Object.hasOwn(KEY_GIFTS,value.gift)) j.gift=value.gift;
  for (const [index,r] of value.records.entries()) {
    if (!r || typeof r!=='object') return null;
    const result={kills:score(r.kills),deaths:score(r.deaths),time:score(r.time),gold:score(r.gold)};
    const entry=index && pack(r.entry,index);
    if(entry) result.entry=entry;
    j.records.push(result);
  }
  j.after=n>0 && value.after===true;
  const count=Math.min(4,Math.max(0,n-1));
  if(value.powers.length>count || value.powers.length<count-Number(n>=2 && n<paths.length)) return null;
  for (const p of value.powers) {
    if (!POWERS.some(info=>info.key===p) || j.powers.includes(p)) return null;
    j.powers.push(p);
  }
  // Older gate checkpoints and a fresh New escape have no saved pack.
  const c=value.carry;
  if(n>=2 || (n===1 && c!=null)) {
    j.carry=pack(c,n);
    if(!j.carry) return null;
  }
  if(n===paths.length && !j.after) {
    const camp=readCamp(value.camp);
    if(camp)j.camp=camp;
  }
  return j;
}

// Each slot is independent. A stale tab reloads the newer checkpoint
// rather than overwriting a completed room or rerolling a companion.
export function library(storage) {
  const memory=new Map();
  let local=true;
  function load(slot) {
    if (!local) return memory.get(slot) || null;
    try {
      const raw=storage().getItem(bookKey+':'+slot);
      if(!raw) return null;
      let j;
      try {j=readJourney(JSON.parse(raw));} catch {return null;}
      if(j) memory.set(slot,j);
      return j;
    } catch {local=false; return memory.get(slot) || null;}
  }
  function select(slot) {
    try {if(local) storage().setItem(bookKey+':selected',String(slot));} catch {local=false;}
  }
  function active() {
    try {const n=Number(storage().getItem(bookKey+':selected'));return [1,2,3].includes(n)?n:1;}
    catch {local=false;return 1;}
  }
  function save(slot,next) {
    const fresh=load(slot);
    if (fresh && fresh.revision!==next.revision) return fresh;
    const j={...next,revision:next.revision+1};
    memory.set(slot,j);
    if(local) {
      try {storage().setItem(bookKey+':'+slot,JSON.stringify(j));}
      catch {local=false;}
    }
    return j;
  }
  return {active,select,load,save,get saved(){return local;}};
}
