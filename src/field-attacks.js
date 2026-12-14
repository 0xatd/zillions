// Anticipation comes from the attack clock, flight from the live shot, and
// contact only from the impact event. Cancelling a draw leaves no missile.
import { hew, hone } from './field-highland.js';
import { greatblade, overhead } from './field-oath.js';
import { capstone, loadStone, rockContact } from './field-quarry.js';
import { tankard, tipCup } from './field-brew.js';
import { dove, kindleSun, scatterDown } from './field-choir.js';
import { bite, viperDart, willowSeed } from './field-serpent.js';
import { fireSeed, flashover, kindle } from './field-dawn.js';
import { antlerArrow, antlerDraw, jadeFlecks } from './field-hart.js';
import { moonCut, silverDraw, spinningMoon } from './field-weave.js';
import { brassBolt, cockBow, splitBolt } from './field-compass.js';
import { clawCut, warmClaws } from './field-kiln.js';
import { silkDart, silkDraw, silkImpact, silkWake, unspool } from './field-silk.js';
import { liftMaul, swingMaul } from './field-bell.js';
import { talons, readyQuill } from './field-raven.js';
import { thornDart, blossomImpact } from './field-grove.js';
import { sentinelCut, deflect, drawSteel } from './field-bastion.js';
import { marshalDart, marshalHit } from './field-marshal.js';
import { spindle, breakIce } from './field-frost.js';
import { starDart, starHit } from './field-astrolabe.js';
import { rangerHit } from './field-ranger.js';
import { FIELD_PAINT, fieldShot } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, heading, lift, mix, offset, out, point, shard, streak, variation,
} from './field-strokes.js';

const silver = { shade: 0x6476a5, main: 0xc6d7f7, light: 0xfffcf1 };
const bow = new Set(['sniper', 'tynor', 'alexander']);

export function drawWindup(f, hero, hand, t, rigged = false, offhand = null, blade = null) {
  const paint = FIELD_PAINT[hero.key];
  if (!paint) return;
  const a = hero.facing, q = f.reduced ? .5 : t;
  const alpha = .24 + .76 * t;
  if (hero.key==='axe') return hone(f,hand,a,q,alpha);
  if (hero.key==='sven') return greatblade(f,hero,hand,a,q,alpha);
  if (hero.key==='scott') return loadStone(f,hand,a,q,alpha,hero.spells?.faultT>0);
  if (hero.key==='john') return tipCup(f,hand,a,q,alpha,hero.spells?.brewHits || 0);
  if (hero.key==='aaron') return kindleSun(f,hand,a,q,alpha);
  if (hero.key==='nightshed') return willowSeed(f,hand,a,q,alpha);
  if (hero.key==='lina') return kindle(f,hand,a,q,alpha,hero.spells?.soul || 0);
  if (hero.key==='tynor') return antlerDraw(f,hand,a,q,alpha);
  if (hero.key==='danny') return silverDraw(f,hand,offhand,a,q,alpha,hero.spells?.ambushT>0);
  if (hero.key==='alexander') return cockBow(f,hand,a,q,alpha,hero.spells?.aimT>0);
  if (hero.key==='kesh') return warmClaws(f,hand,a,q,alpha,hero.spells?.heat || 0);
  if (hero.key==='vesper') return silkDraw(f,hand,a,q,alpha);
  if (hero.key==='turtle') return drawSteel(f,hand,q,alpha,blade);
  if (hero.key==='torren') return liftMaul(f,hand,a,q,alpha);
  if (hero.key==='corvin') return readyQuill(f,hand,offhand,a,q,alpha,hero.spells?.quillT>0);
  if (hero.key === 'sniper' && rigged) {
    // The rig already draws the nocked shaft between the hands.
    glint(f,hand,.21+.17*q,paint.light,alpha,.28);
  } else if (bow.has(hero.key)) {
    const arrow = offset(hand, a, .45 - .32 * q);
    const nock = offset(arrow, a, -.65 - q * .48);
    streak(f.ink, nock, arrow, .034, paint.shade, alpha, .05, paint.light);
    shard(f, offset(arrow, a, -.23), arrow, .08, paint, alpha);
    glint(f, arrow, .18 + .16 * q, paint.main, alpha * .83, .1);
  } else if (hero.key==='iska') {
    spindle(f,offset(hand,a,.34),a,q,alpha,.31+.57*q);
  } else {
    const n = 3;
    for (let i = 0; i < n; i++) {
      const theta = i * TAU / n + a + q;
      const root = offset(hand, theta, .58 - .28 * q, 0, .13 * (i - 1));
      shard(f, root, hand, .035 + .035 * q, paint, alpha);
    }
    glint(f, hand, .12 + .25 * q, paint.light, alpha);
  }
  glow(f, hand, .31 + .36 * q, paint.main, .53 * alpha);
}

