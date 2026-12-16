import { HEROES, item, quote, sellPrice } from './heroes.js';
import { actor, actors, dist, STEP } from './sim-field.js';

export const TEAMS = ['Dawn','Dusk'];
export function emit(g,type,source,detail={}) {
  g.events.push({
    id:++g.seq, time:g.time, type, source:source.id, x:source.x, z:source.z,
    side:source.side ?? 2, ...detail,
  });
  if (g.events.length>72) g.events.shift();
}

export function reject(h,notice) {
  h.notice=notice;
  return false;
}

export function body(id,kind,side,name,x,z,hp,damage,range,speed,interval,radius) {
  return {
    id, kind, side, name, x, z, hp, maxHp:hp, damage, range, speed, interval, radius,
    facing:side===0 ? Math.PI/2 : -Math.PI/2, moving:false, hidden:false,
    attack:-10, target:null, shield:0, stun:0, slow:0, reveal:0,
  };
}

// Recompute from item IDs on each change. Sales never kill the wearer and
// repeated buying/selling cannot refill a pool.
function stats(h) {
  const spec=HEROES[h.key], rank=h.level-1;
  const sum=key=>h.items.reduce((n,k)=>n+(item(k)[key] || 0),0);
  const hp=h.maxHp, mana=h.maxMana;
  h.maxHp=spec.hp+rank*50+sum('hp');
  h.maxMana=spec.mana+rank*16;
  if (h.hp>0) h.hp=Math.max(1,h.hp+h.maxHp-hp);
  h.mana=Math.min(h.maxMana,h.mana+h.maxMana-mana);
  h.damage=spec.damage+rank*4+sum('damage');
  h.interval=spec.interval/(1+sum('haste'));
  h.speed=spec.speed*(1+Math.min(.35,sum('speed')));
  h.power=1+rank*.10+sum('power');
  h.regen=3+sum('regen');
  h.manaRegen=4+sum('mana');
  h.drain=sum('drain');
  h.nextXp=h.level<10 ? 105+25*rank+9*rank*rank : 0;
}

export function hero(key,seat,base) {
  const spec=HEROES[key];
  const z=base.z+((seat===0 || seat===3) ? -1.7 : 1.7);
  const h=body(seat+1,'hero',base.side,spec.name,base.x,z,spec.hp,spec.damage,spec.range,spec.speed,spec.interval,.75);
  Object.assign(h,{
    key, seat, level:1, xp:0, mana:spec.mana, maxMana:spec.mana, cd:[0,0,0,0], dodgeCd:0,
    goal:null, keys:0, treasure:false, kills:0, deaths:0, assists:0, monsters:0, captures:0,
    banked:0, swings:0, gold:65, goldEarned:0, items:[], itemCd:{}, respawn:0, notice:'',
  });
  stats(h);
  return h;
}

export function gain(g,h,gold,xp,quiet=false) {
  if (gold) {
    h.gold+=gold;
    h.goldEarned+=gold;
    if (!quiet) emit(g,'gold',h,{amount:gold});
  }
  if (!h.nextXp) return;
  h.xp+=xp;
  while (h.nextXp && h.xp>=h.nextXp) {
    h.xp-=h.nextXp;
    h.level++;
    stats(h);
    emit(g,'level',h,{text:h.name+' reached level '+h.level});
    if (!h.nextXp) h.xp=0;
  }
}

export function heal(g,u,n,by=u.id) {
  if (!u.hp || u.hp>=u.maxHp || n<=0) return;
  const amount=Math.min(u.maxHp-u.hp,Math.round(n));
  u.hp+=amount;
  if (amount>=10) emit(g,'heal',u,{by,amount:Math.round(amount)});
}

export function protect(g,u,amount,time=5) {
  u.shield=Math.max(u.shield,Math.round(amount));
  u.coverUntil=Math.max(u.coverUntil || 0,g.time+time);
}

export function zone(g,kind,u,p,r,seconds) {
  const area={
    id:++g.lastId, kind, side:u.side, source:u.id, x:p.x, z:p.z, r,
    start:g.time, end:g.time+seconds,
  };
  g.zones.push(area);
  return area;
}

export function trade(g,h,{type,slot,key}) {
  if (type==='buy') {
    const {price,consumes,reason}=quote(h,key);
    if (reason) return reject(h,reason);
    h.items=h.items.filter((_,i)=>!consumes.includes(i));
    h.items.push(key);
    h.gold-=price;
    stats(h);
    emit(g,'buy',h,{key,amount:price});
    return true;
  }
  if (!Number.isInteger(slot) || slot<0 || slot>=h.items.length) return reject(h,'Empty slot');
  key=h.items[slot];
  const entry=item(key);
  if (type==='sell') {
    h.gold+=sellPrice(key);
    h.items.splice(slot,1);
    stats(h);
    emit(g,'sell',h,{key,amount:sellPrice(key)});
    return true;
  }
  if (!entry.active) return reject(h,'Always active');
  if (!h.hp) return reject(h,'Wait for respawn');
  if (h.stun || h.taunt) return reject(h,'Cannot use an item yet');
  if (h.itemCd[key]) return reject(h,entry.name+' is recharging');
  if (key==='ward') zone(g,'ward',h,h,13,60);
  if (key==='tonic') { heal(g,h,180); h.mana=Math.min(h.maxMana,h.mana+70); }
  if (key==='oak') protect(g,h,230,6);
  if (key==='comet') h.cd.fill(0,0,3);
  if (key==='oath') {
    for (const ally of actors(g)) if (ally.side===h.side && dist(h,ally)<=9) heal(g,ally,300,h.id);
  }
  if (entry.consumable) h.items.splice(slot,1);
  h.itemCd[key]=entry.cooldown;
  emit(g,'use',h,{key});
  return true;
}

