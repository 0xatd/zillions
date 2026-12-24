import { landing, foragers, coastTick } from './sim-coast.js';
import { inStrike, jailerGoal } from './sim-jailers.js';
import { makeRNG } from '../utils.js';
import { build, dist, settle, summonPoint, visible, walk } from './sim-field.js';
import { spawn, hit, strike } from './sim-combat.js';
import { emit, heal, protect, refreshStats, savedItems, KEY_GIFTS, POWERS } from './sim-gear.js';

// Room geometry is also the collision map. Every entry gives the center
// and full extents of one wall, pillar, furnace or raised walkway.
const BLOCKS = {
  cells: [[16,47,12,3],[60,47,20,3],[31,36,3,14],[49,34,3,12],
    [18,27,16,3],[41,25,19,3],[59,32,10,3],[27,18,3,8],[32,55,3,4],[48,55,3,4]],
  kiln: [[40,32,13,12],[25,30,4,10],[55,30,4,10],[19,18,9,4],[61,18,9,4],
    [31,48,4,5],[49,48,4,5]],
  crypt: [[40,27,12,17],[22,36,16,3],[58,36,16,3],
    [28,21,3,9],[52,21,3,9],[22,48,5,6],[58,48,5,6]],
  sluice: [[40,39,12,6],[28,30,3,13],[52,30,3,13],[19,24,12,3],[61,24,12,3],
    [33,20,4,7],[47,20,4,7]],
  choir: [[28,27,4,17],[52,27,4,17],[40,30,10,4],[18,39,10,4],[62,39,10,4],
    [29,48,5,4],[51,48,5,4]],
  bridge: [[31,49,7,4],[50,45,6,4],[30,31,5,3],[48,29,6,3],[41,17,5,3]],
  warden: [[20,24,6,6],[60,24,6,6],[25,40,6,6],[55,40,6,6],[33,48,3,4],[47,48,3,4]],
};

const MIST = {
  cells:[[17,54,3.4],[43,36,3.3]],
  kiln:[[16,29,3.2],[64,29,3.2]],
  crypt:[[32,41,3.4],[48,41,3.4]],
  sluice:[[19,31,3.5],[61,31,3.5]],
  choir:[[39,19,3.6],[40,49,3.4]],
  bridge:[[31,43,2.6],[48,34,2.8]],
  warden:[[19,33,3.6],[61,33,3.6]],
};

const ALLIES = {
  turtle:{name:'Pell',ability:'Last Stand',detail:'Draws enemies away from Fen and shields both heroes.',cooldown:10,
    hp:710,damage:37,range:2.1,interval:.85},
  danny:{name:'Nix',ability:'Nightfall',detail:'Strikes three enemies and marks them for Fen’s next arrows.',cooldown:7,
    hp:460,damage:32,range:5.8,interval:.6},
  vesper:{name:'Vesper',ability:'Wellspring',detail:'Heals the pair and stuns nearby enemies.',cooldown:8,
    hp:425,damage:28,range:9,interval:.9},
};

function gate(g,x,z,left,right) {
  build(g,'wall',2,(left+x-4)/2,z,x-4-left,2,1);
  build(g,'wall',2,(right+x+4)/2,z,right-x-4,2,1);
  return build(g,'gate',2,x,z,8,2,1).id;
}

function unlock(g,id) {
  const door=g.structures.find(s=>s.id===id);
  if (!door?.hp) return;
  door.hp=0;
  g.breaches++;
  emit(g,'breach',door,{text:'The gate opens'});
}

function post(g,x,z,role) {
  return build(g,'post',2,x,z,3,3,1,{r:4.5,progress:0,role});
}

function loot(g,x,z,kind) {
  g.pickups.push({id:++g.lastId,x,z,r:2.5,kind});
}

function trap(g,x,z,period) {
  g.traps.push({id:++g.lastId,x,z,r:3.6,next:2+g.traps.length%4,period});
}

