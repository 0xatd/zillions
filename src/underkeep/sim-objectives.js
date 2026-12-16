import { actor, closest, dist, place, clear, STEP } from './sim-field.js';
import { body, emit, gain, TEAMS } from './sim-economy.js';

export const LIMIT=900;
export const KEY_INTERVAL=150;
const MONSTERS={
  brute:['Chainbound',1520,15,2.5,2.5,1.4,1.05],
  raider:['Delver',580,8,2.1,3.5,1.25,.64],
  mage:['Hex keeper',530,10,7,3,1.65,.7],
};

function muster(g,camp) {
  const scale=1+Math.min(1.4,g.time/330);
  const pack=camp.kind==='key' ? ['brute','raider','mage'] : ['raider','mage','raider'];
  for (const [i,kind] of pack.entries()) {
    const x=camp.x+[0,-2,2][i], z=camp.z+[-1.2,1,1][i]*(camp.z>32?-1:1);
    const [name,hp,damage,range,speed,interval,r]=MONSTERS[kind];
    const unit=body(++g.lastId,kind,2,name,x,z,Math.round(hp*scale),Math.round(damage*scale),range,speed,interval,r);
    unit.camp=camp.id;
    unit.home={x,z};
    g.units.push(unit);
  }
  camp.alive=pack.length;
  camp.respawn=0;
  if (camp.kind==='key') {
    camp.next=g.time+4*KEY_INTERVAL;
    if (g.steps) emit(g,'camp',camp,{text:camp.name+' is open!'});
  }
}

export function prepare(g) {
  for (const base of g.bases) {
    Object.assign(base,{kind:'base',range:9,interval:.8,damage:155,attack:-10});
  }
  // Teams converge on one prize. Starting at a seeded corner, alternate
  // sides of the map. The next wave is scheduled at spawn, never on pickup.
  const first=g.seed%4;
  const order=[first,(first+2)%4,3-first,(5-first)%4];
  for (const [i,camp] of g.camps.entries()) {
    if (camp.kind==='key' && i!==order[0]) camp.respawn=order.indexOf(i)*KEY_INTERVAL;
    else muster(g,camp);
  }
}

function unlock(g,h) {
  g.vault.open=true;
  const {x,z}=g.vault;
  const boss=body(++g.lastId,'boss',2,'The Warden',x,z,38000,64,10,0,1.45,1.8);
  boss.slam=g.time+3;
  boss.pulses=0;
  boss.phase=0;
  boss.warded=false;
  g.units.push(boss);
  emit(g,'unlock',g.vault,{side:h.side,text:TEAMS[h.side]+' opened the vault to both teams!'});
}

function guard(g,s) {
  const own=u=>u.side===s.side && u.shrine===s.id && u.hp;
  if (g.units.filter(own).length<3) {
    // Split guards between partners, initially favoring the shrine captor.
    const partners=g.heroes.filter(h=>h.hp && h.side===s.side);
    const count=h=>g.units.filter(u=>own(u) && u.leader===h.id).length;
    partners.sort((a,b)=>count(a)-count(b) || dist(s,a)-dist(s,b));
    const hp=320+Math.floor(g.time*.4);
    const damage=13+Math.floor(g.time/50);
    const u=body(++g.lastId,'guard',s.side,TEAMS[s.side]+' guard',s.x,s.z,hp,damage,2.4,5.7,1.1,.64);
    u.shrine=s.id;
    u.leader=partners[0]?.id ?? null;
    g.units.push(u);
  }
  s.spawnIn=28;
}

function shrineTick(g,s) {
  const present=g.heroes.filter(h=>h.hp && dist(s,h)<=s.r);
  const side=present[0]?.side;
  s.contested=present.some(h=>h.side!==side);
  if (!s.contested) {
    if (side===undefined || side===s.side || (s.progress && s.claimant!==side)) {
      s.progress=Math.max(0,s.progress-STEP/4);
      if (!s.progress) s.claimant=-1;
    } else {
      s.claimant=side;
      s.progress+=STEP*(present.length>1 ? 1.5 : 1)/6;
      if (s.progress>=1-1e-6) {
        s.side=side;
        s.progress=0;
        s.claimant=-1;
        for (const h of present) { h.captures++; gain(g,h,35,50); }
        emit(g,'capture',s,{text:TEAMS[side]+' took the '+s.name.toLowerCase()});
        s.spawnIn=0;
      }
    }
  }
  if (s.side<0) return;
  s.spawnIn=Math.max(0,s.spawnIn-STEP);
  if (!s.spawnIn && !s.contested) guard(g,s);
}

function end(g,winner,reason) {
  g.outcome={winner,reason};
  emit(g,'end',g.vault,{side:winner,text:reason});
}

// The fourth camp can open while a team is carrying its third key.
// Collection, bot routing and the on-screen objective use the same limit.
export function freeKeys(g,h) {
  return Math.max(0,3-g.bank[h.side]-h.keys-g.heroes[h.seat^1].keys);
}

