import { FIELD_PAINT, carriedField } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, heading, lift, offset, out, shard, streak, sweep, variation,
} from './field-strokes.js';
import { flame, splinters, wing } from './field-attacks.js';
import { moonPulse, moonStitch, silkField, silkImpact, silverThread, spinSilk, trailSilk } from './field-silk.js';
import { calledTo, catchBlow, earthquake, fleece, ironGuard, liftBell, ramCharge, toll } from './field-bell.js';
import { anchorFeather, duskMark, duskStrike, ravenStride, razorHit, razorRing } from './field-raven.js';
import { breakIce, frostField, iceStrike, tipIce, winterTouch } from './field-frost.js';
import { bindRoot, greenPulse, groveStrike, heartwood, raiseBranch, rootGrowth, thornPatch } from './field-grove.js';
import { hawkeye, hawkStrike, rainImpact, thornRain, windPatch, windstep } from './field-ranger.js';
import { armorBadge, ironCircle, ironPulse, lastStand, receiveShield, rush, spines } from './field-bastion.js';
import { astrolabe, starFall, takeBearing } from './field-astrolabe.js';
import { commandSignal, marshalCall, showRelief, vanguard, waystoneCrossing } from './field-marshal.js';
import { heroAbility, abilityRequiredLevel } from './hero-abilities.js';
import { castBarrier } from './field-casting.js';
import { recallBlock } from './wing-recall.js';
import { hiddenByWeave, rivalInView } from './fog-of-war.js';

const healing = { shade:0x114436, main:0x4ce499, light:0xe6ffcc, accent:0x93f589 };
const danger = 0xff6353;
const support = 0x54f3cf;

function cross(f, p, r, alpha) {
  // Face the camera. Paint both arms of the dark silhouette before
  // the light inset, keeping the center open even on a small screen.
  for (let i=0;i<2;i++) {
    const extent = r * (i ? .91 : 1.08);
    const width = r * (i ? .293 : .447);
    const color = i ? healing.light : healing.shade;
    const tip = side => offset(p,0,-side*extent*.78,0,side*extent*.63);
    streak(f.ink,tip(-1),tip(1),width,color,alpha,width);
    streak(f.ink,offset(p,0,0,-extent),offset(p,0,0,extent),width,color,alpha,width);
  }
  glow(f,p,r*2.5,healing.main,alpha*.46);
}

function blessing(f, p, r, t, alpha) {
  const n = f.low ? 5 : 9;
  for (let i = 0; i < n; i++) {
    const a = TAU * (i+.1)/n;
    const base = offset(p,a,r*(.43+variation(i)*.46));
    if (!f.visible(base.x,base.z)) continue;
    const y = f.reduced ? .3 : .19 + 1.22*t;
    const at = f.floor(base.x,base.z,y);
    cross(f,at,.24,alpha);
    if (!f.reduced) streak(f.light,at,lift(at,-.84*t),.08,healing.main,alpha*.7);
  }
}

function lightning(f, a, b, paint, alpha, seed, width) {
  const yaw = heading(a,b);
  let prev = a;
  for (let i = 1; i <= 8; ++i) {
    const v = variation(seed+i);
    const next = offset(between(a,b,i/8),yaw,0,i===8 ? 0 : (v-.5)*.76);
    if (!f.visible(next.x,next.z)) return;
    streak(f.ink,prev,next,width*1.4,paint.main,alpha,width);
    streak(f.light,prev,next,width,paint.light,alpha,.57*width);
    if (v > .58 && !f.low && !f.reduced && i<7) {
      const end = offset(next,yaw,.39,i%2 ? -.61 : .61,-.63);
      streak(f.light,next,end,.06,paint.accent,alpha);
    }
    prev = next;
  }
}

