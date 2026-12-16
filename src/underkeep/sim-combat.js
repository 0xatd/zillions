import { actor, actors, clear, closest, dist, facing, place, walk } from './sim-field.js';
import { body, emit, heal, hit, zone } from './sim-economy.js';
import { inflict } from './sim-spells.js';

const hostile=(u,v)=>v && v.hp>0 && v.side!==u.side && !v.hidden;

function strike(g,u,v) {
  u.facing=facing(u,v);
  if (g.time+1e-6<u.attack+u.interval) return;
  const ambush=!!u.vanish;
  u.attack=g.time;
  // The release keeps its own bearing even as the next move turns the hero.
  if (u.kind==='hero') u.shotFacing=u.facing;
  const cover=u.hidden;
  u.vanish=0;
  u.hidden=false;
  u.reveal=1.5;
  emit(g,'strike',u,{target:v.id,tx:v.x,tz:v.z});
  let damage=u.damage;
  if (u.kind==='hero') {
    u.swings++;
    if (!(u.swings%4) && (u.items.includes('talon') || u.items.includes('oath'))) damage*=2;
    if (u.key==='danny') {
      if (ambush) damage*=3;
      if (v.curse) {
        damage+=19;
        u.mana=Math.min(u.maxMana,u.mana+8);
      }
    }
    if (u.key==='sniper' && cover) inflict(v,'slow',2);
  }
  const dealt=hit(g,u,v,damage);
  if (!dealt || u.kind!=='hero') return;
  const drain=u.drain+(u.key==='axe' && u.hp<.5*u.maxHp ? .4 : 0);
  if (drain) heal(g,u,dealt*drain);
  if (u.key==='turtle') {
    for (const w of actors(g)) {
      if (w!==v && w.side!==u.side && w.hp && dist(v,w)<=3 && clear(g,v,w)) hit(g,u,w,damage*.5);
    }
  }
  if (u.key==='vesper' && !(u.swings%3)) {
    const ally=actors(g).filter(w=>w.hp && w.side===u.side && dist(u,w)<=10)
      .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
    heal(g,ally,48,u.id);
  }
}

function engage(g,u,v) {
  if (dist(u,v)<=u.range && clear(g,u,v)) strike(g,u,v);
  else walk(g,u,v);
}

function taunted(g,u) {
  if (!u.taunt) return false;
  const v=actor(g,u.tauntedBy);
  if (!hostile(u,v)) { u.taunt=0; return false; }
  engage(g,u,v);
  return true;
}

export function checkFocus(g,h) {
  if (!h.hp) {
    h.holdFire=h.holdPosition=false;
    h.target=h.focusId=null;
    return;
  }
  if (h.target && !hostile(h,actor(g,h.target))) h.target=null;
  if (h.focusId && !hostile(h,actor(g,h.focusId))) h.focusId=null;
}

function automatic(g,h) {
  if (h.holdFire || (!h.goal && (h.vanish || (h.hidden && !h.holdPosition)))) return null;
  const reach=h.goal ? Math.max(6,h.range) : h.range;
  // Incidental enemies may enter melee reach during a march. A fleeing
  // opponent may not drag an attack-move away from its destination.
  const test=(v,d)=>hostile(h,v) && clear(g,h,v) &&
    (d<=h.range || (h.goal && dist(v,h.goal)<dist(h,h.goal)));
  const old=h.focusId && actor(g,h.focusId);
  const keep=old && dist(h,old)<=reach && test(old,dist(h,old));
  if (keep && old.kind==='hero') return old;
  const rival=closest(g.heroes,h,test,reach);
  if (rival) return rival;
  const v=keep ? old : closest(g.units,h,test,reach);
  if (v?.warded) return closest(g.units,h,(u,d)=>u.warden===v.id && test(u,d),reach) || v;
  return v;
}

export function heroTick(g,h) {
  if (!h.hp || h.stun) return;
  if (taunted(g,h)) { h.focusId=h.tauntedBy; return; }
  if (h.target) {
    const v=actor(g,h.target);
    if (hostile(h,v)) {
      h.focusId=v.id;
      engage(g,h,v);
      return;
    }
    h.target=h.focusId=null;
  }
  if (h.goal && !h.goal.attack) {
    if (walk(g,h,h.goal)) return;
    h.goal=null;
  }
  const v=automatic(g,h);
  h.focusId=v?.id ?? null;
  if (v) engage(g,h,v);
  else if (h.goal && !walk(g,h,h.goal)) h.goal=null;
}

