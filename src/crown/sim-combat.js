import { patrolAction, pursuit } from './sim-patrol.js';
import { resolveStrike, windUp } from './sim-jailers.js';
import { point, dist, reach, walk, dash, settle, visible } from './sim-field.js';
import { emit, reject, heal, protect, skills, refreshStats } from './sim-gear.js';

// hp, attack damage, seconds per attack, range, walk speed, footprint
const TROOPS = {
  hero:     [390,40,.72,10,7.3,.72],
  companion:[490,32,.75,6,7.4,.72],
  wagon:    [1100,0,0,0,2.2,1],
  guard:    [150,19,1,1.7,3.5,.63],
  archer:   [100,16,1.15,8,3.5,.58],
  raider:   [79,14,1,1.6,3.15,.59],
  scout:    [54,11,.8,1.6,5.1,.51],
  mage:     [78,16,1.4,7,2.9,.61],
  brute:    [214,37,1.45,2.1,2.3,.92],
  champion: [550,38,1.1,2.4,3.05,1.02],
  boss:     [1850,58,1.25,2.9,2.55,1.36],
};
const NAMES = { raider:'Raider', scout:'Skimmer', brute:'Shellback', mage:'Tidecaller',
  champion:'Captain', boss:'The Drowned', keep:'Keep', tower:'Tower' };

export function spawn(g,kind,x,z,lane=1) {
  const side = ['guard','archer','hero','companion','wagon'].includes(kind) ? 0 : 1;
  let [hp,damage,interval,range,speed,radius] = TROOPS[kind];
  if (side) {
    hp = Math.round(hp * g.scale);
    damage = Math.round(damage * g.scale);
  }
  const u = { id:++g.lastId, kind, key:kind, lane, side, x,z,radius, hp,maxHp:hp,
    damage,interval,range,speed, facing:side ? 0 : Math.PI, attack:-10, moving:false,
    hidden:false, shield:0, target:null, nextSpell:g.time + 2 };
  settle(g,u);
  g.units.push(u);
  return u;
}

function gainXP(g,points) {
  const h = g.hero;
  if (!h.nextXp || !h.hp) return;
  h.xp += points;
  while (h.nextXp && h.xp >= h.nextXp) {
    h.xp -= h.nextXp;
    h.level++;
    refreshStats(g);
    heal(h,55);
    h.mana = h.maxMana;
    if (!h.nextXp) h.xp=0;
    const skill = skills(h.key)[h.level-1];
    const extra = skill ? ' · ' + 'QWER'[h.level-1] + '  ' + skill.name : '';
    emit(g,'level',h,{text:'Level ' + h.level + extra});
  }
}

function defeat(g,attacker,u) {
  const h = g.hero;
  if (u.w) {
    g.breaches++;
    if (u.kind === 'gate') {
      const name = ['West','Center','East'][u.lane];
      emit(g,'breach',u,{text:name + ' gate breached'});
      if (u.side) {
        h.gold += 45;
        h.earned += 45;
        emit(g,'gold',u,{amount:45,text:'+45'});
      }
    }
    return;
  }
  emit(g,'death',u,{ target:u.id,kind:u.kind });
  if (u===h) {
    h.respawn = 5 + h.level;
    if (g.room) {
      if (g.rescues>0) { g.rescues--; h.respawn=3; }
      else g.fallen=true;
    }
    h.moving=h.hidden=false;
    h.goal=h.target=null;
    h.streak=h.vanishUntil=0;
    h.deaths++;
    const killer = attacker.name || (attacker.kind==='boss' && g.mission.bossName) || NAMES[attacker.kind] || 'Horde';
    emit(g,'down',h,{killer,text:killer + ' defeated you'});
    return;
  }
  if (u===g.companion) {
    u.respawn=10;
    u.moving=false;
    emit(g,'ally',u,{source:u.id,text:u.name+' will return in 10s'});
    return;
  }
  if (!u.side) return;
  if (u.smashAt>g.time) g.zones=g.zones.filter(z=>z.id!==u.id);
  if (u.keyBearer) g.pickups.push({kind:'key',gift:u.jailer,id:++g.lastId,x:u.x,z:u.z,r:2.5});
  const elite = u.kind==='champion' || u.kind==='boss';
  if (u.kind==='boss') g.stats.bosses++;
  if (u.kind==='champion') g.stats.captains++;
  const last = attacker===h;
  if (last) {
    h.kills++;
    h.streak++;
  } else if (g.time-u.taggedAt <= 6) h.assists++;
  else if (!elite && attacker!==g.companion && (!h.hp || dist(u,h)>12)) return;
  const hold=g.mission.kind==='hold';
  const gold = elite ? (last ? 55 : 34) : hold ? (last ? 4 : 2)
    : last ? (u.kind==='brute' ? 14 : 9) : 4;
  h.gold += gold;
  h.earned += gold;
  emit(g,'gold',u,{amount:gold,text:'+' + gold,last});
  gainXP(g,elite ? 75 : hold ? (last ? 8 : 5) : (last ? 17 : 9));
  if (last && (h.streak===5 || h.streak%10===0)) emit(g,'streak',h,{text:h.streak + ' kills in one life'});
}

