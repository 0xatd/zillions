import { makeRNG } from '../utils.js';
import { dist, walk } from './sim-field.js';
import { spawn } from './sim-combat.js';
import { emit, heal } from './sim-gear.js';

const LOCATIONS = ['west','center','east'];

function champion(g,kind,x,z,lane,hp) {
  const u=spawn(g,kind,x,z,lane);
  u.hp=u.maxHp=Math.round(hp*g.scale);
  return u;
}

export function prepare(g) {
  const { kind,pattern } = g.mission;
  const hold=kind==='hold', siege=kind==='siege';
  g.cap=(hold ? 18 : siege ? 8 : 4) + g.aid + (g.relics.includes('standard') ? 2 : 0);
  g.total=hold ? 63 : ['siege','boss'].includes(kind) ? 1 : 3;
  g.waves=Math.ceil(g.mission.duration/25);
  g.roster=[];
  g.muster=0;
  for (let n=0;n<g.cap;n++) g.roster.push({lane:(1+n)%3,archer:hold ? n>=12 : n%3===2, file:(n*3%7)-3});
  replenish(g,true);
  if (hold) {
    g.saved=0;
    g.evacPeriod=g.mission.duration/9;
  } else if (kind==='escort') {
    g.wagon=spawn(g,'wagon',40,45);
    const [a,,b]=g.lanes;
    const west=pattern%2===0;
    g.route=[{x:west ? a : b,z:34},{x:west ? b : a,z:22},{x:40,z:5}];
    for (const p of g.route) {
      const u=spawn(g,'brute',p.x,p.z);
      u.sentry={...p};
    }
  } else if (kind==='hunt') {
    for (let i=0;i<3;i++) {
      const x=g.lanes[i], z=i===1 ? 10 : (i===0)===(pattern%2===0) ? 31 : 21;
      const captain=champion(g,'champion',x,z,i,2750 + 145*g.mission.act);
      captain.sentry={x,z};
      // Each captain keeps two wardens. Kill them or absorb a longer
      // fight against the captain's protective aura.
      for (const dx of [-3,3]) {
        const guard=spawn(g,['brute','mage','scout'][(i+g.mission.act)%3],x+dx,z,i);
        guard.sentry={x:x+dx,z};
        guard.wardFor=captain.id;
        guard.hp=guard.maxHp=Math.round(guard.hp*2);
      }
    }
  } else if (kind==='boss') {
    const leader=champion(g,'boss',40,14,1,5900);
    leader.sentry={x:40,z:14};
    leader.phase=0;
  } else if (kind==='capture') {
    for (const p of g.structures.filter(s=>s.kind==='post')) {
      const leader=champion(g,'champion',p.x,p.z,p.lane,1450);
      leader.sentry={x:p.x,z:p.z};
      for (const dx of [-2,2]) {
        const guard=spawn(g,dx<0 ? 'brute' : 'mage',p.x+dx,p.z,p.lane);
        guard.sentry={x:p.x+dx,z:p.z};
        guard.hp=guard.maxHp=Math.round(guard.hp*2);
      }
    }
    g.holdTime=0;
  } else if (siege) {
    g.phase=0;
  }
  g.nextPack=hold ? 4 : 5;
  push(g,true);
  goals(g,0);
}

function replenish(g,first) {
  const hold=g.mission.kind==='hold';
  const standing = new Set(g.units.filter(u=>u.role!=null && u.hp).map(u=>u.role));
  // Each post in the muster roll gets one defender. Replacement crews
  // replenish vacancies in rotation so one gate cannot starve the others.
  const size=g.roster.length;
  let sent=0;
  for (let n=0;n<size;n++) {
    const role=(n+g.muster)%size;
    if (standing.has(role)) continue;
    const {lane,archer,file,guardPost}=g.roster[role];
    const x=(hold || g.mission.kind==='siege' ? g.lanes[lane] : 40) + file*.65;
    const z=hold && first ? g.wallZ + (archer ? 4 : -5.5) : 45 + role%2;
    const post=g.structures.find(s=>s.id===guardPost && s.side===0);
    const u=spawn(g,archer ? 'archer' : 'guard',post ? post.x+file : x,post ? post.z+2 : z,lane);
    Object.assign(u,{role,file,guardPost:guardPost ?? null});
    if (++sent===3 && !first) { g.muster=(role+1)%size; break; }
  }
  g.defenders=standing.size+sent;
}