export function drawRelease(f, key, p, a, t) {
  if (key==='vesper') return unspool(f,p,a,t);
  const paint = FIELD_PAINT[key];
  const size = bow.has(key) ? .36 : .55;
  glow(f,p,size * (1.15+t),paint.main,.64*(1-t));
  glint(f,p,size * (1-t*.4),paint.light,.85*(1-t),a);
  if (f.reduced) return;
  for (const side of [-1, 1]) {
    const q = offset(p, a, t * .51, side * (.28 + .36*t));
    streak(f.ink, q, offset(q,a,-.36,side*.11), .065, paint.accent, .76*(1-t));
  }
}

// Each spark has its own speed, lift, fall and lifetime. Sample by age
// instead of keeping particle velocity in a second, frame-driven clock.
export function splinters(f, p, paint, t, count, radius, height, seed = 0, yaw = 0, spread = TAU) {
  if (f.reduced) return;
  if (f.low) count = Math.ceil(count * .71);
  for (let i = 0; i < count; i++) {
    const v = variation(i + seed), u = t * (1 + .58 * v);
    if (u >= 1) continue;
    const a = yaw + ((i + v * .7) / count - .5) * spread;
    const d = radius * (.46 + .54 * variation(seed + 3*i));
    const rise = height * (.34 + .66 * variation(seed - i));
    const at = q => offset(p,a, d * (.14 + .86 * out(q)), 0, rise * q * (3.6 - q * 4.4));
    const tip = at(u), tail = at(Math.max(-.1, u - .22));
    if (tip.y < 0 || !f.visible(tip.x, tip.z)) continue;
    const size = (.024 + v * .043) * (1 - u * .67);
    streak(f.ink, tip, tail, size, i % 3 ? paint.light : paint.accent, 1-u*u, 0, paint.main, .28);
    if (!f.low && i % 2) glow(f,tip,.18,paint.main,.52*(1-u));
  }
}

function fletched(f, p, a, paint) {
  const nock = offset(p, a, -1.28);
  const tip = offset(p, a, .2);
  streak(f.ink, nock, p, .057, paint.shade, 1, .065, paint.main);
  streak(f.ink, lift(nock,.04), lift(p,.04), .022, paint.main, 1, .026, paint.light);
  for (const i of [-1, 1]) {
    const quill = offset(nock, a, -.16, i * .16);
    const tip = offset(nock, a, .43);
    f.ink.triangle(nock, quill, tip, paint.accent, 1, paint.light);
    streak(f.ink, quill, tip, .025, paint.light, 1);
  }
  shard(f, offset(p,a,-.32), tip, .15, paint, 1, .3);
  glint(f,p,.19,paint.light,.65,.42);
}

export { flame } from './field-dawn.js';

export function wing(f, root, a, side, size, paint, alpha) {
  for (let i = 0; i < 3; ++i) {
    const base = offset(root,a,-size*i*.23);
    const point = offset(base,a,-size*(.39+i*.07),size*side*(.84-.17*i),size*(.41-.063*i));
    shard(f, base, point, size * .125, paint, alpha, .41);
  }
}