// Crests extend across the simulated collision width. The afterimage
// grows behind the front and never projects beyond its travel distance.
function wave(f, e, ability, key, paint, hostile) {
  const { x,z,radius:r,dx,dz } = e;
  const p = f.floor(x,z,.32), a = Math.atan2(dx,dz);
  const travel = Math.max(.01, ability.range-e.remaining);
  const tail = Math.min(travel, f.reduced ? .85 : 3.5);
  const origin = offset(p,a,-tail);
  const turn = f.time * 8;
  const count = f.low ? 5 : 9;
  glow(f,p,r*1.34,paint.main,.6,true);
  for (const side of [-1,1]) {
    const edge = offset(p,a,0,side * r);
    const rear = offset(edge,a,-tail*.86,side*-.34);
    if (f.visible(rear.x,rear.z)) streak(f.ink,edge,rear,.094,hostile ? danger : support,.93,0,paint.main,.1);
  }
  if (key === 'lina') {
    const ember = lift(p,.24);
    sweep(f,offset(p,a,-1.48),a-1.16,2.32,1.79,.53,paint,.96,.32);
    for (let i = 0; i < count; i++) {
      const v = 2*i/(count-1)-1;
      const base = offset(ember,a,-.72*v*v,r * .93 * v);
      const height = 1.63 - Math.abs(v)*1.13 + Math.sin(turn+i*1.64)*.22;
      const summit = offset(base,a,-tail*(1-.3*Math.abs(v)),v*.24,height);
      flame(f,base,summit,f.low ? .34 : .28,.89,turn+i);
    }
  } else if (key === 'nightshed') {
    for (let i = 0; i < count; i++) {
      const v = i / count;
      const root = offset(p,a,-tail*v,Math.sin(v*TAU+turn)*.36);
      for (const side of [-1,1]) {
        const tip = offset(root,a,.37,side*r*(.69-.21*v), (.83-.47*v)*(1+Math.sin(i))+.25);
        shard(f,root,tip,.19,paint,1-v*v,.23);
      }
    }
  } else if (key === 'tynor') {
    for (const side of [-1,1]) {
      const tail = offset(origin,a,0,.61*r*side);
      const start = offset(p,a,-.45,r*side);
      streak(f.ink,start,tail,.18,paint.main,.79,.036,paint.shade,.17);
      shard(f,start,offset(p,a,.56),.17,paint);
      lightning(f,origin,start,paint,.72,side+4,.05);
    }
    shard(f,origin,offset(p,a,.73,0,.19),.19,paint,1,.77);
  }
}

function arcaneWell(f, p, r, paint, strength, gravity) {
  const twist = f.time * (gravity ? 1.53 : -.91);
  for (let arm = 0; arm < 3; arm++) {
    const start = twist+arm*TAU/3;
    let last = offset(p,start,r*.87);
    for (let k = 1; k <= 10; k++) {
      const t = k/10;
      const next = offset(p,start + t*(gravity?3:-3),r*(.86-.71*t),0,.22*t);
      streak(f.ink,last,next,.17,paint.main,strength*(.18+t*.48),.174,paint.shade);
      streak(f.light,last,next,.049,paint.accent,strength*.58,.05);
      last = next;
    }
  }
  const center = lift(p,.47);
  shard(f,p,lift(p,1.21),.34,paint,strength);
  glow(f,center,.94,paint.main,strength*.46);
}

function ward(f, e, p, paint) {
  const r = e.radius;
  const strength = clamp01(e.t * 2);
  const spin = f.time * .81;
  switch (e.key) {
    case 'compression_well':
      return arcaneWell(f,p,r,paint,strength,e.key==='compression_well');
    case 'caldera':
      for (let i=0;i<7;i++) {
        const q = offset(p,i*2.4,r*(.52+.28*variation(i)));
        flame(f,q,lift(q,.46+.22*Math.sin(spin+i)),.14,strength*.81,spin+i);
      }
      return;
    default:
      if (e.heal) {
        blessing(f,p,r,f.reduced ? .3 : .34 + .16*Math.sin(spin*3),strength*.83);
        for (let i = 0; i < 3; i++) {
          const angle = TAU * i/3 + spin;
          sweep(f,p,angle,1.4,r*.69,.13,paint,.48*strength,.19);
        }
      }
  }
}

function warning(f, e, p, ab, paint, hostile) {
  const t = clamp01(1-e.delay/(ab.delay||e.delay));
  const size = e.radius * (f.reduced ? .66 : .91-.61*out(t));
  const n = e.key === 'light_strike_array' ? 8 : 5;
  for (let i = 0; i < n; i++) {
    const a = i * TAU/n;
    const tip = offset(p,a,size,0,.12);
    const base = offset(p,a,size+.36,0,.33);
    shard(f,base,tip,.086+t*.06,paint,.83);
    if (hostile) streak(f.ink,tip,offset(tip,a,-.29),.106,danger,.96);
  }
  glow(f,p,e.radius*.92,paint.main,.16+.29*t,true);
  glint(f,lift(p,.29),.23+t*.26,paint.light,.77,.22);
}