// Sources for delayed spell hits carry an id and a kind, never a mutable
// actor reference. This keeps every snapshot acyclic and serializable.
export function hit(g,source,u,damage,critical=false) {
  if (!u.hp || u.evadeUntil>g.time) return;
  if (u.side && u.kind==='keep' && !g.structures.some(s=>s.kind==='gate' && !s.hp)) return;
  if ((u.kind==='champion' || u.kind==='boss') && g.units.some(guard=>guard.hp && guard.wardFor===u.id)) damage*=.35;
  if (u.strike) damage*=.3;
  const n = Math.round(damage);
  const blocked = Math.min(u.shield || 0,n);
  u.shield = (u.shield || 0) - blocked;
  const actual = Math.min(u.hp,n-blocked);
  u.hp -= actual;
  u.hitAt = g.time;
  if (source===g.hero) u.taggedAt=g.time;
  emit(g,'hit',u,{ source:source.id,target:u.id,amount:actual,critical });
  if (u.hp<=0) defeat(g,source,u);
  return actual;
}

export function strike(g,u,v) {
  u.facing = Math.atan2(v.x-u.x,v.z-u.z);
  if (g.time-u.attack+1e-7 < u.interval) return;
  u.attack=g.time;
  // Movement is free immediately after release. Keep the shot direction
  // separate so a retreat on the next tick cannot turn the animation.
  if (u===g.hero) u.shotFacing=u.facing;
  if (u.side) u.hidden=false;
  emit(g,'attack',u,{source:u.id,kind:u.kind,target:v.id,toX:v.x,toZ:v.z,ranged:u.range>3});
  let damage = u.damage, critical = false;
  if (u===g.hero) {
    u.swings++;
    if (u.vanishUntil>g.time) {
      damage*=3;
      u.vanishUntil=0;
      critical=true;
    }
    if (u.swings%4===0 && (u.items.includes('talon') || u.items.includes('oath'))) {
      damage*=1.7;
      critical=true;
    }
    if (v.cursedUntil>g.time) {
      // Companion marks reward a volley of Fen's arrows. Nix's own
      // Nightthorn, when playable, is spent on the first ambush.
      if (g.companion?.key==='danny') damage+=43*u.power;
      else {
        damage+=65*u.power;
        v.cursedUntil=0;
        u.mana=Math.min(u.maxMana,u.mana+15);
      }
      critical=true;
    }
    if (u.key==='sniper' && u.hidden && !v.w) v.slowUntil=Math.max(v.slowUntil || 0,g.time+2);
    u.hidden=false;
  }
  // A raider catches the first frontal arrow on its shield. Thorn Rain
  // makes it lower its guard, as does circling around behind it.
  if (g.room && u===g.hero && v.kind==='raider' && !v.blocked && !(v.slowUntil>g.time) &&
      (u.x-v.x)*Math.sin(v.facing)+(u.z-v.z)*Math.cos(v.facing)>0) {
    v.blocked=true;
    damage*=.45;
    emit(g,'block',v,{target:v.id});
  }
  // Pell's heavy strike cleaves close ranks and breaks fortifications.
  const heavy=u===g.hero && u.key==='turtle';
  const dealt = hit(g,u,v,heavy && v.w ? damage*1.4 : damage,critical);
  if (dealt && u===g.hero && g.gift==='chain' && v.slowUntil>g.time) ricochet(g,v,damage);
  if (dealt && heavy) {
    for (const other of g.units) {
      if (other.side && other!==v && dist(other,u)<=3.5) hit(g,u,other,damage*.72);
    }
  }
  if (dealt && u.drain && !v.w) heal(u,Math.round(dealt*u.drain));
}