export function baseTick(g,base) {
  const target=closest(actors(g),base,u=>hostile(base,u) && u.side!==2,base.r+4);
  if (target) strike(g,base,target);
}

// Camp packs answer attacks together but won't follow a kiter across the
// dungeon. Breaking pursuit by hiding in cover permits a clean retreat.
function campTick(g,u) {
  const camp=g.camps.find(c=>c.id===u.camp);
  if (dist(camp,u)>10) u.returning=true;
  if (u.returning && dist(u,u.home)<1) u.returning=false;
  let v=actor(g,u.target);
  const engaged=camp.alert>g.time || u.hp<u.maxHp;
  if (!hostile(u,v) || dist(camp,v)>13 || u.returning) {
    v=u.returning ? null : closest(actors(g),u,w=>hostile(u,w) && dist(camp,w)<=13,engaged?15:5.7);
    u.target=v?.id ?? null;
  }
  if (v) {
    camp.alert=g.time+5;
    engage(g,u,v);
  } else if (dist(u,u.home)>.5) {
    walk(g,u,u.home);
  }
}

function guardTick(g,u) {
  let leader=actor(g,u.leader);
  if (!leader?.hp) {
    leader=closest(g.heroes,u,h=>h.hp && h.side===u.side);
    u.leader=leader?.id ?? null;
  }
  const follow=leader || g.shrines.find(s=>s.id===u.shrine);
  const target=actor(g,leader?.target);
  const test=v=>hostile(u,v) && (v.side!==2 || !!leader);
  const v=closest(g.heroes,u,test,9) || (hostile(u,target) && dist(target,u)<10 ? target :
    closest(g.units,u,test,6));
  const fight=v && dist(u,follow)<12;
  u.target=fight ? v.id : null;
  if (fight) engage(g,u,v);
  else if (dist(u,follow)>2.7) walk(g,u,follow);
}

// Two-thirds and one-third health. The first seals flank the approaching
// teams. The second pair forces a turn toward the shrine entrances. Teams
// may burst through the ward or clear both keepers for an exposed window.
function wardTick(g,boss) {
  const seals=phase=>[-6,6].map(d=>({x:boss.x+(phase===1 ? d : 0),z:boss.z+(phase===2 ? d : 0)}));
  if (!boss.warded && boss.phase<2 && boss.hp<=(2-boss.phase)*boss.maxHp/3) {
    boss.phase++;
    boss.warded=true;
    boss.wake=g.time+2;
    boss.slam=g.time+6;
    emit(g,'summon',boss,{text:'Dodge the seals! Slay both keepers to break the ward.'});
    for (const p of seals(boss.phase)) zone(g,'danger',boss,p,3.8,2).damage=200;
  }
  if (boss.wake && g.time+1e-6>=boss.wake) {
    boss.wake=0;
    for (const p of seals(boss.phase)) {
      const hp=boss.phase===1 ? 1250 : 1550;
      const u=body(++g.lastId,'mage',2,'Hex Keeper',p.x,p.z,hp,65,11,0,1.65,.85);
      u.warden=boss.id;
      g.units.push(u);
    }
  }
}

function keeperTick(g,u) {
  const v=closest(actors(g),u,w=>hostile(u,w) && clear(g,u,w),u.range);
  u.target=v?.id ?? null;
  if (v) strike(g,u,v);
}

function bossTick(g,u) {
  wardTick(g,u);
  const enemies=actors(g).filter(v=>hostile(u,v) && dist(u,v)<=15 && clear(g,u,v));
  const target=closest(enemies,u,()=>true,u.range);
  u.target=target?.id ?? null;
  if (target) strike(g,u,target);
  if (u.slam>g.time || !enemies.length) return;
  const rage=u.hp<u.maxHp*.5;
  u.slam=g.time+(rage?5:7);
  u.pulses++;
  // The third tell clears the inner ring. Otherwise the Warden predicts
  // each hero's position, forcing both teams to spread or dodge together.
  const targets=u.pulses%3===0 ? [u] : enemies.filter(v=>v.kind==='hero');
  for (const v of targets) {
    const p=zone(g,'danger',u,place(v),v===u ? 7.5 : 3.7,1.5);
    p.damage=rage?260:185;
  }
}

export function troopTick(g,u) {
  if (!u.hp || u.stun || taunted(g,u)) return;
  if (u.kind==='guard') guardTick(g,u);
  else if (u.kind==='boss') bossTick(g,u);
  else if (u.warden) keeperTick(g,u);
  else campTick(g,u);
}
