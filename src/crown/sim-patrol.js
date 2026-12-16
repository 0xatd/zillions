import { dist, walk, visible } from './sim-field.js';
import { emit } from './sim-gear.js';

// Prison packs share terrain and attack rules with the army. Each
// creature can spend a turn on its own movement or a committed attack.
export function patrolAction(g,u,v,dt) {
  const d=dist(u,v);
  if (u.kind==='brute' && d<3.1 && g.time>=u.nextSpell) {
    // Stay put. Killing a Shellback during the wind-up cancels the blow.
    u.facing=Math.atan2(v.x-u.x,v.z-u.z);
    u.smashAt=g.time+1.3;
    u.nextSpell=g.time+6;
    u.revealUntil=u.smashAt+.4;
    g.zones.push({id:u.id,kind:u.kind,x:u.x,z:u.z,r:3.65,side:1,
      until:u.smashAt,damage:Math.round(2.2*u.damage)});
    return true;
  }
  if (u.rootUntil>g.time || u.slowUntil>g.time || u.taunted>g.time) return false;
  if (u.kind==='scout' && d>3.6 && d<=8.5 && g.time>=u.nextSpell) {
    // Dash to the point where the target was. A sidestep makes it overshoot.
    u.pounce={x:v.x,z:v.z,until:g.time+.62};
    u.nextSpell=g.time+4.5;
    u.revealUntil=g.time+1.2;
    emit(g,'pounce',u,{source:u.id,toX:v.x,toZ:v.z});
    return true;
  }
  if (u.kind==='mage' && d<4.2 && d>.1 && g.time-u.attack<.85) {
    const back={x:u.x+2*(u.x-v.x)/d,z:u.z+2*(u.z-v.z)/d};
    if (visible(g,u,back) && walk(g,u,back,u.speed,dt)) {
      u.facing=Math.atan2(v.x-u.x,v.z-u.z);
      return true;
    }
  }
  return false;
}

export function pursuit(g,u,dt) {
  if (u.smashAt+.7>g.time) return true;
  if (!u.pounce) return false;
  if (g.time<u.pounce.until && !(u.rootUntil>g.time || u.slowUntil>g.time || u.taunted>g.time) &&
      visible(g,u,u.pounce) && walk(g,u,u.pounce,14,dt)) return true;
  delete u.pounce;
  return false;
}