// Subsequent hops are spell hits. They neither steal life nor advance
// the bow's fourth-shot counter. Never bounce through a wall or the mist.
function ricochet(g,first,damage) {
  const seen=[first];
  let from=first;
  for (let i=0;i<2;i++) {
    const next=g.units.filter(u=>u.hp && u.side && !u.hidden && !seen.includes(u) &&
      dist(from,u)<=6 && visible(g,from,u)).sort((a,b)=>dist(from,a)-dist(from,b))[0];
    if (!next) break;
    emit(g,'ricochet',next,{fromX:from.x,fromZ:from.z,target:next.id});
    hit(g,g.hero,next,damage*.8);
    seen.push(next);
    from=next;
  }
}

function area(g,h,center,radius,power,extra) {
  for (const u of g.units) {
    if (!u.side || !u.hp || dist(u,center)>radius+u.radius*.5 || !visible(g,center,u)) continue;
    if (extra) extra(u);
    hit(g,h,u,power*h.power);
  }
  for (const s of g.structures) if (attackable(s) && reach(center,s)<=radius) hit(g,h,s,power*h.power*.55);
}

function lineAttack(g,h,from,dir,range,width,mark) {
  for (const u of [...g.units,...g.structures]) {
    if (!attackable(u)) continue;
    const dx=u.x-from.x, dz=u.z-from.z, along=dx*dir.x+dz*dir.z;
    if (along<-.5 || along>range+1 || Math.abs(dx*dir.z-dz*dir.x)>width+(u.radius || 1)) continue;
    if (!visible(g,from,u)) continue;
    const marked = u[mark]>g.time;
    const power=h.power*(g.powers?.includes('pierce') ? 1.7 : 1);
    hit(g,h,u,(marked ? 390 : 195) * power * (u.w ? .6 : 1),marked);
  }
}

export function dodge(g,cmd) {
  const h=g.hero;
  if (h.dodgeCd>0) return reject(g,'Dodge is recharging.');
  const fromX=h.x, fromZ=h.z;
  const to = Number.isFinite(cmd.x) && Number.isFinite(cmd.z) ? point(cmd.x,cmd.z)
    : {x:h.x+5*Math.sin(h.facing), z:h.z+5*Math.cos(h.facing)};
  if (!dash(g,to,5)) return false;
  h.evadeUntil=g.time+.45;
  h.dodgeCd=6;
  emit(g,'dodge',h,{fromX,fromZ});
  if (g.gift==='toll') {
    let count=0;
    area(g,h,h,6,104,()=>count++);
    const before=h.hp;
    heal(h,20*Math.min(4,count));
    emit(g,'nova',h,{r:6,amount:h.hp-before});
  }
  return true;
}