// Ordinary ranks never pause between large pushes. Stage the opening
// within sight of the gate so it is already under pressure on frame one.
function push(g,first=false) {
  const rng=makeRNG(g.rng);
  const {kind,act,pattern,duration,id} = g.mission, hold=kind==='hold';
  if (!first) {
    // Rotate the main approach each time, with two possible next lanes.
    g.lane=(g.lane+1+(rng()<.5 ? 1 : 0))%3;
  }
  g.wave++;
  g.stats.waves=g.wave;
  g.nextPush=g.time+25;
  const x=g.lanes[g.lane];
  const posts=g.structures.filter(p=>p.kind==='post' && p.side===0);
  const raid=posts[(g.wave+act)%posts.length];
  const late=hold && duration-g.time<48;
  const major=late && !g.finalPush;
  const strength=hold ? first ? 27 : 11+Math.floor(g.time/duration*6)
    : kind==='siege' ? 7 : kind==='capture' ? 7 : 5;
  const z=first && hold ? 27 : kind==='siege' ? 14 : 5;
  emit(g,'wave',{x,z,side:1},{text:'Wave '+g.wave+' · '+(raid ? 'Raid on '+LOCATIONS[raid.lane]+' post' : LOCATIONS[g.lane])});
  for (let n=0;n<strength;n++) {
    const lane=first ? n%3 : n%3===1 ? (g.lane+2)%3 : g.lane;
    let troop='raider';
    if ((n+pattern)%5===1) troop='scout';
    if ((n+act)%6===0) troop='mage';
    if (n%6===2 && !first) troop='brute';
    if (first && hold) {
      // Nine infantry in three ranks per gate. The vanguard is deliberately
      // lighter so the first volley can break the charge at level one.
      const x=g.lanes[lane]+(Math.floor(n/3)%3-1)*2.2+(rng()-.5);
      const u=spawn(g,n<9 ? 'scout' : 'raider',x,z-Math.floor(n/9)*2.6,lane);
      u.hp=u.maxHp=Math.ceil(u.hp*.68);
    } else {
      const u=spawn(g,troop,g.lanes[lane]+(rng()-.5)*5,z+n%4*1.3,lane);
      if (raid && n>=2) u.raidPost=raid.id;
    }
  }
  if (major) {
    g.finalPush=true;
    const boss=champion(g,'boss',x,6,g.lane,id===30 ? 3600 : 1150);
    emit(g,'boss',boss,{text:(g.mission.bossName || 'The Drowned')+' at the '+LOCATIONS[g.lane]+' gate'});
  } else if (g.wave>1 && (hold || kind==='siege') && g.wave%3===0) {
    spawn(g,'champion',x,4,g.lane);
  }
  g.rng=rng.getState();
}

function pack(g) {
  const rng=makeRNG(g.rng), {kind,duration}=g.mission;
  const hold=kind==='hold', siege=kind==='siege', pace=Math.min(1.5,g.time/duration);
  const size=hold ? 6 : siege ? 3 : 2;
  if (g.units.length < 90) {
    for (let n=0;n<size;n++) {
      const lane=hold ? n%3 : Math.floor(rng()*3);
      const roll=rng();
      const kind=roll<.05+pace*.1 ? 'brute' : roll<.22 ? 'mage' : roll<.36 ? 'scout' : 'raider';
      spawn(g,kind,g.lanes[lane]+rng()*4-2,(siege ? 14 : 3)+rng()*2,lane);
    }
  }
  g.nextPack=g.time+(hold ? 4.2 : siege ? 6.5 : 9) - pace*1.1;
  g.rng=rng.getState();
}

export function muster(g) {
  if (g.time>=g.nextPush && (g.mission.kind!=='hold' || g.wave<g.waves)) push(g);
  if (g.time>=g.nextPack) pack(g);
  g.nextWave=g.mission.kind==='hold' && g.wave>=g.waves ? 0 : g.nextPush-g.time;
  if (g.steps%(g.mission.kind==='hold' ? 90 : 145)===0) replenish(g,false);
}

function finish(g,won,reason) {
  g.outcome=won ? 'won' : 'lost';
  g.reason=reason;
  emit(g,won ? 'win' : 'loss',g.hero,{text:reason});
}

function mark(g,p,label,hint,progress) {
  g.focus={x:p.x,z:p.z,label};
  g.hint=hint;
  g.progress=progress;
}

function nearestTo(hero,points) {
  return points.reduce((best,p)=>!best || dist(hero,p)<dist(hero,best) ? p : best,null);
}