export function dungeon(g,options) {
  g.room=g.mission.room==='coast'?'coast':Object.hasOwn(BLOCKS,g.mission.room) ? g.mission.room : 'cells';
  const bridge=g.room==='bridge';
  const margin=bridge ? 26 : 10;
  g.lanes=[20,40,60];
  g.wallZ=0;
  g.brush=(MIST[g.room] || []).map(([x,z,r])=>({x,z,r}));
  g.exit={x:40,z:6,r:3,open:false};
  g.pickups=[];
  g.traps=[];
  g.rescues=1;
  if (g.room!=='cells' && Object.hasOwn(KEY_GIFTS,options.gift)) g.gift=options.gift;
  g.nextWave=0;
  g.cap=g.defenders=1;
  g.waves=bridge ? 3 : 0;
  g.powers=[...new Set(options.powers || [])].filter(k=>POWERS.some(p=>p.key===k)).slice(0,4);
  if(g.room==='coast')return landing(g);
  for (const x of [margin/2,80-margin/2]) build(g,'wall',2,x,32,margin,64,1);
  for (const z of [1.5,62.5]) build(g,'wall',2,40,z,80-2*margin,3,1);
  for (const box of BLOCKS[g.room]) build(g,'wall',2,...box,1);
  g.exitGate=gate(g,40,11,margin,80-margin);
  if (bridge) g.crossings=[gate(g,37,39,margin,80-margin),gate(g,43,24,margin,80-margin)];
  if (g.room==='sluice') for (const [x,z] of [[20,40],[60,40],[40,18]]) post(g,x,z,'chain');
  if (g.room==='choir') for (const [x,z] of [[40,40],[18,22],[62,22]]) post(g,x,z,'bell');
  if (g.room==='kiln') {
    for (const [x,z] of [[22,42],[58,42],[29,34],[51,34],[30,22],[50,22],[40,18]]) trap(g,x,z,5.5);
  }
  if (bridge) for (const [x,z] of [[41,45],[36,32],[47,19]]) trap(g,x,z,7);
}

function restoreKit(g,carry) {
  if (!carry) return;
  const h=g.hero;
  const valid=n=>Number.isSafeInteger(n) && n>=0;
  if (valid(carry.gold)) h.gold=carry.gold;
  if (valid(carry.level)) h.level=Math.min(8,Math.max(1,carry.level));
  h.items=savedItems(carry.items);
  refreshStats(g);
  h.hp=h.maxHp;
  h.mana=h.maxMana;
  if (h.nextXp && valid(carry.xp)) h.xp=Math.min(h.nextXp-1,carry.xp);
}

// Patrols vary with the expedition seed. Each miniboss and objective
// stays at an authored location so a retry rewards learning the room.
function foe(g,kind,x,z,hp=0) {
  const u=spawn(g,kind,x,z);
  u.sentry={x:u.x,z:u.z};
  const depth=g.mission.pattern || 0;
  u.hp=u.maxHp=Math.round(hp ? hp*g.scale : u.hp*(1.25+depth*.65));
  u.damage=Math.round(u.damage*(1+depth*.12));
  return u;
}

function group(g,rng,x,z,n) {
  for (let i=0;i<n;i++) {
    const roll=rng();
    const kind=roll<.25 ? 'scout' : roll<.5 ? 'brute' : roll<.75 ? 'mage' : 'raider';
    foe(g,kind,x+(rng()-.5)*7,z+(rng()-.5)*5);
  }
}

function challenge(g,rng,x,z) {
  const crypt=g.room==='crypt', kiln=g.room==='kiln';
  const guard=foe(g,'champion',x,z,crypt ? 2900 : kiln ? 2950 : 2250);
  guard.keyBearer=g.room==='cells';
  if (guard.keyBearer) {
    guard.jailer=x<40 ? 'chain' : 'toll';
    guard.name=x<40 ? 'The Turnkey' : 'The Ringer';
  }
  for (const sign of [-1,1]) {
    const u=foe(g,crypt ? 'mage' : kiln ? 'brute' : 'raider',x+sign*3,z+1);
    if (crypt) {
      u.wardFor=guard.id;
      u.hp=u.maxHp=Math.round(420*g.scale);
    }
  }
  group(g,rng,x,z+4,2);
}