export function cast(g,cmd) {
  const h=g.hero, i=cmd.slot;
  if (!Number.isInteger(i)) return false;
  const skill=skills(h.key)[i];
  if (!skill) return false;
  if (skill.level>h.level) return reject(g,'Unlocks at level '+skill.level);
  if (h.cd[i]>0) return reject(g,skill.name+' is recharging.');
  if (skill.mana>h.mana) return reject(g,'Need more mana.');
  const from={x:h.x,z:h.z}, dir={x:Math.sin(h.facing),z:Math.cos(h.facing)};
  let center=from;
  if (skill.aim==='point') {
    if (!Number.isFinite(cmd.x) || !Number.isFinite(cmd.z)) return false;
    const target=point(cmd.x,cmd.z), d=dist(from,target);
    if (d>.01) {
      dir.x=(target.x-h.x)/d;
      dir.z=(target.z-h.z)/d;
    }
    const length = i===3 ? skill.range : Math.min(d,skill.range);
    center=point(h.x+dir.x*length,h.z+dir.z*length);
  }
  if (g.room && i===0 && !visible(g,h,center)) return reject(g,'The wall blocks Thorn Rain.');
  if (skill.aim==='point') h.facing=Math.atan2(dir.x,dir.z);
  const has=key=>g.powers?.includes(key);
  h.cd[i]=skill.cooldown-(i===1 && has('gale') ? 3 : 0);
  h.mana-=skill.mana;
  const r=skill.radius+(i===3 && has('pierce') ? 2 : 0);
  h.revealUntil=g.time+1.25;
  const stun = u=>{u.stunUntil=g.time+(u.kind==='boss' ? .4 : 1.5);};
  const thorns = p=>{
    g.zones.push({...p, r, kind:'thorns', side:0, until:g.time+3.5});
    area(g,h,p,r,i===0 ? 93 : 50,u=>{
      u.slowUntil=g.time+3.5;
      if (i===0 && has('frost')) u.rootUntil=g.time+2;
    });
    if (i===0 && has('bloom')) g.zones.push({...p,r,kind:'bloom',side:0,until:g.time+1});
  };
  if (h.key==='sniper') {
    if (i===0) {
      thorns(center);
      for (const u of g.units) {
        if (!(u.openUntil>g.time) || dist(center,u)>r+u.radius*.5 || !visible(g,center,u)) continue;
        u.openUntil=0;
        emit(g,'shatter',u,{r:6});
        hit(g,h,u,u.maxHp*.26,true);
        area(g,h,u,6,130);
      }
    }
    if (i===1) {
      dash(g,center,skill.range);
      h.evadeUntil=g.time+.35;
      thorns(from);
      if (has('gale')) heal(h,90);
    }
    if (i===2) {
      for (const u of g.units) if (!u.side && dist(u,h)<r) {
        protect(g,u,Math.round(92*h.power),6);
        if (has('haven')) heal(u,120);
      }
      g.wards.push({...from,r:13,until:g.time+10});
    }
    if (i===3) {
      lineAttack(g,h,from,dir,skill.range,r,'slowUntil');
      if (has('echo')) h.cd[0]=h.cd[1]=0;
    }
  } else if (h.key==='turtle') {
    if (i===0) { dash(g,center,skill.range); center=h; area(g,h,h,r,104,stun); }
    if (i===1) {
      protect(g,h,Math.round(245*h.power),5);
      area(g,h,h,r,50,u=>{u.taunted=g.time+4;});
    }
    if (i===2) for (const u of g.units) if (!u.side && dist(u,h)<r) {
      const before=u.hp;
      heal(u,Math.round(110*h.power));
      protect(g,u,120,5);
      emit(g,'heal',u,{amount:u.hp-before,text:'Iron Circle'});
    }
    if (i===3) area(g,h,h,r,226,stun);
  } else {
    if (i===0) area(g,h,center,r,88,u=>{u.cursedUntil=g.time+6;});
    if (i===1) {
      h.vanishUntil=g.time+5;
      h.hidden=true;
      h.target=null;
      if (h.goal) h.goal.attack=false;
    }
    if (i===2) area(g,h,center,r,95,u=>{stun(u);heal(h,21);});
    if (i===3) { lineAttack(g,h,from,dir,skill.range,r,'cursedUntil'); dash(g,center,skill.range); }
  }
  emit(g,'cast',center,{slot:i,fromX:from.x,fromZ:from.z,r});
  return true;
}

export function attackable(u) {
  return u.side===1 && u.hp>0 && !['post','house','wall'].includes(u.kind);
}