function collect(g) {
  // Contact, never a last-hit award. Either team can pick up spilled keys
  // before the killer does. Break exact distance ties by rotating priority.
  const priority=(g.steps+g.seed)%4;
  const order=g.heroes.slice(priority).concat(g.heroes.slice(0,priority));
  g.drops=g.drops.filter(d=>{
    if (d.kind==='key' && Math.min(...g.bank)===3) return false;
    if (g.time+1e-6<d.ready) return true;
    const h=closest(order,d,u=>u.hp>0 && clear(g,u,d) &&
      (d.kind==='treasure' || freeKeys(g,u)>0),1.9);
    if (!h) return true;
    const count=d.kind==='key'?Math.min(freeKeys(g,h),d.count):d.count;
    if (d.kind==='key') {
      h.keys+=count;
      d.count-=count;
    } else {
      h.treasure=true;
      h.hidden=false;
      g.vault.carrier=h.id;
    }
    const what=d.kind==='treasure' ? 'the treasure' : count===1 ? 'a key' : count+' keys';
    emit(g,'pickup',h,{kind:d.kind,count,text:h.name+' took '+what});
    return d.kind==='key' && d.count>0;
  });
  for (const h of g.heroes) {
    if (!h.hp) continue;
    const base=g.bases[h.side];
    if (dist(h,base)>base.r) continue;
    if (h.keys) {
      const count=Math.min(h.keys,3-g.bank[h.side]);
      g.bank[h.side]+=count;
      h.banked+=count;
      h.keys=0;
      gain(g,h,65*count,80*count);
      emit(g,'bank',h,{count,text:TEAMS[h.side]+' banked '+g.bank[h.side]+' of 3 keys'});
      if (!g.vault.open && g.bank[h.side]===3) unlock(g,h);
    }
    if (h.treasure) {
      end(g,h.side,TEAMS[h.side]+' brought the treasure home');
      return;
    }
  }
}

function timeout(g) {
  const count=side=>g.shrines.filter(s=>s.side===side).length;
  const kills=side=>g.heroes.filter(h=>h.side===side).reduce((n,h)=>n+h.kills,0);
  for (const [balance,reason] of [
    [(actor(g,g.vault.carrier)?.side ?? .5)-.5,'held the treasure'],
    [g.bank[1]-g.bank[0],'banked more keys'],
    [count(1)-count(0),'held more shrines'],
    [kills(1)-kills(0),'defeated more heroes'],
  ]) {
    if (!balance) continue;
    const winner=balance>0 ? 1 : 0;
    return end(g,winner,'Time expired. '+TEAMS[winner]+' '+reason);
  }
  end(g,-1,'Time expired in a draw');
}

export function objectivesTick(g) {
  for (const c of g.camps) {
    if (c.alive || (c.kind==='key' && Math.min(...g.bank)>=3)) continue;
    if (c.next) c.respawn=Math.max(0,Math.round((c.next-g.time)*20)/20);
    else c.respawn=Math.max(0,Math.round(c.respawn*20-1)/20);
    if (c.kind==='key' && c.respawn===15) emit(g,'warning',c,{text:c.name+' opens in 15s'});
    if (!c.respawn) muster(g,c);
  }
  for (const s of g.shrines) shrineTick(g,s);
  collect(g);
  if (!g.outcome && g.time>=LIMIT) timeout(g);
}

export function objective(g,seat) {
  const h=g.heroes[seat], ally=g.heroes[seat^1];
  const base=g.bases[h.side], bank=g.bank[h.side];
  const show=(p,title,detail)=>({title,detail,...place(p)});
  if (g.outcome) return show(base,'Match over',g.outcome.reason);
  if (h.treasure) return show(base,'Bring the treasure home','Reach your refuge alive to win.');
  if (ally.treasure) return show(ally,'Protect '+ally.name,'Escort the treasure to your refuge.');
  if (g.vault.carrier) return show(actor(g,g.vault.carrier),'Stop the carrier','Defeat them before they reach their refuge.');
  if (g.vault.defeated) return show(g.drops.find(d=>d.kind==='treasure'),'Take the treasure','Walk over it, then return to your refuge.');
  if (h.keys) return show(base,h.keys===1?'Bank your key':'Bank your keys','Reach your refuge alive. Death drops keys.');
  const keeper=closest(g.units,h,u=>u.warden && u.hp);
  if (keeper) return show(keeper,'Slay the Hex Keepers','Defeat both to drop the ward and stun the Warden.');
  if (g.units.some(u=>u.kind==='boss' && u.wake)) return show(g.vault,'Dodge the seals','Two Hex Keepers are about to emerge.');
  if (g.vault.open) return show(g.vault,'Defeat the Warden',bank>=3 ?
    'Your keys give +25% damage to the Warden.' : 'Both teams can take the treasure.');
  if (!freeKeys(g,h)) return show(ally,'Protect '+ally.name,'Escort the final key to your refuge.');
  const loose=closest(g.drops,h,d=>d.kind==='key');
  if (loose) return show(loose,'Take the fallen key','Walk over it, then bring it home.');
  const rival=closest(g.heroes,h,u=>u.side!==h.side && u.keys && !u.hidden,22);
  if (rival) return show(rival,'Steal the key','Defeat the carrier and take the key home.');
  if (ally.keys) return show(ally,'Protect '+ally.name,'Escort the key to your refuge.');
  const next=g.camps.filter(c=>c.kind==='key' && !c.alive).sort((a,b)=>a.respawn-b.respawn)[0];
  const shrine=closest(g.shrines,h,s=>s.side!==h.side);
  if (shrine && dist(h,shrine)<=shrine.r) return show(shrine,shrine.contested?'Break the contest':'Hold the shrine',
    shrine.contested?'Drive rivals out of the ring.' : 'Stay inside to summon allied guards.');
  const camp=closest(g.camps,h,c=>c.kind==='key' && c.alive);
  if (camp) return show(camp,'Clear the key camp','Defeat all monsters. Take the key home.');
  if (next && next.respawn<=15) return show(next,'Rally at the next key',next.name+' opens in '+Math.ceil(next.respawn)+'s.');
  const gold=closest(g.camps,h,c=>c.kind==='gold' && c.alive);
  if (shrine && (!gold || dist(h,gold)>8)) return show(shrine,'Capture a shrine','Hold the ring to summon allied guards.');
  if (gold) return show(gold,'Raid a gold camp','Buy gear while key camps recover.');
  return show(next,'Prepare for the next key','A key camp opens in '+Math.ceil(next.respawn)+'s.');
}