export function enter(g,options) {
  restoreKit(g,options.carry);
  const key=Object.hasOwn(ALLIES,options.companion) ? options.companion : 'turtle';
  const c=g.companion=spawn(g,'companion',43,55);
  Object.assign(c,ALLIES[key],{key,cd:0,respawn:0,speed:7.6});
  c.hp=c.maxHp=c.hp+45*g.mission.pattern;
  c.damage+=5*g.mission.pattern;
  if(g.coast) {
    foragers(g);
    return delveTick(g,0);
  }
  const rand=makeRNG(g.rng);
  g.total={cells:2,kiln:3,crypt:2,sluice:3,choir:3,bridge:3,warden:1}[g.room];
  if (g.room==='cells') {
    const flank=rand()<.5 ? -1 : 1;
    foe(g,'mage',40+flank*4,41.75);
    foe(g,'scout',40-flank*3.5,41.5);
    foe(g,rand()<.5 ? 'brute' : 'raider',40,41.75);
    for (const u of g.units) if (u.side) u.cellPatrol=true;
    challenge(g,rand,21,37);
    challenge(g,rand,59,21);
    group(g,rand,40,17,4);
    loot(g,18,19,'gold');
    loot(g,57,40,'heart');
  } else if (g.room==='kiln') {
    for (const [x,z] of [[20,41],[60,41],[40,18]]) challenge(g,rand,x,z);
    loot(g,18,31,'heart');
    loot(g,62,31,'gold');
  } else if (g.room==='crypt') {
    for (const x of [20,60]) challenge(g,rand,x,23);
    group(g,rand,40,43,6);
    loot(g,16,43,'heart');
    loot(g,64,43,'gold');
  } else if (g.room==='sluice' || g.room==='choir') {
    const bells=g.room==='choir';
    for (const p of g.structures.filter(s=>s.kind==='post')) {
      const sentry=foe(g,bells ? 'mage' : 'brute',p.x,p.z,bells ? 1750 : 1400);
      if (bells) {
        const chorister=foe(g,'champion',p.x+3,p.z+2,2350);
        sentry.wardFor=chorister.id;
      }
      group(g,rand,p.x,p.z,4);
      if (bells) p.next=g.time+3+p.id%4;
    }
    loot(g,16,30,'heart');
    loot(g,64,30,'gold');
  } else if (g.room==='bridge') {
    loot(g,31,28,'heart');
    loot(g,50,34,'gold');
  } else if (g.room==='warden') {
    const boss=foe(g,'boss',40,22,17700);
    boss.phase=0;
    boss.damage=Math.round(94*g.scale);
    boss.interval=1.15;
    group(g,rand,40,37,5);
    loot(g,16,32,'heart');
    loot(g,64,32,'heart');
  }
  g.rng=rand.getState();
  delveTick(g,0);
}

function closest(p,actors) {
  return actors.reduce((a,b)=>!a || dist(p,b)<dist(p,a) ? b : a,null);
}

function allySpell(g,c,targets) {
  const h=g.hero;
  if (c.cd || !h.hp) return;
  const scale=1+.16*g.mission.pattern;
  const close=targets.filter(u=>dist(c,u)<8);
  if (c.key==='turtle') {
    if (!close.length) return;
    for (const u of close) {
      u.taunted=g.time+3;
      u.tauntBy=c.id;
    }
    protect(g,c,Math.round(175*scale),5);
    protect(g,h,Math.round(80*scale),5);
  } else if (c.key==='danny') {
    if (!targets.length) return;
    c.evadeUntil=g.time+1;
    for (const target of targets.slice(0,3)) {
      target.cursedUntil=g.time+4;
      hit(g,c,target,Math.round(97*scale));
      emit(g,'attack',c,{source:c.id,kind:c.kind,target:target.id,toX:target.x,toZ:target.z,ranged:true});
    }
  } else {
    if (h.hp>h.maxHp*.78 && c.hp>c.maxHp*.78) return;
    for (const u of [h,c]) {
      const before=u.hp;
      heal(u,Math.round(200*scale));
      emit(g,'heal',u,{amount:u.hp-before,text:c.ability});
    }
    for (const u of targets) u.stunUntil=g.time+(u.kind==='boss' ? .7 : 1.6);
  }
  c.cd=c.cooldown;
  emit(g,'ally',c,{source:c.id,target:h.id,text:c.name+' · '+c.ability});
}