function nearest(g,u,maxRange,toward=null) {
  let best = null, bestDistance = maxRange;
  for (const v of g.units) {
    if (v.side===u.side || !v.hp || v.hidden || Math.abs(v.x-u.x)>bestDistance) continue;
    const distance=dist(u,v);
    if (toward && distance>u.range && dist(v,toward)>=dist(u,toward)) continue;
    if (distance<=bestDistance && visible(g,u,v)) {best=v; bestDistance=distance;}
  }
  return best;
}

// target is a direct order. focusId also covers the current automatic
// opponent, which may change as a wave falls or a boss summons a ward.
export function foe(g,id) {
  if (id==null) return null;
  const u=g.units.find(v=>v.id===id) || g.structures.find(s=>s.id===id);
  return u && !u.hidden && attackable(u) ? u : null;
}

export function checkFocus(g) {
  const h=g.hero;
  if (!h.hp) h.holdFire=h.holdPosition=false;
  if (h.target!=null && !foe(g,h.target)) h.target=null;
  if (h.focusId!=null && (!h.hp || !foe(g,h.focusId))) h.focusId=null;
}

export function ability(g,cmd) {
  const h=g.hero;
  const victim=foe(g,h.target), before=victim && reach(h,victim);
  if (!(cmd.type==='cast' ? cast(g,cmd) : dodge(g,cmd))) return false;
  // Dashes cancel paths. Retain a deliberate target after a sidestep or
  // gap closer, but never turn an escape back into a chase.
  if (victim && !h.target && !(h.vanishUntil>g.time) && visible(g,h,victim) &&
      (reach(h,victim)<=h.range || reach(h,victim)<before)) h.target=victim.id;
  if (victim) h.focusId=h.target;
  checkFocus(g);
  return true;
}

function automatic(g,h) {
  if (h.holdFire || (h.goal && !h.goal.attack)) return null;
  if (!h.goal && (h.vanishUntil>g.time || (h.hidden && !h.holdPosition))) return null;
  const range=h.range+(h.goal?.attack ? 4 : 0);
  // Never run back down a lane after a fleeing auto target. Only a direct
  // click can pursue beyond this envelope or away from the ordered goal.
  const canReach=u=>reach(h,u)<=h.range || (h.goal?.attack && reach(h,u)<=range &&
    dist(u,h.goal)<dist(h,h.goal));
  let target=foe(g,h.focusId);
  if (!target || !canReach(target) || !visible(g,h,target)) {
    target=nearest(g,h,range,h.goal) || g.structures.find(s=>attackable(s) && canReach(s));
  }
  if (g.room && target) {
    const ward=g.units.find(u=>u.wardFor===target.id && u.hp && !u.hidden &&
      canReach(u) && visible(g,h,u));
    if (ward) return ward;
  }
  return target;
}

export function heroTick(g,dt) {
  const h=g.hero;
  for (const key of Object.keys(h.itemCd)) h.itemCd[key]=cool(h.itemCd[key],dt);
  h.cd=h.cd.map(t=>cool(t,dt));
  h.dodgeCd=cool(h.dodgeCd,dt);
  h.moving=false;
  // Prison rooms have no siege clock. Waiting at a cleared entrance
  // must not buy the whole shop or unlock all four spells.
  if (g.steps%20===0 && (!g.room || h.attack+5>g.time || h.hitAt+5>g.time)) {
    h.gold++;
    h.earned++;
    gainXP(g,1);
  }
  if (!h.hp) {
    h.respawn=cool(h.respawn,dt);
    if (!h.respawn) {
      const ally=g.companion?.hp && g.companion;
      const x=ally ? ally.x-2 : 40, z=ally ? ally.z : g.room ? 55 : 46;
      Object.assign(h,{x,z,hp:h.maxHp,mana:h.maxMana,evadeUntil:g.time+2});
      if (g.room) settle(g,h);
      emit(g,'respawn',h,{text:'Back in the fight'});
    }
    return;
  }
  const home=g.keep && dist(h,g.keep)<10;
  h.hp=Math.min(h.maxHp, h.hp+dt*(h.regen+(home?26:0)));
  h.mana=Math.min(h.maxMana,h.mana+dt*(h.manaRegen+(home?16:0)));
  let target=foe(g,h.target);
  if (!target) {
    h.target=null;
    target=automatic(g,h);
  }
  // Players can attack the distant fortress or issue an attack-move
  // across its rampart. First open the nearest way in if the target
  // is shielded, or a melee fighter would be stuck against a closed gate.
  const to=target || (h.goal?.attack ? h.goal : null);
  if (to && g.mission.kind==='siege' && to.z<g.wallZ &&
      (to.kind==='keep' || reach(h,to)>h.range)) {
    const gates=g.structures.filter(s=>s.kind==='gate');
    if (gates.every(s=>s.hp)) target=gates.reduce((a,b)=>dist(a,h)<=dist(b,h) ? a : b);
  }
  h.focusId=target?.id ?? null;
  if (target) {
    if (reach(h,target)<=h.range && visible(g,h,target)) strike(g,h,target);
    else if (h.target || h.goal?.attack) walk(g,h,target,h.speed,dt);
  } else if (h.goal && !walk(g,h,h.goal,h.speed,dt)) {
    h.goal=null;
  }
}