export { blossom } from './field-grove.js';

function projectileHead(f, key, p, a, paint, q, focus) {
  if (key==='alexander') return brassBolt(f,p,a,focus);
  if (key==='tynor') return antlerArrow(f,p,a);
  if (key==='sniper') return fletched(f,p,a,paint);
  if (key==='scott') return capstone(f,p,a,q,focus);
  const turn = f.reduced ? 0 : q * TAU;
  if (key === 'lina') {
    fireSeed(f,p,a,q);
  } else if (key === 'danny') {
    spinningMoon(f,p,a,q,focus);
  } else if (key === 'vesper') {
    silkDart(f,p,a,q);
  } else if (key === 'tiger') {
    starDart(f,p,a,q);
  } else if (key === 'nightshed') {
    viperDart(f,p,a,q);
  } else if (key === 'rowan') {
    thornDart(f,p,a,turn);
  } else if (key === 'iska') {
    spindle(f,p,a,q,1);
  } else if (key === 'draco') {
    marshalDart(f,p,a,q);
  } else if (key === 'aaron') {
    dove(f,p,a,q);
  }
}

export function drawProjectile(f, key, from, to, q, hostile, serial, focus = false) {
  const paint = fieldShot(key,hostile);
  const yaw = heading(from,to);
  const arc = paint.arc * (f.reduced ? .33 : 1);
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  const path = t => between(from,to,t,Math.sin(t * Math.PI) * arc);
  const p = path(q);
  if (!f.visible(p.x,p.z)) return;
  // Thin colored keel under the broad fading trail. The tip is never
  // occluded by the wake, even on the final tick of a close-range shot.
  const long = bow.has(key);
  const width = long ? .079 : .14;
  const tail = Math.min(q, (f.reduced ? 1.1 : long ? 2.1 : 2.55) / Math.max(.1,length));
  const n = f.low ? 5 : 9;
  let prev = p;
  if (key==='vesper') silkWake(f,path,q,tail,yaw,paint);
  else for (let i = 1; i <= n; i++) {
    const t = i/n, next = path(q - tail*t);
    if (!f.visible(next.x,next.z)) break;
    const fade = 1 - t, w = width * (1.1 - .73 * t);
    streak(f.ink,prev,next,w,paint.trail,fade+.1,w*.9,paint.trail,fade);
    streak(f.light,prev,next,w*1.9,paint.main,fade*.63,w*1.72,paint.main,fade*.52);
    if (!f.reduced && !long && i%2) {
      const a = yaw + t*5 + serial;
      const v = offset(next,a,.11 + .22 * t,0,.14);
      streak(f.ink,v,offset(v,yaw,-.24),.032,paint.accent,fade);
    }
    prev = next;
  }
  if (hostile) for (const side of [-1,1]) {
    const tip = offset(p,yaw,-.43,0,.11);
    streak(f.ink,tip,offset(tip,yaw,-.45,side*.24),.066,paint.trail,.96);
  }
  const floor = f.floor(p.x,p.z,.15);
  glow(f,floor,long ? .47 : .77,paint.main,.29,true);
  glow(f,p,long ? .42 : .75,paint.main,key==='aaron' || key==='tiger' || key==='rowan' || key==='iska' || key==='vesper' ? .31 : .51);
  projectileHead(f,key,p,yaw,paint,q,focus);
}

function meleeArc(f, cue, t) {
  const { key } = cue;
  if (key==='sven') return overhead(f,cue,t);
  if (key==='john') return tankard(f,cue,t);
  if (key==='kesh') return clawCut(f,cue,t);
  if (key==='torren') return swingMaul(f,cue,t);
  if (key==='corvin') return talons(f,cue,t);
  if (key==='turtle') return sentinelCut(f,cue,t);
  if (key==='axe') return hew(f,cue,t);
}

