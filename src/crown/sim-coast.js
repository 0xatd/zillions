import { build, dist } from './sim-field.js';
import { spawn, hit } from './sim-combat.js';
import { emit, heal } from './sim-gear.js';
import { fireside, plots, spring, idol, works, campRadius, hasWorks as owns, cleanWater, canInvoke } from './settlement.js';

const stockpiles=[[28,39],[51,39],[24,24],[54,21],[34,26],[61,48]];
const at=(who,point,r)=>who.hp && dist(who,point)<=r;
const notify=(g,text,where=fireside)=>emit(g,'notice',where,{text});

export function landing(g) {
  const {night,houses}=g.mission;
  // Same walkable limits as the silhouette of the tree line and the surf.
  const rocks=[[7,32,14,64],[73,32,14,64],[40,4,52,8],[40,61,52,6],
    [40,11,10,6],[23,32,5,4],[53,29,6,4],[31,17,3,4],[61,16,4,6]];
  for(const [x,z] of plots.slice(0,Math.min(3,houses.length+1))) rocks.push([x,z,4,3]);
  for(const box of rocks)build(g,'wall',2,...box,1);
  g.brush=[{x:29,z:29,r:3.1},{x:61,z:41,r:3.1}];
  g.waves=3;
  const offset=(night-1)%stockpiles.length;
  const piles=Array.from({length:4},(_,i)=>{
    const [x,z]=stockpiles[(i+offset)%stockpiles.length];
    return {x,z};
  });
  g.coast={hp:100,wood:0,piles,water:35,built:false,work:0,prayers:0,invoke:0,
    dusk:42,storm:false};
  g.nextWave=g.coast.dusk;
  g.total=night===1?2:3;
}

function beast(g,kind,x,z,guard=false) {
  const u=spawn(g,kind,x,z);
  const depth=Math.min(9,g.mission.night-1);
  const [name,hp,damage]={
    mage:['Brineborn',340,33],brute:['Canopy ape',810,67],boss:['Cinderwing',3250,84],
  }[kind];
  u.name=name;
  u.hp=u.maxHp=Math.round(hp*g.scale*(1+.17*depth));
  u.damage=Math.round(damage*g.scale*(1+.065*depth));
  u.sentry=guard?{x,z}:{...fireside};
  u.guard=guard;
  if(kind==='boss') {
    u.phase=2;
    u.speed=4;
  }
}

export function foragers(g) {
  const {night}=g.mission;
  beast(g,'mage',29,36,true);
  beast(g,'brute',50,33,true);
  if(night>1)beast(g,'brute',24,21,true);
  if(night>2)beast(g,'mage',39,19,true);
}

function wave(g) {
  const day=g.mission.night;
  const last=++g.wave===g.waves;
  g.stats.waves=g.wave;
  if(owns(g,'stores'))for(const friend of [g.hero,g.companion])heal(friend,300);
  const east=(day+g.wave)%2===0;
  const x=east?63:17;
  const wing=last && day>=3;
  const n=2+Number(day>=2)+Number(day>=5);
  for(let i=0;i<n;i++)beast(g,i===0 || (i===2 && day>=2)?'brute':'mage',x,36+i*2.7);
  if(g.wave>1)beast(g,'mage',80-x,41);
  if(wing)beast(g,'boss',40,19);
  g.nextWave=g.time+16;
  emit(g,'wave',fireside,{text:wing?'Cinderwing · Dodge the spreading flame':
    (g.wave===1?'Nightfall · ':'')+(east?'East':'West')+' flank'+(g.wave>1?' · Watch the other side':'')});
}

function gather(g,dt) {
  const c=g.coast,h=g.hero;
  if(!h.hp)return;
  if(!c.built) {
    const index=c.piles.findIndex(p=>at(h,p,2.3));
    if(index>=0 && c.wood<g.total) {
      c.piles.splice(index,1);
      c.wood++;
      notify(g,'Timber · '+c.wood+' / '+g.total,h);
    }
    if(c.wood===g.total && at(h,fireside,3.5)) {
      c.work=Math.min(1,c.work+dt/2);
      if(c.work>=1) {
        c.built=true;
        if(owns(g,'repair'))c.hp=Math.min(100,c.hp+40);
        if(cleanWater(g))c.water=90;
        if(!c.storm)g.nextWave=c.dusk=Math.min(c.dusk,g.time+6);
        notify(g,works[g.mission.job][0]+' complete'+(c.storm?'':' · Dusk approaches'));
      }
    }
  }
  if(c.water<60 && at(h,spring,2.7)) {
    c.water=90;
    heal(h,180);
    h.mana=h.maxMana;
    notify(g,'Fresh water · Fen restored',spring);
  }
  // Invoke deliberately. A passing dodge cannot volunteer the town.
  if(canInvoke(g) && at(h,idol,3)) {
    c.invoke+=dt/2;
    if(c.invoke>=1) {
      c.prayers++;
      c.invoke=0;
      c.hp=Math.min(100,c.hp+(owns(g,'stone')?100:50));
      for(const x of [36,44])beast(g,'mage',x,20);
      notify(g,'The stone answers · Brineborn at your back',idol);
    }
  } else c.invoke=0;
}