function tether(f, from, to, paint, hostile, strength) {
  const n = Math.max(4,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)));
  for (let i = 0; i < n; i++) {
    const a = between(from,to,i/n), b = between(from,to,(i+.71)/n);
    if (f.visible(a.x,a.z) && f.visible(b.x,b.z))
      streak(f.ink,a,b,.031,hostile?danger:support,strength*.8,.052,paint.light);
  }
}

function bolt(f, target, e, ab, paint, hostile) {
  if (!f.visible(e.sx,e.sz)) return;
  const from = f.floor(e.sx,e.sz,1.29), to = f.floor(target.x,target.z,1.05);
  const a = heading(from,to);
  const delay = (ab.delay || 0) + (ab.projectileSpeed ? Math.hypot(e.x-e.sx,e.z-e.sz)/ab.projectileSpeed : 0);
  const q = delay ? clamp01(1-e.delay/delay) : 1;
  if (e.channel) {
    tether(f,from,to,paint,hostile,.47+q*.49);
    for (const side of [-1,1]) {
      const base = offset(to,a,0,side*(.72+1.2*(1-q)));
      shard(f,base,offset(base,a,0,-side*.49),.157,paint,.95);
    }
    glint(f,offset(from,a,.87),.31+q*.58,paint.light,.6+q*.4);
  } else if (e.key === 'storm_hammer') {
    const t = clamp01(1-e.delay/Math.max(.07,delay-(ab.delay || 0)));
    const p = between(from,to,t,f.reduced ? .2 : Math.sin(t*Math.PI)*1.64);
    const top = offset(p,a,.24,0,.42);
    streak(f.ink,lift(p,-.42),top,.087,paint.shade,1,.11,paint.main);
    shard(f,offset(top,a,0,-.55),offset(top,a,0,.55),.38,paint);
    glow(f,p,.79,paint.light,.57);
  } else {
    const p = lift(to,.33+.68*(1-q));
    glint(f,p,.46+q*.32,paint.accent,.89,.31);
    for (const side of [-1,1]) {
      shard(f,offset(p,a,0,side*.56,.31),p,.121,paint,.78);
    }
  }
}

function targetSpell(f, game, hero, e, ab, paint, hostile, muzzle) {
  const target = game.units.find(u=>u.id===e.targetId) || game.zombies.find(u=>u.id===e.targetId);
  if (!target || target.dead || hiddenByWeave(game,target) || !f.visible(target.x,target.z)) return;
  if (e.key==='dusk_fall') {
    const foot = f.floor(target.x,target.z,.21+(target.def?.airHeight || 0));
    return duskMark(f,foot,e,ab,hostile);
  }
  if (e.key === 'assassinate') {
    const to = f.floor(target.x,target.z,(target.hero ? 1.31 : .88) + (target.def?.airHeight || 0));
    hawkeye(f,muzzle(hero,e,to),to,clamp01(1-e.delay/ab.delay),hostile);
    return;
  }
  if (e.kind !== 'curse') return bolt(f,target,e,ab,paint,hostile);
  const p = f.floor(target.x,target.z,.57);
  for (let i = 0; i < 3; i++) {
    const a = f.time*1.8 + i*TAU/3;
    sweep(f,p,a,.93,.86,.148,paint,.97,.19,.14);
    shard(f,offset(p,a,.81),offset(p,a,.86,0,.37),.085,paint,.85);
  }
}

