import { HEROES } from './heroes.js';
import { actor, actors, clear, direction, dist, place, point, slide } from './sim-field.js';
import { emit, heal, hit, protect, reject, zone } from './sim-economy.js';

export const dashes={ sniper:1,turtle:0,danny:3,lina:2,axe:3 };
export function castError(g,h,slot) {
  const skill=Number.isInteger(slot) && HEROES[h.key].skills[slot];
  if (!skill) return 'Unknown skill';
  if (!h.hp) return 'Wait for respawn';
  if (h.level<skill.level) return 'Unlocks at level '+skill.level;
  if (h.stun || h.taunt) return 'Cannot cast yet';
  if (h.cd[slot]) return skill.name+' is recharging';
  if (h.mana<skill.mana) return 'Need '+Math.ceil(skill.mana-h.mana)+' more mana';
  if (h.root && slot===dashes[h.key]) return 'Rooted';
  return '';
}

export function dodge(g,h,p) {
  if (h.dodgeCd) return reject(h,'Dodge is recharging');
  if (h.root) return reject(h,'Rooted');
  const start=place(h);
  if (!slide(g,h,p,h.treasure?2:5)) return reject(h,'No space to dodge');
  h.goal=h.target=null;
  h.dodgeCd=9;
  h.evade=.3;
  emit(g,'dodge',h,{...start,tx:h.x,tz:h.z});
  return true;
}

function withinLine(a,b,u,r) {
  const dx=b.x-a.x, dz=b.z-a.z;
  const along=((u.x-a.x)*dx+(u.z-a.z)*dz)/(dx*dx+dz*dz || 1);
  if (along<0 || along>1.01) return false;
  return dist(u,{x:a.x+dx*along,z:a.z+dz*along})<=r;
}

export function inflict(u,key,seconds) {
  if (!u.hp || u.evade || u.safe) return;
  if (u.kind==='boss' && (key==='root' || key==='stun' || key==='taunt')) return;
  u[key]=Math.max(u[key] || 0,seconds);
}

function cleanse(u,seconds) {
  u.root=u.slow=0;
  u.haste=seconds;
}

