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
  // Four spears abreast, two archers flanking each gate. Extra archers
  // from earlier acts in the campaign fill a second rank in the courtyard.
  const files=[-2.4,-.8,.8,2.4,-2.1,2.1,-1.4,1.4,0];
  for (let n=0;n<g.cap;n++) {
    const file=hold ? files[Math.floor(n/3)] : (n*3%7)-3;
    const reserve=hold ? n>=18 : siege && (n===6 || n===7);
    const archer=hold ? n>=12 : reserve ? n===7 : n%3===2;
    g.roster.push({lane:(1+n)%3,archer,file,reserve});
  }
  replenish(g,true);
  if (hold) {
    g.saved=0;
    g.evacPeriod=g.mission.duration/9;
  } else if (kind==='escort') {
    g.wagon=spawn(g,'wagon',40,45);
    // The stone bridge cart and the queen's model travel more slowly,
    // but the extra plating can survive a longer fight at the beacons.
    g.wagon.speed=g.mission.act>=4 ? .94 : 1.12;
    if (g.mission.act>=4) g.wagon.hp=g.wagon.maxHp=1375;
    const [a,,b]=g.lanes;
    const west=(pattern+g.mission.act)%2===1;
    // Stand clear of the wagon roof and leave the departure lane open.
    g.hero.x+=west ? 2.8 : -2.8;
    g.route=[{x:west ? a : b,z:34},{x:west ? b : a,z:22},{x:40,z:5}];
    for (const p of g.route) {
      const u=spawn(g,'brute',p.x,p.z);
      u.sentry={...p};
    }
  } else if (kind==='hunt') {
    for (let i=0;i<3;i++) {
      const x=g.lanes[i], z=i===1 ? 10 : (i===0)===(pattern%2===0) ? 31 : 21;
      const captain=champion(g,'champion',x,z,i,3000 + 145*g.mission.act);
      captain.sentry={x,z};
      if (g.mission.act>=4) captain.patrol={x,z};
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
    if (g.mission.act===4 || g.mission.act===6) leader.march=true;
    leader.phase=0;
  } else if (kind==='capture') {
    for (const p of g.structures.filter(s=>s.kind==='post')) {
      const leader=champion(g,'champion',p.x,p.z,p.lane,2580);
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
    const {lane,archer,file,guardPost,reserve}=g.roster[role];
    const onLane=hold || (g.mission.kind==='siege' && !reserve);
    let x=(onLane ? g.lanes[lane] : 40) + file*(hold ? 1 : .65);
    let z=hold && first ? g.wallZ + (reserve ? 6 : archer ? 4 : -5.5) : 45 + role%2;
    if (first && g.mission.kind==='escort') {
      x=37+2*(role%4);
      z=41-2*Math.floor(role/4);
    }
    const post=g.structures.find(s=>s.id===guardPost && s.side===0);
    if (guardPost && !post) continue;
    const u=spawn(g,archer ? 'archer' : 'guard',post ? post.x+file : x,post ? post.z+2 : z,lane);
    Object.assign(u,{role,file,guardPost:guardPost ?? null,reserve:!!reserve});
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
  const raid=posts.length ? posts[(g.wave+act)%posts.length] : null;
  const late=hold && duration-g.time<48;
  const major=late && !g.finalPush;
  const strength=hold ? first ? 27 : 11+Math.floor(g.time/duration*6)
    : kind==='siege' || kind==='capture' ? 7 : 5;
  const z=first && hold ? 27 : kind==='siege' ? 14 : 5;
  const room = Math.max(0,84-g.units.filter(u=>u.side).length);
  emit(g,'wave',{x,z,side:1},{text:'Wave '+g.wave+' · '+(raid ? 'Raid on '+LOCATIONS[raid.lane]+' post' : LOCATIONS[g.lane])});
  for (let n=0;n<Math.min(strength,room);n++) {
    const lane=first ? n%3 : n%3===1 ? (g.lane+2)%3 : g.lane;
    let troop='raider';
    if ((n+pattern)%5===1) troop='scout';
    if ((n+act)%6===0) troop='mage';
    if (n%6===2 && !first) troop='brute';
    if (!first && n<3 && act===3) troop='mage';
    if (!first && n===0 && act===5) troop='brute';
    // In the woods, the vanguard breaks cover right beside the road.
    // Lanterns reveal them before they can get into melee range.
    if (!first && g.mission.biome==='wood' && n<2) {
      const brush=g.brush[g.lane*3+2];
      if (brush) {
        spawn(g,'scout',brush.x+n*2-1,brush.z,g.lane);
        continue;
      }
    }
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
      emit(g,'saved',g.wagon,{text:'Wagon '+g.saved+' · 7 '+cargo+' safe'});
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
    walk(g,cart,destination,cart.speed,dt);
    if (dist(cart,destination)<1) {
      g.count++;
      heal(cart,300);
      emit(g,'saved',cart,{text:'Beacon '+g.count+' reached'});
      if (g.count===3) return finish(g,true,'The wagon reached the last beacon.');
      // Light the beacon and fend off the ambush before setting out.
      g.signalUntil=g.time+10;
      if (g.mission.act===3) {
        g.hero.gold+=35;
        g.hero.earned+=35;
        emit(g,'gold',cart,{amount:35,text:'+35'});
      }
      for (let n=0;n<4+g.mission.act;n++) {
        const flank=(n+g.mission.pattern)%2 ? 1 : -1;
        const escort=g.mission.act;
        const foe=escort===2 ? 'scout' : n%3!==0 ? 'scout' : escort===3 || escort===6 ? 'mage' : 'brute';
        const u=spawn(g,foe,cart.x+flank*(10+n%3),cart.z-3+n);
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
          g.hero.gold+=40;
          g.hero.earned+=40;
          emit(g,'capture',p,{text:'Post claimed · +2 defenders'});
          p.raised=true;
        } else emit(g,'capture',p,{text:'Post retaken · reinforcements restored'});
        g.stats.posts++;
      }
    }
    if (!here && contested) {
      p.progress=Math.max(0,p.progress-dt/20);
      if (p.side===0 && p.progress<1e-7) {
        p.side=2;
        p.progress=0;
        emit(g,'notice',p,{text:'Lost the '+LOCATIONS[p.lane]+' post · reinforcements halted'});
      }
    }
    if (p.side===0 && !contested) p.progress=Math.min(1,p.progress+dt/8);
  }
  const neutral=posts.filter(p=>p.side!==0);
  // A lost post stops mustering new troops. Its surviving pair can still
  // fight, but vacancies stay closed until the banner is raised again.
  g.cap=g.roster.length;
  for (const p of neutral) {
    if (p.raised) g.cap-=2-g.units.filter(u=>u.hp && u.guardPost===p.id).length;
  }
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

function markFoe(g,foe,title,hint,progress) {
  const cover=foe.hidden && g.brush.find(b=>dist(foe,b)<b.r);
  if (cover) mark(g,cover,'Search the brush','Enter the thicket or place a Watch lantern.',progress);
  else mark(g,foe,title,hint,progress);
}

function hunt(g) {
  const foes=g.units.filter(u=>u.kind==='champion' && u.hp>0);
  g.count=3-foes.length;
  if (!foes.length) return finish(g,true,'All three captains fell.');
  // Later captains change patrol routes if left alone. Their wardens
  // move with them and players can still split up the formation.
  for (const u of foes) {
    if (!u.patrol || g.time-u.hitAt<5) continue;
    const along=Math.floor((g.time+u.lane*4)/12)%2;
    u.sentry.z = u.patrol.z + along * (u.patrol.z>24 ? -7 : 7);
    for (const ally of g.units) if (ally.wardFor===u.id) ally.sentry.z=u.sentry.z;
  }
  const captain=nearestTo(g.hero,foes);
  const wardens=g.units.filter(u=>u.hp && u.wardFor===captain.id);
  markFoe(g,nearestTo(g.hero,wardens) || captain,wardens.length ? 'Break the guard' : 'Hunt the captains',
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
  const weak=gates.reduce((a,b)=>a.hp<=b.hp ? a : b);
  const gate=gates.every(s=>s.hp===weak.hp) ? nearestTo(g.hero,gates) : weak;
  mark(g,intact ? gate : enemy,intact ? 'Breach a gate' : (g.mission.targetName || 'Enemy Keep'),
    intact ? 'The '+LOCATIONS[gate.lane]+' gate is weakest. Push with your troops.' : 'Push with your troops into the fortress.',
    Math.ceil(enemy.hp/enemy.maxHp*100)+'%');
}

function boss(g) {
  const leader=g.units.find(u=>u.kind==='boss' && u.hp);
  const title=g.mission.bossName || 'The Drowned';
  if (!leader) {
    g.count=1;
    return finish(g,true,title+' defeated.');
  }
  // The Bailiff and the Hollow King march on the Keep until challenged.
  if (leader.march && g.time>=10) leader.sentry.z=Math.min(48,14+(g.time-10)*.2);
  if (leader.hp/leader.maxHp < [.7,.35,0][leader.phase]) {
    leader.phase++;
    leader.interval*=.9;
    leader.nextSpell=g.time+.2;
    for (const x of [-4,4]) {
      const kind=g.mission.act===2 ? 'scout' : g.mission.act===4 ? 'brute' : 'mage';
      const bodyguard=spawn(g,kind,leader.x+x,leader.z+3);
      if (kind==='scout') bodyguard.hp=bodyguard.maxHp=155;
      bodyguard.wardFor=leader.id;
      bodyguard.sentry={x:bodyguard.x,z:bodyguard.z};
    }
    emit(g,'boss',leader,{text:'Reinforcements!'});
  }
  const bodyguard=nearestTo(g.hero,g.units.filter(u=>u.hp && u.wardFor===leader.id));
  markFoe(g,bodyguard || leader,bodyguard ? 'Break the guard' : title,
    bodyguard ? 'Defeat the bodyguards to weaken '+title+'.' : 'Dodge the marked ground before the strike.',
    Math.ceil(leader.hp/leader.maxHp*100)+'%');
}

export function goals(g,dt) {
  const h=g.hero;
  g.defenders=g.units.filter(u=>u.hp && u.role!=null).length;
  Object.assign(g.stats,{gold:h.earned,kills:h.kills,deaths:h.deaths,assists:h.assists});
  const home=g.mission.keepName || 'The Keep';
  if (!g.keep.hp) return finish(g,false,home+' fell.');
  const threshold=[.85,.5,.25][g.keep.alert || 0];
  if (threshold && g.keep.hp<g.keep.maxHp*threshold) {
    g.keep.alert=(g.keep.alert || 0)+1;
    emit(g,'notice',g.keep,{text:home+' under attack · '+Math.ceil(100*g.keep.hp/g.keep.maxHp)+'% left'});
  }
  switch (g.mission.kind) {
    case 'hold': evacuate(g,dt); break;
    case 'escort': escort(g,dt); break;
    case 'hunt': hunt(g); break;
    case 'capture': capture(g,dt); break;
    case 'siege': siege(g); break;
    case 'boss': boss(g); break;
  }
}