function pressure(g,dt) {
  const c=g.coast;
  const safe=cleanWater(g);
  if(!safe)c.water=Math.max(0,c.water-dt);
  const storm=c.storm?(owns(g,'stairs')?.36:.72):0;
  const drought=c.water>0?0:1.55;
  const exposed=c.built?0:1.15;
  const inside=g.units.filter(u=>u.side && at(u,fireside,campRadius));
  c.hp=Math.max(0,c.hp-dt*g.difficulty*(storm+drought+exposed+inside.length*(owns(g,'net')?1.2:2.4)));
  if(g.steps%40===0) {
    if(owns(g,'beacon') && inside.length) {
      for(const u of inside)hit(g,fireside,u,115);
      emit(g,'cast',fireside,{slot:0,fromX:fireside.x,fromZ:fireside.z,r:campRadius});
    }
    if(owns(g,'balm'))for(const friend of [g.hero,g.companion])if(at(friend,fireside,8))heal(friend,80);
  }
}

function guide(g) {
  const c=g.coast,h=g.hero;
  const mark=(point,label,hint,progress)=>{
    g.focus={x:point.x,z:point.z,label};
    g.hint=hint;
    g.progress=progress;
  };
  if(c.invoke)return mark(idol,'At the black frog','Hold to mend camp and summon Brineborn.',Math.floor(c.invoke*100)+'%');
  if(c.wood<g.total) {
    const p=c.piles.reduce((a,b)=>dist(a,h)<dist(b,h)?a:b);
    return mark(p,'Gather timber','Right-click a gold ring to collect the wood.',c.wood+'/'+g.total);
  }
  if(!c.built)return mark(fireside,'Build at the fire','Stand in the camp ring for two seconds.',Math.floor(c.work*100)+'%');
  if(c.water<16)return mark(spring,'Fetch clean water','Dry camp takes damage. Visit the east spring.',Math.ceil(c.water)+'s');
  const threat=g.units.filter(u=>u.hp && u.side && !u.guard).sort((a,b)=>dist(a,fireside)-dist(b,fireside))[0];
  const status=g.wave+'/'+g.waves+' waves';
  if(threat)return mark(threat.hidden?fireside:threat,'Protect the camp',threat.kind==='boss'?'Step out of the line of fire.':
    'Drive them outside the ring to stop the damage.',status);
  return mark(fireside,'Guard the fire',c.hp<65 && !c.prayers?'Stand before the frog in the north for repairs.':'Keep enemies out of the camp ring.',status);
}

export function coastTick(g,dt,finish) {
  const c=g.coast;
  if(g.fallen)return finish(g,'lost','Fen fell in the jungle.');
  gather(g,dt);
  // The second storm and later bring two squalls, timed between attacks.
  // Alternate their sweep so that neither flank is always safe.
  if(c.storm && g.mission.night>=2 && g.wave<g.waves && g.steps===Math.round((g.nextWave-6)*20)) {
    const sign=g.wave===1?-1:1;
    for(let i=0;i<3;i++)g.zones.push({id:0,side:1,kind:'squall',name:'Storm surge',
      x:fireside.x+sign*(i-1)*6,z:fireside.z,r:3.2,until:g.time+1.6+i*.32,
      damage:Math.round(112*g.scale)});
    emit(g,'wave',fireside,{text:'Storm surge · Move off the fire'});
  }
  if(g.wave<g.waves && g.time>=g.nextWave) {
    c.storm=true;
    wave(g);
  }
  pressure(g,dt);
  if(c.hp<=0)return finish(g,'lost','The camp washed away.');
  if(g.wave===g.waves && c.built && !g.units.some(u=>u.side && u.hp && !u.guard))
    return finish(g,'won','The fire is still burning.');
  guide(g);
}