export function drawActiveSpells(f, game, viewer, muzzle) {
  for (const hero of game.heroes) {
    const paint = FIELD_PAINT[hero.key];
    if (!paint) continue;
    const hostile = rivalInView(game,hero);
    const spells = hero.spells;
    if (hero.key==='draco') showRelief(f,game,hero,hostile);
    for (const e of spells?.effects || []) {
      const ab = heroAbility(hero.def,e.slot);
      if (!ab) continue;
      if (carriedField(e.key) && (hero.dead || hiddenByWeave(game,hero) || !f.visible(hero.x,hero.z))) continue;
      if (e.key==='bell_quake' || e.key==='iron_fleece') {
        const p = f.floor(hero.x,hero.z);
        if (e.key==='bell_quake') toll(f,p,e,ab,hostile);
        else fleece(f,p,e,ab);
        continue;
      }
      if (e.key==='iron_circle') {
        ironCircle(f,f.floor(hero.x,hero.z),e,hostile);
        continue;
      }
      if (hero.key==='draco') {
        marshalCall(f,game,hero,e,ab,hostile);
        continue;
      }
      if (e.kind === 'bolt' || e.kind === 'cull' || e.kind === 'curse') {
        targetSpell(f,game,hero,e,ab,paint,hostile,muzzle);
        continue;
      }
      if (!f.visible(e.x,e.z)) continue;
      const p = f.floor(e.x,e.z,.19);
      if (hero.key==='vesper') silkField(f,p,e,ab,hostile);
      else if (hero.key==='iska') frostField(f,p,e,ab,hostile);
      else if (hero.key === 'tiger') astrolabe(f,p,e,ab,hostile);
      else if (e.key === 'thorn_seed') thornPatch(f,p,e,ab,e.delay>0 ? muzzle(hero,e,p) : null);
      else if (e.key === 'heartwood') heartwood(f,p,e,ab);
      else if (e.key === 'shrapnel') thornRain(f,e,p,e.delay>0 ? muzzle(hero,e,p) : null,ab,hostile);
      else if (e.key === 'windstep') windPatch(f,p,e,ab);
      else if (e.kind === 'wave') wave(f,e,ab,hero.key,paint,hostile);
      else if (e.kind==='feather') {
        // Opponents see the anchor but never learn whether the route
        // is open, or where its owner is standing beyond the shroud.
        const recall = hero===viewer && !hero.dead ? heroAbility(hero.def,1) : null;
        const ready = recall && hero.level>=abilityRequiredLevel(recall)
          && !castBarrier(hero,1) && !recallBlock(game,hero,recall,e);
        anchorFeather(f,p,e,ab,hostile,recall ? (ready ? 'ready' : 'blocked') : null);
      }
      else if (e.delay>0 && e.radius) warning(f,e,p,ab,paint,hostile);
      else if (e.kind==='zone' || e.kind==='ward' || e.kind==='pulse' || e.kind==='seed') ward(f,e,p,paint);
    }
    if (hero.dead || !f.visible(hero.x,hero.z) || hiddenByWeave(game,hero)) continue;
    if (hero.spellBuffs || viewer?.key==='iska') winterTouch(f,hero,game.heroes,game.time,viewer);
    if (hero.spellBuffs) {
      armorBadge(f,hero,hostile);
      bindRoot(f,hero);
      ironGuard(f,hero);
      trailSilk(f,hero);
      for (const name in hero.spellBuffs) {
        const effect = hero.spellBuffs[name];
        if (!effect.mods.taunt) continue;
        const caller = game.heroes.find(h=>h.id===effect.mods.taunt);
        if (caller && !caller.dead && !hiddenByWeave(game,caller) && f.visible(caller.x,caller.z))
          calledTo(f,hero,caller,effect.t);
      }
    }
    if (hero.key==='turtle' && hero.fortifyT>0) spines(f,hero,hostile);
    else if ((hero.fortifyT>0 && hero.key!=='torren') || spells?.aimT>0 || hero.weaveT>0) {
      const q = f.floor(hero.x,hero.z,.57);
      for (const side of [-1,1]) {
        const a = hero.facing + side*1.2;
        sweep(f,q,a,side*.95,1.13,.14,paint,.75,.08,.21);
      }
    }
    if (hero === viewer && spells?.fractures) {
      for (const [id,until] of Object.entries(spells.fractures)) {
        const unit = game.units.find(u=>u.id===Number(id)) || game.zombies.find(u=>u.id===Number(id));
        if (!unit || unit.dead || until<=game.time || hiddenByWeave(game,unit) || !f.visible(unit.x,unit.z)) continue;
        const p = f.floor(unit.x,unit.z,unit.hero ? 2.54 : 1.58);
        shard(f,lift(p,-.24),lift(p,.36),.19,paint);
        glint(f,p,.32,paint.light,.88);
      }
    }
  }
}