function evacuate(g,dt) {
  const {duration,cargo='people'}=g.mission;
  const t=g.evacPeriod;
  if (g.saved<9 && g.time>=(g.saved+1)*t-10 && !g.wagon) {
    const lane=g.saved%2 ? 2 : 0;
    g.wagon=spawn(g,'wagon',g.lanes[lane],43,lane);
    g.wagon.evadeUntil=duration+1;
  }
  if (g.wagon) {
    walk(g,g.wagon,{x:g.wagon.x,z:62},1.9,dt);
    if (g.time+1e-6 >= (g.saved+1)*t) {
      g.saved++;
      g.count=g.stats.saved=g.saved*7;
      emit(g,'saved',g.wagon,{text:'7 '+cargo+' safe'});
      g.wagon.hp=0;
      g.wagon=null;
    }
  }
  const breached=g.units.filter(u=>u.side && u.hp && u.z>g.wallZ-1 && !u.hidden);
  const atRisk=nearestTo(g.keep,breached);
  const focus=atRisk || {x:g.lanes[g.lane],z:g.wallZ};
  const fate=atRisk ? 'Stop the breach' : ['West gate','Center gate','East gate'][g.lane];
  const hint=atRisk ? 'Drive the horde back from '+(g.mission.keepName || 'the Keep')+'.' : 'Guard the crossing until the last wagon leaves.';
  mark(g,focus,fate,hint,g.count+'/63 safe');
  if (g.time>=duration) finish(g,true,'All 63 '+cargo+' escaped.');
}

function escort(g,dt) {
  const cart=g.wagon, destination=g.route[g.count];
  if (!cart?.hp) return finish(g,false,'The wagon fell before the last beacon.');
  const together=g.hero.hp && dist(cart,g.hero)<=10;
  const danger=g.units.some(u=>u.side && u.hp && dist(u,cart)<5);
  cart.moving=false;
  if (together && !danger && !(g.signalUntil>g.time)) {
    walk(g,cart,destination,1.2,dt);
    if (dist(cart,destination)<1) {
      g.count++;
      heal(cart,300);
      emit(g,'saved',cart,{text:'Beacon '+g.count+' reached'});
      if (g.count===3) return finish(g,true,'The wagon reached the last beacon.');
      // Light the beacon and fend off the ambush before setting out.
      g.signalUntil=g.time+10;
      for (let n=0;n<4+g.mission.act;n++) {
        const flank=(n+g.mission.pattern)%2 ? 1 : -1;
        const u=spawn(g,n%3===0 ? 'brute' : 'scout',cart.x+flank*(10+n%3),cart.z-3+n);
        u.speed*=1.08;
      }
    }
  }
  if (g.signalUntil>g.time) {
    mark(g,cart,'Hold off the ambush','Protect the wagon until the beacon lights.',
      Math.ceil(g.signalUntil-g.time)+'s · '+Math.ceil(cart.hp/cart.maxHp*100)+'%');
    return;
  }
  mark(g,!together || danger ? cart : g.route[g.count],danger ? 'Defend the wagon' : together ? 'Next beacon' : 'Return to the wagon',
    danger ? 'Clear nearby enemies to continue.' : 'Stay near the wagon to keep it moving.',
    g.count+'/3 · '+Math.ceil(cart.hp/cart.maxHp*100)+'%');
}

function capture(g,dt) {
  const posts=g.structures.filter(s=>s.kind==='post');
  for (const p of posts) {
    const here=g.hero.hp && dist(p,g.hero)<=p.r;
    const contested=g.units.some(u=>u.hp && u.side && dist(p,u)<p.r);
    if (here && !contested && p.side!==0) {
      p.progress=Math.min(1,p.progress+dt/4);
      if (p.progress>1-1e-7) {
        p.side=0;
        p.progress=1;
        if (!p.raised) {
          for (const file of [-1,1]) g.roster.push({lane:p.lane,archer:file>0,file,guardPost:p.id});
          g.cap=g.roster.length;
          g.hero.gold+=40;
          g.hero.earned+=40;
          emit(g,'capture',p,{text:'Post claimed · +2 defenders'});
          p.raised=true;
        } else emit(g,'capture',p,{text:'Post retaken'});
        g.stats.posts++;

      }
    }
    if (!here && contested) {
      p.progress=Math.max(0,p.progress-dt/20);
      if (!p.progress) p.side=2;
    }
    if (p.side===0 && !contested) p.progress=Math.min(1,p.progress+dt/8);
  }
  const neutral=posts.filter(p=>p.side!==0);
  g.count=3-neutral.length;
  if (g.count===3) {
    g.holdTime+=dt;
    const p=posts.reduce((a,b)=>a.progress<b.progress?a:b);
    mark(g,p,'Guard the posts','Hold all three banners for eight seconds.',Math.max(0,Math.ceil(8-g.holdTime))+'s');
    if (g.holdTime>=8-1e-7) finish(g,true,'All three banners fly together.');
  } else {
    g.holdTime=0;
    const p=nearestTo(g.hero,neutral);
    const inside=g.hero.hp && dist(g.hero,p)<=p.r;
    const contested=g.units.some(u=>u.hp && u.side && dist(p,u)<p.r);
    mark(g,p,inside && contested ? 'Clear the ring' : 'Raise the banner',
      inside ? contested ? 'Defeat the enemies on the post.' : 'Hold the ring · '+Math.ceil((1-p.progress)*4)+'s'
             : 'Stand inside the ring for four seconds.',g.count+'/3 posts');
  }
}