function cool(time,dt) { return time<=dt+1e-7 ? 0 : time-dt; }

export function towersTick(g) {
  for (const s of g.structures) {
    if (!s.range || !s.hp || g.time-s.attack<s.interval) continue;
    const target=nearest(g,s,s.range);
    if (target) strike(g,s,target);
  }
}

function telegraph(g,u,v) {
  if (u.jailer) return;
  const boss=u.kind==='boss', mage=u.kind==='mage';
  if (g.time<u.nextSpell || (!boss && !mage && u.kind!=='champion')) return;
  const radius=boss ? 4.5 : mage ? 2.8 : 3.4;
  const againstHero=!g.hero.hidden && g.hero.hp && dist(g.hero,u)<13 && visible(g,u,g.hero);
  const target=againstHero ? g.hero : v;
  const power= Math.round(u.damage*(boss ? 2.5 : 1.6));
  g.zones.push({x:target.x,z:target.z,side:1,r:radius,kind:u.kind,
    until:g.time+(boss ? 1.65 : 1.3),damage:power,id:u.id});
  // The Bell Keeper and the Hollow King strike on both sides of the
  // mark. The dashes still have a safe path across the warning line.
  if (boss && (g.mission.act>=5 || (g.room && u.phase>=1))) {
    const sign=u.phase===1 ? -1 : 1;
    const adjacent=point(target.x+sign*radius*1.7,target.z);
    g.zones.push({...adjacent,side:1,r:radius*.8,kind:u.kind,
      until:g.time+1.65,damage:power,id:u.id});
    if (g.room && u.phase===2) {
      const echo=point(target.x-sign*radius*1.7,target.z);
      g.zones.push({...echo,side:1,r:radius*.8,kind:u.kind,
        until:g.time+2.2,damage:power,id:u.id});
    }
  }
  u.nextSpell=g.time+(boss ? 5.5 : 8);
}

export function zonesTick(g) {
  for (const zone of g.zones) {
    if (zone.kind==='bloom') {
      if (zone.until<=g.time) {
        area(g,g.hero,zone,zone.r,93,u=>{
          if (g.powers.includes('frost')) u.rootUntil=g.time+2;
        });
        emit(g,'cast',zone,{slot:0,fromX:zone.x,fromZ:zone.z,r:zone.r});
      }
    } else if (zone.side===0) {
      for (const u of g.units) if (u.side && dist(u,zone)<zone.r && visible(g,zone,u)) u.slowUntil=g.time+1;
    } else if (zone.until<=g.time) {
      for (const u of g.units) if (!u.side && u.hp>0 && dist(u,zone)<zone.r &&
        (zone.kind!=='brute' || visible(g,zone,u))) hit(g,zone,u,zone.damage);
    }
  }
  g.zones=g.zones.filter(z=>z.until>g.time);
  g.wards=g.wards.filter(w=>w.until>g.time);
}