function stoneStrike(f,p,r,paint,t,alpha) {
  const n = f.low ? 6 : 10;
  for (let i = 0; i < n; ++i) {
    const a = (i + variation(i)*.36)*TAU/n;
    const base = offset(p,a,r*(.46+.31*variation(i+4)));
    const root = offset(base,a,-.17);
    if (!f.visible(base.x,base.z)) continue;
    const height = (.62+.64*variation(i+2)) * alpha;
    const tip = offset(base,a,.26,0,height);
    shard(f,lift(base,-.15),tip,.29*alpha,paint,alpha,.35);
    streak(f.ink,root,p,.081,paint.shade,alpha,.043);
    streak(f.light,root,p,.048,paint.accent,alpha);
  }
  splinters(f,p,paint,t,19,r,1.73,6);
}

function strike(f,cue,t,alpha) {
  const { spell,paint,p,from,yaw } = cue;
  const base = lift(p,.19);
  const r = cue.radius || 1.35;
  switch (spell) {
    case 'iron_circle':
      return ironPulse(f,cue,t,alpha);
    case 'light_strike_array':
    case 'kiln_heart':
    case 'caldera': {
      const n = f.low ? 6 : 10;
      for (let i = 0; i < n; i++) {
        const a = TAU*i/n;
        const foot = offset(base,a,r*(.73+.17*t));
        const top = offset(foot,a,.32,0,(.7+variation(i)*1.47)*alpha);
        flame(f,foot,top,.24+.17*alpha,.87*alpha,t*6+i);
      }
      if (spell === 'light_strike_array') {
        const top = lift(base,4.1);
        streak(f.light,base,top,.91,paint.main,alpha,.16,paint.light,0);
        glint(f,lift(base,2.3),1.22,paint.light,alpha,.23);
      }
      break;
    }
    case 'laguna_blade':
    case 'storm_hammer': {
      const bolt = spell === 'laguna_blade' ? paint : FIELD_PAINT.iska;
      lightning(f,base,lift(base,6.1),bolt,alpha,6,.134*alpha);
      if (from && f.visible(from.x,from.z)) lightning(f,from,lift(base,1.22),bolt,alpha,4,.081);
      splinters(f,lift(base,.6),bolt,t,19,r,2.22,4);
      break;
    }
    case 'shrapnel':
      return rainImpact(f,p,r,t,alpha);
    case 'assassinate':
      return hawkStrike(f,cue,t,alpha);
    case 'meridian':
    case 'trueflight': {
      const mark = lift(base,1);
      if (from && f.visible(from.x,from.z)) {
        const n = Math.ceil(Math.hypot(p.x-from.x,p.z-from.z));
        for (let i = 0; i < n; i++) {
          const a = between(from,mark,i/n), b = between(from,mark,(i+1)/n);
          if (!f.visible(a.x,a.z) || !f.visible(b.x,b.z)) continue;
          streak(f.ink,a,b,.072,paint.main,alpha,.072,paint.light);
          streak(f.light,a,b,.053,paint.light,alpha,.053);
          if (i%2 && !f.reduced) {
            for (const side of [-1,1]) {
              const fin = offset(a,yaw,-.36,side*(.16+.42*t));
              streak(f.ink,fin,b,.057,paint.accent,alpha);
            }
          }
        }
      }
      glint(f,mark,1.24*alpha,paint.light,alpha,.23);
      splinters(f,mark,paint,t,14,1.65,1.51,5);
      break;
    }
    case 'culling_blade': {
      const size = 1.33;
      for (const i of [-1,1]) sweep(f,lift(base,.84),yaw+1.3*i,-2.87*i,size,.57,paint,alpha,.23,.66*i);
      splinters(f,base,paint,t,14,size,1.69,3);
      break;
    }
    case 'thorn_seed':
    case 'deep_roots':
    case 'wild_bloom':
      return groveStrike(f,cue,t,alpha);
    case 'whiteout':
    case 'ice_break':
      return iceStrike(f,cue,t,alpha);
    case 'moon_stitch':
      return moonStitch(f,cue,t,alpha);
    case 'phase_brake': {
      const count = f.low ? 7 : 12;
      for (let i = 0; i < count; i++) {
        const a = TAU * i/count;
        const foot = offset(base,a,r * (.53+.26*variation(i)));
        if (!f.visible(foot.x,foot.z)) continue;
        const tip = offset(foot,a,.36,0,alpha*(1.11+variation(i+4)));
        shard(f,foot,tip,.24,paint,alpha,.23);
        glint(f,tip,.27,paint.light,alpha,a);
      }
      break;
    }
    case 'unmake':
    case 'stillpoint':
    case 'dread_well':
      return starFall(f,cue,t,alpha);
    default:
      stoneStrike(f,base,r,paint,t,alpha);
  }
  glow(f,base,r,paint.main,.44*alpha,true);
}

