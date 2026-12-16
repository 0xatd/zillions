import { dist, visible } from './sim-field.js';
import { emit, skills } from './sim-gear.js';

// The warning is a fixed imprint on the floor. Neither the target nor
// a collision with another unit can drag it during the wind-up.
export function inStrike(s,p,margin=0) {
  if (s.kind==='toll') {
    const d=dist(p,s);
    return d>=s.inner-margin && d<=s.outer+margin;
  }
  const x=p.x-s.x, z=p.z-s.z;
  const along=x*s.dx+z*s.dz;
  return along>=-margin && along<=s.length+margin && Math.abs(x*s.dz-z*s.dx)<=s.width+margin;
}

export function windUp(g,u) {
  const h=g.hero;
  const d=dist(u,h);
  if (!h.hp || h.hidden || u.nextSpell>g.time || d>12 || !visible(g,u,h)) return false;
  // The surviving jailer inherits the other's attack. Start with his own,
  // then alternate. In close quarters the toll would already be safe.
  const other=u.jailer==='chain' ? 'toll' : 'chain';
  const attack=g.count && u.lastStrike===u.jailer ? other : u.jailer;
  const kind=attack==='toll' && d>5.5 ? 'toll' : 'chain';
  const duration=(kind==='toll' ? 1.85 : 1.5)+(g.difficulty<1 ? .4 : g.difficulty>1 ? -.2 : 0);
  const s={kind,x:u.x,z:u.z,start:g.time,until:g.time+duration};
  if (kind==='toll') Object.assign(s,{inner:5.25,outer:15});
  else {
    const dx=d ? (h.x-u.x)/d : 0, dz=d ? (h.z-u.z)/d : 1;
    Object.assign(s,{dx,dz,width:2.75,length:18});
    u.facing=Math.atan2(dx,dz);
  }
  u.lastStrike=kind;
  u.strike=s;
  u.revealUntil=s.until+2.5;
  u.hidden=false;
  emit(g,'windup',u,{kind});
  return true;
}

export function resolveStrike(g,u,hit) {
  const s=u.strike;
  if (g.time+1e-7<s.until) return;
  delete u.strike;
  u.slamAt=g.time;
  // Leaving him unchecked brings the next blow sooner. A clean dodge
  // buys breathing room to aim the counter, even on Veteran.
  const h=g.hero;
  const dodged=h.hp>0 && (!inStrike(s,h) || h.evadeUntil>g.time);
  u.nextSpell=g.time+(!dodged && g.difficulty>=1 ? .65 : g.count ? 3.1 : 3.7);
  const damage=g.difficulty<1 ? 96 : g.difficulty>1 ? 300 : 240;
  for (const v of [h,g.companion]) {
    if (v.hp && inStrike(s,v)) hit(g,u,v,damage);
  }
  emit(g,'slam',s,{shape:s,dodged});
  if (!dodged) return;
  u.openUntil=g.time+2.5;
  h.cd[0]=0;
  h.mana=Math.min(h.maxMana,h.mana+skills(h.key)[0].mana);
}

export function jailerGoal(g,u) {
  const name=u.name || 'The Jailer';
  const progress=name+' · '+Math.ceil(100*u.hp/u.maxHp)+'%';
  if (u.strike) {
    const bell=u.strike.kind==='toll';
    return [bell ? 'Step inside' : 'Sidestep',bell ? 'Get into the green eye or flee the ring.' :
      'Move off the red lane before the chain falls.',progress];
  }
  if (u.openUntil>g.time) return ['Break his guard','Cast Thorn Rain on him now for a burst of damage.',progress];
  return ['Defeat the '+name.slice(4),
    'Dodge his strike to recharge Thorn Rain.',g.count+'/2 keys'];
}
