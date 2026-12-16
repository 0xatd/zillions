import { HEROES } from './heroes.js';
import { layout } from './map.js';
import { actor, actors, clear, dist, floor, point, separate, STEP, updateSight, visible } from './sim-field.js';
import { emit, hero, recover, reject, trade } from './sim-economy.js';
import { cast, dodge, zonesTick } from './sim-spells.js';
import { baseTick, checkFocus, heroTick, troopTick } from './sim-combat.js';
import { objectivesTick, prepare } from './sim-objectives.js';
import { botTick } from './sim-bots.js';

export { STEP, visible };
export { objective, LIMIT } from './sim-objectives.js';
export { castError } from './sim-spells.js';

const defaults=['sniper','turtle','danny','vesper'];

// This is the complete match state, including any bot decisions that span
// multiple ticks. Use IDs rather than persistent references to game objects.
export function createMatch({seed=42,keys=[],bots=[],practiceSeat=-1}={}) {
  const g={
    ...layout(), seed:seed>>>0, steps:0, time:0, lastId:100, seq:0,
    practiceSeat:Number.isInteger(practiceSeat) && practiceSeat>=0 && practiceSeat<4 ? practiceSeat : -1,
    bots:defaults.map((_,i)=>bots[i]===undefined ? i!==0 : !!bots[i]),
    heroes:[], units:[], zones:[], drops:[], events:[], pings:[null,null],
    bank:[0,0], outcome:null,
  };
  g.heroes=defaults.map((fallback,i)=>{
    const key=typeof keys[i]==='string' && Object.hasOwn(HEROES,keys[i]) ? keys[i] : fallback;
    return Object.assign(hero(key,i,g.bases[i>>1]),{focusId:null,holdFire:false,holdPosition:false,shotFacing:null});
  });
  prepare(g);
  updateSight(g);
  return g;
}

export function order(g,seat,cmd) {
  if (g.outcome || !cmd || typeof cmd!=='object' || !Number.isInteger(seat) || seat<0 || seat>=4) return false;
  const h=g.heroes[seat];
  h.notice='';
  const {type,x,z,target,slot}=cmd;
  const coords=Number.isFinite(x) && Number.isFinite(z);
  if (type==='buy' || type==='sell' || type==='use') {
    const traded=trade(g,h,cmd);
    if (traded && type==='use') updateSight(g);
    return traded;
  }
  if (type==='ping' && coords) {
    const last=g.pings[h.side];
    if (last?.seat===seat && g.time-last.time<1) return reject(h,'Ping is recharging');
    const p=floor(g,{x,z},h);
    g.pings[h.side]={...p,seat,time:g.time};
    emit(g,'ping',h,{...p,seat,text:h.name+' signals here'});
    return true;
  }
  if (!h.hp) return reject(h,'Wait for respawn');
  if (type==='cast' || (type==='dodge' && coords)) {
    if (h.stun || h.taunt) return reject(h,h.stun?'Stunned':'Taunted');
    const victim=h.target && actor(g,h.target), before=victim && dist(h,victim);
    const done=type==='cast' ? cast(g,h,slot,x,z) : dodge(g,h,point(x,z));
    if (done) {
      g.units=g.units.filter(u=>u.hp>0);
      updateSight(g);
      if (type==='cast' && h.key==='danny' && slot===1) {
        // Vanish should not immediately spend the ambush on an old order.
        h.target=h.focusId=null;
        if (h.goal) h.goal.attack=false;
      } else if (victim && !h.target && clear(g,h,victim) &&
          (dist(h,victim)<=h.range || dist(h,victim)<before)) {
        // Resume after a sidestep or gap closer, never chase back from a retreat.
        h.target=h.focusId=victim.id;
      } else if (!h.target && victim) h.focusId=null;
      checkFocus(g,h);
    }
    return done;
  }
  if (type==='stop' || type==='hold') {
    h.goal=h.target=h.focusId=null;
    h.moving=false;
    h.holdFire=type==='stop';
    h.holdPosition=type==='hold';
    return true;
  }
  if (type==='attack' && target!==undefined) {
    const v=Number.isInteger(target) && actor(g,target);
    if (!v?.hp || v.side===h.side || !visible(g,seat,v)) return reject(h,'No target in sight');
    h.goal=null;
    h.holdFire=h.holdPosition=false;
    h.target=h.focusId=v.id;
    return true;
  }
  if ((type==='attack' || type==='move') && coords) {
    h.holdFire=h.holdPosition=false;
    h.target=h.focusId=null;
    h.goal={...floor(g,{x,z},h),attack:type==='attack'};
    return true;
  }
  return reject(h,'Choose a target');
}

export function step(g) {
  if (g.outcome) return;
  g.time=++g.steps/20;
  while (g.events.length && g.events[0].time+2<g.time) g.events.shift();
  const list=actors(g);
  for (const u of list) recover(g,u);
  zonesTick(g);
  updateSight(g);
  for (const h of g.heroes) if (g.bots[h.seat]) botTick(g,h,order);
  // Rotate first action to avoid permanently awarding same-tick kills to
  // the west side. Humans and bots use the same attack and skill rules.
  for (let i=0; i<4; i++) heroTick(g,g.heroes[(g.steps+i)%4]);
  for (const base of g.bases) baseTick(g,base);
  for (const u of g.units) troopTick(g,u);
  separate(g,list);
  g.units=g.units.filter(u=>u.hp>0);
  objectivesTick(g);
  updateSight(g);
  for (const h of g.heroes) checkFocus(g,h);
}