export function drop(g,u,kind,count=1) {
  g.drops.push({id:++g.lastId,kind,count,x:u.x,z:u.z,ready:g.time+.9});
  const what=kind==='treasure' ? 'the treasure' : count===1 ? 'a key' : count+' keys';
  emit(g,'drop',u,{kind,count,text:u.name+' dropped '+what});
}

function fall(g,h,by) {
  h.deaths++;
  h.respawn=g.vault.defeated ? 7 : 7+Math.floor(h.level*.7);
  h.moving=h.hidden=false;
  h.goal=h.target=null;
  h.shield=0;
  for (const key of effects) h[key]=0;
  if (h.keys) { drop(g,h,'key',h.keys); h.keys=0; }
  if (h.treasure) {
    drop(g,h,'treasure');
    h.treasure=false;
    g.vault.carrier=null;
  }
  const killer=by.kind==='hero' ? by : actor(g,h.lastHit);
  if (killer && (by===killer || g.time-h.hitAt<=6)) {
    killer.kills++;
    // Hunt higher-level opponents for a comeback bounty.
    const bonus=20*Math.max(0,h.level-killer.level);
    gain(g,killer,42+bonus,70+bonus);
    const ally=g.heroes[killer.seat^1];
    if (dist(h,ally)<=14 || g.time-(h.hitBy?.[ally.seat] ?? -10)<=7) {
      ally.assists++;
      gain(g,ally,24,45);
    }
  }
  h.lastHit=null;
  h.hitBy={};
}

function bounty(g,u,by) {
  const camp=g.camps.find(c=>c.id===u.camp);
  if (camp && !--camp.alive) {
    camp.respawn=camp.kind==='key' ? Math.max(0,camp.next-g.time) : 36;
    if (camp.kind==='key') drop(g,u,'key');
  }
  if (u.warden && !g.units.some(v=>v.warden===u.warden && v.hp)) {
    const boss=actor(g,u.warden);
    if (boss?.hp) {
      boss.warded=false;
      boss.stun=3;
      boss.slam=g.time+5;
      emit(g,'break',boss,{text:'Ward shattered! The Warden is stunned for 3s.'});
    }
  }
  if (u.kind==='boss') {
    for (const keeper of g.units) if (keeper.warden===u.id) keeper.hp=0;
    g.vault.defeated=true;
    emit(g,'slain',u,{text:'The Warden fell. Claim the treasure!'});
    drop(g,u,'treasure');
  }
  if (by.side===2) return;
  const [gold,xp]=u.kind==='boss' ? [140,250] : u.kind==='guard' ? [10,15] :
    camp?.kind==='gold' ? [31,38] : u.kind==='brute' ? [55,80] : [28,40];
  for (const h of g.heroes) {
    if (h.side!==by.side) continue;
    if (h===by || (h.hp && dist(u,h)<=14)) {
      if (h===by && u.kind!=='guard') h.monsters++;
      gain(g,h,h===by ? gold : Math.ceil(gold*.75),xp);
    }
  }
}

export function hit(g,by,u,damage) {
  if (!u.hp || u.side===by.side || u.evade || u.safe) return 0;
  if (u.kind==='boss') {
    if (g.bank[by.side]>=3) damage*=1.25;
    if (u.warded) damage*=.4;
  }
  let n=Math.round(damage);
  if (u.shield) {
    const used=Math.min(n,u.shield);
    u.shield-=used;
    n-=used;
  }
  if (n<=0) return 0;
  const amount=Math.min(u.hp,n);
  u.hp-=amount;
  emit(g,'hit',u,{by:by.id,amount:Math.ceil(amount)});
  if (u.kind==='hero' && by.kind==='hero') {
    u.lastHit=by.id;
    u.hitAt=g.time;
    (u.hitBy ||= {})[by.seat]=g.time;
  }
  if (u.hp<=0) {
    const text=by.name+' defeated '+u.name;
    emit(g,'death',u,{killer:by.id,text});
    if (u.kind==='hero') fall(g,u,by);
    else bounty(g,u,by);
  }
  return amount;
}

const effects=['stun','slow','reveal','haste','root','taunt','curse','vanish','burn','evade','safe'];
const decay=n=>Math.max(0,Math.round(n*20-1)/20);

export function recover(g,u) {
  u.moving=false;
  if (u.shield && u.coverUntil<=g.time) u.shield=0;
  for (const key of effects) if (u[key]) u[key]=decay(u[key]);
  if (u.kind!=='hero') return;
  if (g.steps%40===0) {
    const gap=Math.max(0,...g.heroes.map(h=>h.level-u.level));
    gain(g,u,2,2+gap*2,true);
  }
  for (let i=0; i<4; i++) if (u.cd[i]) u.cd[i]=decay(u.cd[i]);
  if (u.dodgeCd) u.dodgeCd=decay(u.dodgeCd);
  for (const key in u.itemCd) if (u.itemCd[key]) u.itemCd[key]=decay(u.itemCd[key]);
  const base=g.bases[u.side];
  if (u.respawn) {
    u.respawn=decay(u.respawn);
    if (!u.respawn) {
      u.hp=u.maxHp;
      u.mana=u.maxMana;
      u.x=base.x;
      u.z=base.z+(u.seat%2 ? 1.7 : -1.7);
      u.safe=2;
      emit(g,'respawn',u,{text:u.name+' returned'});
    }
  }
  if (!u.hp) return;
  const home=dist(u,base)<=base.r;
  u.hp=Math.min(u.maxHp,u.hp+(u.regen+(home ? .20*u.maxHp:0))*STEP);
  u.mana=Math.min(u.maxMana,u.mana+(u.manaRegen+(home ? .24*u.maxMana:0))*STEP);
}