// Target, costs and effects are resolved atomically. A leap may stop short at
// masonry. A point spell cast through a wall must not consume a cooldown.
export function cast(g,h,slot,x,z) {
  const error=castError(g,h,slot);
  if (error) return reject(h,error);
  const skill=HEROES[h.key].skills[slot];
  const start=place(h), power=h.power;
  const move=slot===dashes[h.key];
  let p=start;
  if (skill.range) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return reject(h,'Choose a target');
    const target=point(x,z);
    if (skill.line && dist(h,target)<.05) return reject(h,'Choose a direction');
    if (move) {
      if (slide(g,h,target,h.treasure ? 2 : skill.range)) h.goal=h.target=null;
      p=place(h);
    } else {
      p=direction(h,target,skill.range,!!skill.line);
      if (!skill.line && !clear(g,h,p)) return reject(h,'Wall in the way');
      h.facing=Math.atan2(p.x-h.x,p.z-h.z);
    }
  }
  h.mana-=skill.mana;
  h.cd[slot]=skill.cooldown;
  if (h.key==='danny' && slot===1) { h.vanish=4; h.reveal=0; }
  else { h.vanish=0; h.reveal=1.5; h.hidden=false; }
  emit(g,'cast',h,{...start,key:h.key,slot,tx:p.x,tz:p.z,r:skill.radius});
  const nearby=actors(g).filter(u=>u.hp && (skill.line ?
    withinLine(start,p,u,skill.radius) && clear(g,start,u) :
    dist(p,u)<=skill.radius && clear(g,p,u)));
  const foes=nearby.filter(u=>u.side!==h.side), allies=nearby.filter(u=>u.side===h.side);
  const harm=(u,n)=>hit(g,h,u,n*power*(h.key==='lina' && u.burn?1.35:1));
  const damage=n=>foes.forEach(u=>harm(u,n));
  const affect=(key,time)=>foes.forEach(u=>inflict(u,key,time));
  const shield=n=>allies.forEach(u=>protect(g,u,n*power));
  const mend=n=>allies.forEach(u=>heal(g,u,n*power,h.id));
  switch (h.key) {
    case 'sniper':
      if (slot===0) { damage(78); affect('slow',3); }
      if (slot===1) zone(g,'slow',h,start,skill.radius,4);
      if (slot===2) { shield(130); affect('reveal',5); }
      if (slot===3) for (const u of foes) harm(u,u.slow?330:165);
      break;
    case 'turtle':
      if (slot===0) { damage(82); affect('stun',1); }
      if (slot===1) {
        protect(g,h,180*power);
        for (const u of foes) { inflict(u,'taunt',2); u.tauntedBy=h.id; }
      }
      if (slot===2) { mend(85); shield(85); }
      if (slot===3) { damage(175); affect('stun',2); }
      break;
    case 'danny':
      if (slot===0) { damage(75); affect('curse',5); }
      if (slot===2) {
        affect('root',1.6);
        let drained=0;
        for (const u of foes) drained+=harm(u,55);
        heal(g,h,Math.min(165*power,drained));
      }
      if (slot===3) for (const u of foes) harm(u,u.curse?280:155);
      break;
    case 'vesper':
      if (slot===0) { mend(70); damage(78); }
      if (slot===1) allies.forEach(u=>cleanse(u,3));
      if (slot===2) { shield(145); affect('slow',3); }
      if (slot===3) zone(g,'heal',h,p,skill.radius,6).power=power;
      break;
    case 'lina':
      if (slot===0) { damage(95); affect('burn',4); }
      if (slot===1) zone(g,'burn',h,p,skill.radius,5).power=power;
      if (slot===2) { damage(65); affect('slow',2); }
      if (slot===3) zone(g,'danger',h,p,skill.radius,1).power=power;
      break;
    case 'axe':
      if (slot===0) { damage(92); heal(g,h,Math.min(4,foes.length)*25*power); }
      if (slot===1) { cleanse(h,4); protect(g,h,125*power,4); }
      if (slot===2) {
        const first=foes.sort((a,b)=>dist(a,h)-dist(b,h))[0];
        if (first) {
          harm(first,60);
          inflict(first,'slow',2);
          if (first.hp && !first.evade && !first.safe && first.kind!=='boss') {
            slide(g,first,h,Math.max(0,dist(first,h)-1.6));
          }
        }
      }
      if (slot===3) for (const u of foes) harm(u,u.hp<.4*u.maxHp?300:150);
      break;
  }
  return true;
}

export function zonesTick(g) {
  for (const p of g.zones) {
    if (p.kind==='ward') continue;
    const source=actor(g,p.source);
    if (!source || (source.kind==='boss' && !source.hp)) continue;
    if (p.kind==='danger' && g.time+1e-6<p.end) continue;
    if ((p.kind==='burn' || p.kind==='heal') && Math.round((g.time-p.start)*20)%20!==0) continue;
    for (const u of actors(g)) {
      if (!u.hp || dist(p,u)>p.r || !clear(g,p,u)) continue;
      if (p.side===u.side) {
        if (p.kind==='heal') heal(g,u,p.power*60,source.id);
        continue;
      }
      if (p.kind==='slow') inflict(u,'slow',.6);
      if (p.kind==='burn') {
        hit(g,source,u,32*p.power*(u.burn?1.35:1));
        inflict(u,'burn',2);
      }
      if (p.kind==='danger') {
        const warden=source.kind==='boss';
        hit(g,source,u,warden ? p.damage : 275*p.power*(u.burn?1.35:1));
        inflict(u,'stun',warden ? .6:1);
      }
    }
  }
  g.zones=g.zones.filter(p=>p.end>g.time+1e-6 && !(p.side===2 && g.vault.defeated));
}