function regroup(g,c) {
  c.x=g.hero.x+2;
  c.z=g.hero.z+1;
  settle(g,c);
}

// Companions read the same telegraphs as Fen. Pick the shortest clear
// step out of the danger, avoiding every overlapping warning circle.
function sidestep(g,c,dt) {
  const strike=g.units.find(u=>u.hp && u.strike && inStrike(u.strike,c,1))?.strike;
  if (!strike && c.key==='turtle' && c.shield>120) return false;
  const danger=g.zones.find(z=>z.side && z.until-g.time<1.1 && dist(z,c)<z.r+.75);
  if (!danger && !strike) return false;
  let best,score=Infinity;
  for (let i=0;i<12;i++) {
    const a=i*Math.PI/6, r=strike ? Math.max(2,Math.min(7,(strike.until-g.time)*c.speed)) : danger.r+1.3;
    const origin=strike ? c : danger;
    const p={x:origin.x+r*Math.cos(a),z:origin.z+r*Math.sin(a)};
    if (strike && inStrike(strike,p,.75)) continue;
    if (!visible(g,c,p) || g.zones.some(z=>z.side && dist(p,z)<z.r+.75)) continue;
    // Avoid trying to pass directly through Fen to reach a safe tile.
    const dx=p.x-c.x, dz=p.z-c.z;
    const along=((g.hero.x-c.x)*dx+(g.hero.z-c.z)*dz)/(dx*dx+dz*dz);
    if (along>0 && along<1 && dist(g.hero,{x:c.x+along*dx,z:c.z+along*dz})<1.7) continue;
    const cost=dist(c,p)+dist(p,g.hero)*.15;
    if (cost<score) { best=p; score=cost; }
  }
  return best && walk(g,c,best,c.speed,dt);
}

export function allyTick(g,dt) {
  const c=g.companion, h=g.hero;
  c.moving=false;
  c.cd=Math.max(0,c.cd-dt);
  if (!c.hp) {
    c.respawn=Math.max(0,c.respawn-dt);
    if (c.respawn<=1e-7 && h.hp) {
      c.hp=c.maxHp;
      c.respawn=0;
      regroup(g,c);
      emit(g,'ally',c,{source:c.id,text:c.name+' has returned'});
    }
    return;
  }
  if (h.hp && dist(h,c)>19) regroup(g,c);
  if (!(c.hitAt+4>g.time)) heal(c,dt*12);
  const targets=g.units.filter(u=>u.side && u.hp && !u.hidden && dist(c,u)<=12 && visible(g,c,u));
  targets.sort((a,b)=>dist(a,c)-dist(b,c));
  allySpell(g,c,targets);
  if (sidestep(g,c,dt)) return;
  const v=targets.find(u=>u.wardFor && u.hp) || targets.find(u=>u.id===h.target && u.hp) ||
    targets.find(u=>u.hp);
  c.target=v?.id ?? null;
  if (v && (!h.hp || dist(h,c)<11)) {
    if (dist(c,v)<=c.range) strike(g,c,v);
    else walk(g,c,v,c.speed,dt);
  } else if (h.hp && dist(c,h)>3.4) walk(g,c,h,c.speed,dt);
}