function frontline(g,u) {
  const hold = g.mission.kind==='hold';
  const x = g.lanes[u.lane];
  if (hold && !u.side) {
    return {x:x+u.file, z:g.wallZ+(u.reserve ? 6 : u.kind==='archer' ? 4 : -5.5)};
  }
  if (u.side) {
    if (hold && u.z < g.wallZ+1) {
      const gate = g.structures.find(s=>s.kind==='gate' && s.lane===u.lane && s.hp);
      if (gate) return gate;
      return {x,z:g.wallZ+3};
    }
    if (u.raidPost) {
      const p = g.structures.find(s=>s.id===u.raidPost);
      if (p?.side===0) return dist(u,p)>2 ? {x:p.x,z:p.z} : null;
      u.raidPost=null;
    }
    if (u.march && u.sentry.z>=47) return g.keep;
    if (u.sentry && dist(u,u.sentry)>1) return u.sentry;
    if (u.sentry) return null;
    if (g.mission.kind==='escort' && g.wagon?.hp) return g.wagon;
    return g.keep;
  }
  if (g.mission.kind==='siege') {
    if (u.reserve) return {x:40+u.file,z:44};
    if (u.z>g.wallZ-1) {
      const gate=g.structures.find(s=>s.kind==='gate' && s.lane===u.lane && s.hp);
      if (gate) return gate;
      return {x,z:g.wallZ-3};
    }
    return g.structures.find(s=>s.side && s.kind==='keep');
  }
  if (u.guardPost) {
    const p=g.structures.find(s=>s.id===u.guardPost);
    if (p?.side===0) return {x:p.x+u.file,z:p.z+2};
  }
  const anchor=g.wagon || (g.hero.hp ? g.hero : g.keep);
  return {x:anchor.x+u.file,z:anchor.z+(u.kind==='archer' ? 3 : -3)};
}

export function troopTick(g,u,dt) {
  u.moving=false;
  if (!u.hp || u.kind==='wagon') return;
  if (u.strike) return resolveStrike(g,u,hit);
  if (u.stunUntil>g.time || u.openUntil>g.time) return;
  if (u.jailer && windUp(g,u)) return;
  if (g.room && pursuit(g,u,dt)) return;
  const hold=g.mission.kind==='hold', siege=g.mission.kind==='siege';
  const leash=u.side ? (u.sentry ? 13 : 7.5) : hold ? 6 : 9;
  const taunt=u.tauntBy===g.companion?.id && g.companion ? g.companion : g.hero;
  let target = u.taunted>g.time && taunt.hp ? taunt : nearest(g,u,Math.max(leash,u.range));
  if (!target && g.room && g.hero.hp && !g.hero.hidden && (u.pursue || u.hitAt+5>g.time)) target=g.hero;
  // Brineborn have longer reach than some companions. Outside camp they
  // must close on the fire instead of kiting a melee ally out at sea.
  if(g.coast && !u.guard && target===g.companion && dist(u,u.sentry)>10)target=null;
  // A melee fighter behind an intact enemy gate must first bring it
  // down. Do not chase a reachable-looking target through solid walls.
  const outside = (hold && u.side && u.z<g.wallZ) || (siege && !u.side && u.z>g.wallZ);
  if (outside && target && (u.z-g.wallZ)*(target.z-g.wallZ)<0 && dist(u,target)>u.range) {
    target=null;
  }
  if (!target && u.side && hold) target = g.structures.find(s=>s.kind==='tower' && s.hp && reach(u,s)<u.range);
  if (!target && !u.side && siege) target = g.structures.find(s=>s.kind==='tower' && s.hp && reach(u,s)<u.range);
  const dest = target || frontline(g,u);
  if (!dest) return;
  if (dest.id && visible(g,u,dest)) {
    if (g.room && patrolAction(g,u,dest,dt)) return;
    if (dist(u,dest)<12) telegraph(g,u,dest);
    if (reach(u,dest)<=u.range) { strike(g,u,dest); return; }
  }
  if (!(u.rootUntil>g.time) && dist(u,dest)>.7) walk(g,u,dest,u.speed,dt);
}