function stride(f,cue,t,alpha) {
  if (cue.spell === 'windstep') return windstep(f,cue,t,alpha);
  if (cue.spell==='horn_rush') return ramCharge(f,cue,t,alpha);
  if (cue.spell === 'bastion') return rush(f,cue,t,alpha);
  const { from,end,paint,key,yaw } = cue;
  const depart = from && f.visible(from.x,from.z);
  const arrive = end && f.visible(end.x,end.z);
  if (depart) splinters(f,from,paint,t,9,1.42,1.11,3);
  if (arrive) {
    glint(f,lift(end,.49),.87,paint.light,alpha,.43);
    splinters(f,lift(end,.17),paint,t,12,1.7,1.37,5);
  }
  if (f.reduced || !depart || !arrive) return;
  const n = 10;
  for (const side of [-1,1]) {
    let last = offset(from,yaw,0,.27*side,.28);
    for (let i = 1; i <= n; i++) {
      const q = i/n;
      const curve = Math.sin(q*Math.PI);
      const height = key === 'scott' ? 1.78 : .4;
      const pos = between(from,end,q,.28+curve*height);
      const next = offset(pos,yaw,0,side*(.26+.28*curve));
      if (f.visible(last.x,last.z) && f.visible(next.x,next.z)) {
        streak(f.ink,last,next,.12,paint.main,alpha*(.41+q*.52),.119,paint.light);
        streak(f.light,last,next,.042,paint.accent,alpha,.041);
        if (i%2===0) shard(f,next,offset(next,yaw,-.47,side*.24,.22),.092,paint,alpha);
      }
      last = next;
    }
  }
}

function spellStart(f,cue,t,alpha) {
  const { p,hand,yaw,spell,paint } = cue;
  const c = lift(p,.31);
  const r = cue.radius || 2.5;
  if (cue.key==='vesper') return spinSilk(f,cue,t,alpha);
  if (cue.key==='torren') return liftBell(f,cue,t,alpha);
  if (cue.key==='corvin') {
    if (spell==='dusk_fall') glint(f,hand,.49,paint.light,alpha,.41);
    return; // feathers and talons follow actual travel and contact
  }
  if (cue.key==='iska') return tipIce(f,cue,t,alpha);
  if (cue.key==='rowan') return raiseBranch(f,cue,t,alpha);
  if (cue.key==='tiger') return takeBearing(f,cue,t,alpha);
  glow(f,hand,.79,paint.main,alpha*.61);
  glint(f,hand,.41+.22*t,paint.light,alpha,.17);
  switch (spell) {
    case 'relay_field':
    case 'relief_column':
      return commandSignal(f,cue,t,alpha);
    case 'shrapnel':
      return; // the live volley has its own timeline
    case 'hammer':
      return stoneStrike(f,c,r,paint,t,alpha);
    case 'cinder_fan': {
      const range = 5.4;
      const arc = 110*Math.PI/180;
      for (let i=0; i<11; i++) {
        const a = yaw+arc*(i/10-.5);
        const foot = offset(c,a,range*(.44+.37*t),0,.33);
        const top = offset(c,a,range*(.22+.23*t),0,.95+.48*variation(i));
        flame(f,foot,top,.23+.21*alpha,alpha,i);
      }
      return;
    }
    case 'counter_helix':
    case 'berserkers_call':
    case 'brew':
    case 'warcry':
      for (let i=0; i<3; i++) {
        const a = i*TAU/3 + yaw + t*1.59;
        sweep(f,c,a,1.88,r*(.62+.36*t),.36,paint,alpha,.26);
      }
      splinters(f,c,paint,t,16,r,1.23,1);
      return;
    case 'fortify':
      return lastStand(f,cue,t,alpha);
    case 'bastion':
    case 'iron_circle':
      return; // protective geometry is drawn on the actual recipients
    case 'gods_strength':
      for (const side of [-1,1]) wing(f,lift(c,.61),yaw,side,1.73,paint,alpha);
      return;
    case 'weave':
      for (const side of [-1,1])
        sweep(f,lift(c,.42),yaw+side*(1.1+t*1.4),side*1.83,1.49-.62*t,.28,paint,alpha,.38,-.28);
      return;
  }
  if (!f.reduced) splinters(f,hand,paint,t,6,.92,.49,3,yaw,1.48);
}