function mark(g,point,label,hint,progress) {
  const mist=point.hidden && g.brush.find(p=>dist(p,point)<p.r);
  if (mist) {
    point=mist;
    label='Search the mist';
    hint='Enter the mist or place a Watch lantern to reveal enemies.';
  }
  g.focus={x:point.x,z:point.z,label};
  g.hint=hint;
  g.progress=progress;
}

function finish(g,outcome,reason) {
  g.outcome=outcome;
  g.reason=reason;
  emit(g,outcome==='won' ? 'win' : 'loss',g.hero,{text:reason});
}

function collect(g) {
  const h=g.hero;
  if (!h.hp) return;
  g.pickups=g.pickups.filter(p=>{
    if (dist(p,h)>p.r) return true;
    if (p.kind==='heart' && h.hp===h.maxHp && h.mana===h.maxMana) return true;
    let amount,text,earnedGift;
    if (p.kind==='key') {
      g.count++;
      amount=1;
      text='Key recovered · '+g.count+'/2';
      for (const friend of [h,g.companion]) heal(friend,85);
      if (g.count===1) {
        if (p.gift) {
          earnedGift=g.gift=p.gift;
          const gift=KEY_GIFTS[p.gift];
          text=gift.name+' · '+gift.detail;
          h.cd[0]=h.dodgeCd=0;
        }
        // Opening the cell alerts the patrol in the central corridor.
        for (const x of [36,40,44]) foe(g,x===40?'brute':'scout',x,32).pursue=true;
        emit(g,'wave',p,{text:'A patrol heard the lock'});
      }
    } else if (p.kind==='heart') {
      amount=190;
      for (const friend of [h,g.companion]) heal(friend,amount);
      h.mana=Math.min(h.maxMana,h.mana+80);
      text='Healing spring · health and mana restored';
    } else {
      amount=65;
      h.gold+=amount;
      h.earned+=amount;
      text='Hidden purse · +65 gold';
    }
    emit(g,'pickup',p,{kind:p.kind,text,amount,...(earnedGift ? {gift:earnedGift} : {})});
    return false;
  });
}

function warn(g,source,point,kind,r,damage,delay) {
  g.zones.push({id:source.id,x:point.x,z:point.z,kind,r,side:1,
    until:g.time+delay,damage:Math.round(damage*g.scale)});
}

function guards(g,foes) {
  const keys=g.room==='cells';
  const alive=foes.filter(u=>u.kind==='champion');
  if (!keys) {
    const next=g.total-alive.length;
    if (next>g.count && next<g.total) {
      if (g.room==='kiln') {
        for (const vent of g.traps) vent.period-=.7;
        const anvil=closest(g.hero,alive);
        for (const dx of [-3,3]) foe(g,'brute',anvil.x+dx,anvil.z,550).pursue=true;
        emit(g,'notice',anvil,{text:'The vents are burning faster'});
      } else {
        for (const x of [36,40,44]) foe(g,'scout',x,43,340).pursue=true;
        emit(g,'wave',g.hero,{text:'The drowned rise behind you'});
      }
    }
    g.count=next;
  }
  const progress=g.count+'/'+g.total+(keys ? ' keys' : ' guards');
  if (keys) {
    const engaged=alive.find(u=>u.strike) || alive.find(u=>u.openUntil>g.time) ||
      alive.find(u=>u.jailer && u.hitAt+4>g.time && dist(g.hero,u)<14 && visible(g,g.hero,u));
    if (engaged) return mark(g,engaged,...jailerGoal(g,engaged));
  }
  const key=closest(g.hero,g.pickups.filter(p=>p.kind==='key'));
  if (key) {
    const gift=!g.count && KEY_GIFTS[key.gift];
    return mark(g,key,gift?'Take '+gift.name:'Take the key',gift?gift.detail:'Walk over the fallen jailer’s key.',progress);
  }
  if (keys && !g.count) {
    const patrol=closest(g.hero,foes.filter(u=>u.cellPatrol));
    if (patrol && dist(g.hero,patrol)<16) {
      return mark(g,patrol,'Clear the patrol','Use Thorn Rain to open a path to the jailers.',progress);
    }
  }
  const chief=closest(g.hero,alive);
  if (!chief) return;
  const ward=closest(g.hero,foes.filter(u=>u.wardFor===chief.id));
  if (ward) return mark(g,ward,'Break the ward','Defeat the mages protecting the captain.',progress);
  if (keys) mark(g,chief,...jailerGoal(g,chief));
  else if (g.room==='kiln') mark(g,chief,'Break the forge guard','Leave the red circles before the vents erupt.',progress);
  else mark(g,chief,'Defeat the captain','Strike now that the ward is broken.',progress);
}