function hunt(g) {
  const foes=g.units.filter(u=>u.kind==='champion' && u.hp>0);
  g.count=3-foes.length;
  if (!foes.length) return finish(g,true,'All three captains fell.');
  const captain=nearestTo(g.hero,foes);
  const wardens=g.units.filter(u=>u.hp && u.wardFor===captain.id && !u.hidden);
  mark(g,nearestTo(g.hero,wardens) || captain,wardens.length ? 'Break the guard' : 'Hunt the captains',
    wardens.length ? 'Defeat both wardens to weaken their captain.' : 'Follow the mark to a captain.',g.count+'/3 down');
}

function siege(g) {
  const enemy=g.structures.find(s=>s.kind==='keep' && s.side);
  const gates=g.structures.filter(s=>s.kind==='gate');
  if (!enemy.hp) {
    g.count=1;
    return finish(g,true,(g.mission.targetName || 'The enemy Keep')+' fell.');
  }
  const intact=gates.every(s=>s.hp);
  if (!intact && g.phase===0) {
    g.phase++;
    const gate=gates.find(s=>!s.hp);
    emit(g,'boss',gate,{text:'A counterattack from the inner ward'});
    for (let n=0;n<5;n++) spawn(g,n%2 ? 'brute' : 'mage',gate.x+n-2,15,gate.lane);
  }
  if (enemy.hp<enemy.maxHp*.5 && g.phase===1) {
    g.phase++;
    const u=champion(g,'champion',40,15,1,840);
    u.sentry={x:40,z:15};
    emit(g,'boss',u,{text:'The last captain rallies the guard'});
  }
  mark(g,intact ? nearestTo(g.hero,gates) : enemy,intact ? 'Breach a gate' : (g.mission.targetName || 'Enemy Keep'),
    intact ? 'Push with your troops through a gate.' : 'Break through to the heart of the fortress.',
    Math.ceil(enemy.hp/enemy.maxHp*100)+'%');
}

function boss(g) {
  const leader=g.units.find(u=>u.kind==='boss' && u.hp);
  const title=g.mission.bossName || 'The Drowned';
  if (!leader) {
    g.count=1;
    return finish(g,true,title+' defeated.');
  }
  if (leader.hp/leader.maxHp < [.7,.35,0][leader.phase]) {
    leader.phase++;
    leader.interval*=.9;
    leader.nextSpell=g.time+.2;
    for (const x of [-4,4]) {
      const bodyguard=spawn(g,g.mission.act>=4 ? 'mage' : 'brute',leader.x+x,leader.z+3);
      bodyguard.wardFor=leader.id;
      bodyguard.sentry={x:bodyguard.x,z:bodyguard.z};
    }
    emit(g,'boss',leader,{text:'Reinforcements!'});
  }
  const bodyguard=nearestTo(g.hero,g.units.filter(u=>u.hp && u.wardFor===leader.id));
  mark(g,bodyguard || leader,bodyguard ? 'Break the guard' : title,
    bodyguard ? 'Defeat the bodyguards to weaken '+title+'.' : 'Dodge the marked ground before the strike.',
    Math.ceil(leader.hp/leader.maxHp*100)+'%');
}

export function goals(g,dt) {
  const h=g.hero;
  g.defenders=g.units.filter(u=>u.hp && u.role!=null).length;
  Object.assign(g.stats,{gold:h.earned,kills:h.kills,deaths:h.deaths,assists:h.assists});
  if (!g.keep.hp) return finish(g,false,(g.mission.keepName || 'The Keep')+' fell.');
  switch (g.mission.kind) {
    case 'hold': evacuate(g,dt); break;
    case 'escort': escort(g,dt); break;
    case 'hunt': hunt(g); break;
    case 'capture': capture(g,dt); break;
    case 'siege': siege(g); break;
    case 'boss': boss(g); break;
  }
}