export function drawSpellCue(f,cue,age,heroes) {
  const { p, type, paint, spell } = cue;
  const alpha = 1-age*age;
  const t = f.reduced ? .32 : out(age);
  if (type==='thread') return silverThread(f,cue,t,alpha);
  if (type==='fleececharge') return catchBlow(f,cue,t,alpha);
  if (type==='groundstrike' && cue.key==='torren') return earthquake(f,cue,age);
  if (cue.key==='corvin') {
    if (type==='stride') return ravenStride(f,cue,age,alpha);
    if (type==='spellhit') return razorHit(f,cue,age,alpha);
    if (type==='groundstrike') return razorRing(f,cue,age,alpha);
    if (type==='shot') return duskStrike(f,cue,age,alpha);
  }
  if (type === 'cast') return spellStart(f,cue,t,alpha);
  if (type === 'stride') return stride(f,cue,t,alpha);
  if (type === 'groundstrike' || type === 'shot' || type === 'grenade') return strike(f,cue,t,alpha);
  if (type === 'heal') {
    const mark = offset(p,0,.34,-.86,1.21+.81*t);
    const r = .23+.09*clamp01(cue.amount/24);
    cross(f,mark,r,alpha);
    if (!f.reduced) {
      const foot = lift(mark,-.49*t);
      streak(f.light,mark,foot,.067,healing.main,.7*alpha);
      glint(f,offset(mark,.68,0,-.31,-.29),.136,healing.light,.84*alpha);
    }
    return;
  }
  if (type === 'seedgrowth') return rootGrowth(f,cue,t,alpha);
  if (type === 'shieldproc' && cue.key==='turtle') return receiveShield(f,cue,t,alpha);
  if (type === 'mend') {
    if (spell==='moonwake') return moonPulse(f,cue,t,alpha);
    if (spell === 'heartwood') return greenPulse(f,lift(p,.21),cue.radius,t,alpha,cue.hostile);
    if (spell === 'relay_step') return waystoneCrossing(f,cue,t,alpha);
    blessing(f,p,cue.radius || 3,t,alpha);
    glow(f,lift(p,.23),cue.radius || 3,healing.main,.4*alpha,true);
    return;
  }
  if (type === 'summon') {
    if (spell === 'relief_column') return vanguard(f,cue,t,alpha);
    const start = lift(p,.23);
    for (const side of [-1,1]) wing(f,lift(start,.92),.3,side,1.53,paint,alpha);
    splinters(f,start,paint,t,15,1.93,2.61,4);
    return;
  }
  if (type === 'nightshedEssence') {
    const hero = heroes.find(h=>h.id===cue.id);
    if (!hero || hero.dead || !f.visible(hero.x,hero.z)) return;
    const end = f.floor(hero.x,hero.z,1.31);
    const pos = f.reduced ? end : between(lift(p,.43),end,age*age,.95*Math.sin(age*Math.PI));
    if (!f.visible(pos.x,pos.z)) return;
    glint(f,pos,.26,paint.accent,alpha);
    glow(f,pos,.56,paint.main,alpha*.62);
    return;
  }
  if (type==='spellhit' && cue.key==='vesper') return silkImpact(f,p,age,alpha);
  if (type==='spellhit' && cue.key==='iska') return breakIce(f,p,age,alpha,cue.strong);
  const hit = type === 'spellhit' ? p : lift(p,.82);
  const scale = cue.strong ? 1.6 : 1;
  glint(f,hit,scale*.53,paint.light,alpha,.73);
  glow(f,hit,scale*.68,paint.main,.65*alpha);
  splinters(f,hit,paint,t,7,scale*.97,scale*.89,3);
}