function ambush(g,p,n) {
  const rng=makeRNG(g.rng);
  for (let i=0;i<n;i++) {
    const a=(i+rng()*.5)*Math.PI*2/n;
    const x=Math.max(14,Math.min(66,p.x+12*Math.cos(a)));
    const z=Math.max(15,Math.min(56,p.z+12*Math.sin(a)));
    const unit=foe(g,i%3===2 ? 'mage' : i%3===1 ? 'brute' : 'scout',x,z);
    unit.pursue=true;
  }
  g.rng=rng.getState();
}

function rings(g,foes,dt) {
  const h=g.hero;
  const bells=g.room==='choir';
  const posts=g.structures.filter(s=>s.kind==='post');
  for (const p of posts) {
    if (p.side===0) continue;
    if (bells && p.next<=g.time && h.hp) {
      p.next=g.time+6.8;
      warn(g,p,h,'bell',3,103,1.7);
    }
    if (!h.hp || dist(h,p)>p.r || foes.some(u=>dist(p,u)<p.r)) continue;
    p.progress=Math.min(1,p.progress+dt/3);
    if (p.progress<1-1e-7) continue;
    p.side=0;
    p.progress=1;
    g.stats.posts++;
    emit(g,'capture',p,{text:bells ? 'Bell silenced' : 'Prisoners freed'});
    if (!bells) ambush(g,p,3);
  }
  const unclaimed=posts.filter(p=>p.side!==0);
  g.count=3-unclaimed.length;
  if (unclaimed.length) {
    const p=closest(h,unclaimed);
    const here=h.hp && dist(h,p)<=p.r;
    const blocked=here && foes.some(u=>dist(p,u)<p.r);
    mark(g,p,blocked ? 'Clear the ring' : bells ? 'Silence the bell' : 'Release the prisoners',
      blocked ? 'Defeat every enemy inside the ring.' : 'Stand in the ring for '+Math.ceil((1-p.progress)*3)+'s.',
      g.count+'/3 '+(bells ? 'bells' : 'locks'));
    return false;
  }
  if (bells) return true;
  if (!g.lastLock) {
    g.lastLock=closest(h,posts).id;
    g.guardTime=15;
    emit(g,'wave',h,{text:'The jailers are coming'});
    ambush(g,h,5);
  }
  const p=posts.find(u=>u.id===g.lastLock);
  const close=h.hp && dist(h,p)<=10;
  if (close) g.guardTime=Math.max(0,g.guardTime-dt);
  if (g.guardTime<=7 && !g.lastRaid) {
    g.lastRaid=true;
    ambush(g,p,6);
    emit(g,'wave',p,{text:'A second patrol!'});
  }
  mark(g,p,close ? 'Protect the last lock' : 'Return to the last lock',
    'Keep the path clear while the prisoners escape.',Math.ceil(g.guardTime)+'s');
  return g.guardTime<=1e-7;
}