// A harmless pass keeps the projectile's color but loses the bright
// live wake. There is no flash or contact on the defender. The two
// tapered strokes hold still and fade when motion is reduced.
export function drawMiss(f, { from, p, yaw, side, key, paint }, t) {
  if (!f.visible(from.x,from.z)) return;
  const q = f.reduced ? .56 : t;
  const alpha = 1-t*t;
  const at = u => offset(p,yaw,.42+4.38*u,side*(.81+.67*u),-.67*u);
  const head = at(q), neck = at(q-.084), back = at(q-.32), end = at(q-.55);
  if (!f.visible(head.x,head.z) || !f.visible(back.x,back.z)) return;
  if (f.visible(end.x,end.z)) streak(f.ink,back,end,.063,paint.main,alpha*.72,0,paint.accent,0);
  streak(f.ink,neck,back,.071,paint.main,alpha,.04,paint.light,alpha*.84);
  streak(f.ink,neck,head,.125,paint.main,alpha,0,paint.light);
  streak(f.ink,neck,back,.034,paint.light,alpha);
  if (key==='sniper' || key==='vesper') {
    const root = key==='sniper' ? back : head;
    for (const sign of [-1,1]) {
      const tip = offset(root,yaw,-.39,sign*(key==='sniper' ? .19 : .34));
      if (f.visible(tip.x,tip.z)) streak(f.ink,root,tip,.076,paint.accent,alpha,0,paint.light);
    }
  }
}

export function drawContact(f, cue, t) {
  const { p, key, paint, yaw, melee, strong, serial, blocked } = cue;
  const alpha = 1 - t;
  const size = (strong ? 1.44 : 1) * (melee ? 1.14 : 1);
  const col = blocked ? silver : paint;
  if (melee && cue.from && f.visible(cue.from.x,cue.from.z)) {
    meleeArc(f,cue,t);
  }
  if (cue.evaded) return;
  if (blocked) {
    // A deflection leaves a short silver skid instead of a critical flash.
    streak(f.ink,offset(p,yaw,.1,-.45,.21),offset(p,yaw,.1,.46,.4),.07,silver.main,alpha);
    return;
  }
  if (cue.thorns) deflect(f,cue,t);
  const core = key==='vesper' ? .43 : f.reduced ? .68 : .91;
  glow(f,p,size * (.92 + .42 * t),col.main,alpha*core);
  if (key!=='vesper' || strong)
    glint(f,p,size * (.36 + .37 * alpha),strong ? 0xffbb35 : col.light,alpha,serial * .31);
  if (key!=='turtle' && key!=='vesper') splinters(f,p,col,t,strong ? 15 : 9,size * 1.42,size*.86,serial);
  if (key === 'sniper') rangerHit(f,cue,t,alpha);
  else if (key==='tynor') jadeFlecks(f,p,yaw,f.reduced ? .37 : t,alpha);
  else if (key==='danny') moonCut(f,p,f.reduced ? .48 : t,alpha,cue.empowered==='ambush');
  else if (key === 'alexander') splitBolt(f,cue,t,alpha);
  else if (key === 'vesper') silkImpact(f,p,t,alpha,cue.from && f.visible(cue.from.x,cue.from.z) ? yaw : undefined);
  else if (key === 'tiger') starHit(f,p,t,alpha);
  else if (key === 'iska') breakIce(f,p,t,alpha);
  else if (key === 'draco') marshalHit(f,p,t,alpha);
  else if (key==='aaron') scatterDown(f,p,yaw,f.reduced ? .35 : t,alpha);
  else if (key === 'nightshed') bite(f,p,yaw,f.reduced ? .42 : t,alpha);
  else if (key === 'lina') flashover(f,p,yaw,f.reduced ? .43 : t,alpha);
  else if (key==='scott') rockContact(f,cue,f.reduced ? .71 : out(t),alpha);
  else if (key === 'rowan') {
    blossomImpact(f,p,t,alpha);
  }
}