function cross(g,foes) {
  const next=[{x:40,z:47},{x:39,z:33},{x:46,z:18}][g.count];
  if (g.wave===g.count) {
    if (g.hero.hp && dist(g.hero,next)<6) {
      const rng=makeRNG(g.rng);
      const n=5+g.wave;
      for (let i=0;i<n;i++) {
        const kind=i===0 ? 'champion' : i%3===0 ? 'mage' : i%2 ? 'brute' : 'raider';
        const u=foe(g,kind,32+16*rng(),next.z+rng()*4-2,i===0 ? 3600 : 0);
        u.pursue=true;
      }
      g.rng=rng.getState();
      g.wave++;
      g.stats.waves++;
      g.reinforceAt=g.time+6;
      emit(g,'wave',next,{text:'Ambush '+g.wave+'/3'});
    }
    mark(g,next,'Cross the bridge','Advance to the next gate.',g.count+'/3 clear');
  } else if (g.reinforceAt && g.time>=g.reinforceAt) {
    g.reinforceAt=0;
    for (let i=0;i<4;i++) {
      const u=foe(g,i%2 ? 'brute' : 'mage',31+i*6,next.z-3,i%2 ? 760 : 510);
      u.pursue=true;
    }
    emit(g,'wave',next,{text:'The second rank advances'});
  } else if (foes.length || g.reinforceAt) {
    mark(g,closest(g.hero,foes) || next,'Break the ambush','Defeat the patrol to lift the gate.',
      g.reinforceAt ? 'More in '+Math.ceil(g.reinforceAt-g.time)+'s' : foes.length+' left');
  } else {
    unlock(g,g.crossings[g.count]);
    g.count++;
  }
}

function gaoler(g,foes) {
  const boss=foes.find(u=>u.kind==='boss');
  if (!boss) {
    const guards=foes.filter(u=>u.wardFor);
    if (guards.length) mark(g,closest(g.hero,guards),'Defeat the guards','Break through the last guard.',guards.length+' left');
    else g.count=1;
    return;
  }
  const hp=boss.hp/boss.maxHp;
  if (hp<[.7,.35,0][boss.phase]) {
    boss.phase++;
    boss.pursue=true;
    boss.nextSpell=g.time+.3;
    boss.interval-=.12;
    for (const dx of [-6,6]) {
      const p=summonPoint(g,boss,boss.x+dx,boss.z+1);
      const guard=foe(g,boss.phase===1 ? 'brute' : 'mage',p.x,p.z,1030);
      guard.wardFor=boss.id;
      guard.pursue=true;
    }
    emit(g,'boss',boss,{text:boss.phase===1 ? 'The Gaoler calls his guard' : 'The final toll'});
  }
  const ward=closest(g.hero,foes.filter(u=>u.wardFor===boss.id));
  mark(g,ward || boss,ward ? 'Break the ward' : g.mission.bossName || 'The Gaoler',
    ward ? 'Defeat his guards to weaken him.' : boss.phase===2 ? 'Move north or south to avoid all three tolls.' : 'Dodge the bell strikes. Attack between tolls.',
    'Phase '+(boss.phase+1)+' · '+Math.ceil(hp*100)+'%');
}

export function delveTick(g,dt) {
  const h=g.hero;
  collect(g);
  g.defenders=Number(g.companion.hp>0);
  Object.assign(g.stats,{gold:h.earned,kills:h.kills,deaths:h.deaths,assists:h.assists});
  if(g.coast)return coastTick(g,dt,finish);
  if (g.fallen) return finish(g,'lost','Fen fell before reaching the door.');
  for (const vent of g.traps) {
    if (vent.next>g.time) continue;
    warn(g,vent,vent,'fire',vent.r,142,1.4);
    vent.next=g.time+vent.period;
  }
  if (!g.exit.open) {
    const foes=g.units.filter(u=>u.hp && u.side);
    if (g.room==='bridge') cross(g,foes);
    else if (g.room==='warden') gaoler(g,foes);
    else if (g.room==='sluice' || g.room==='choir') {
      if (!rings(g,foes,dt)) return;
    } else guards(g,foes);
    if (g.count!==g.total) return;
    unlock(g,g.exitGate);
    g.exit.open=true;
  }
  mark(g,g.exit,'Reach the exit','Walk through the open gate to escape.', 'Gate open');
  if (h.hp && dist(h,g.exit)<=g.exit.r) finish(g,'won',g.room==='warden' ? 'You reach the last door.' : 'The passage is clear.');
}
