// Anticipation comes from the attack clock, flight from the live shot, and
// contact only from the impact event. Cancelling a draw leaves no missile.
import { moonCut, silverDraw, spinningMoon } from './field-weave.js';
import { brassBolt, cockBow, splitBolt } from './field-compass.js';
import { clawCut, warmClaws } from './field-kiln.js';
import { silkDart, silkDraw, silkImpact } from './field-silk.js';
import { liftMaul, swingMaul } from './field-bell.js';
import { talons, readyQuill } from './field-raven.js';
import { thornDart, blossomImpact } from './field-grove.js';
import { sentinelCut, deflect } from './field-bastion.js';
import { marshalDart, marshalHit } from './field-marshal.js';
import { spindle, breakIce } from './field-frost.js';
import { starDart, starHit } from './field-astrolabe.js';
import { rangerHit } from './field-ranger.js';
import { FIELD_PAINT, fieldShot } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, heading, lift, mix, offset, out, point, shard, streak, sweep, variation,
} from './field-strokes.js';

const jade = FIELD_PAINT.tynor;
const ember = FIELD_PAINT.lina;
const garnet = FIELD_PAINT.alexander;
const silver = { shade: 0x6476a5, main: 0xc6d7f7, light: 0xfffcf1 };
const bow = new Set(['sniper', 'tynor', 'alexander']);

export function drawWindup(f, hero, hand, t, rigged = false, offhand = null) {
  const paint = FIELD_PAINT[hero.key];
  if (!paint) return;
  const a = hero.facing, q = f.reduced ? .5 : t;
  const alpha = .24 + .76 * t;
  if (hero.key==='danny') return silverDraw(f,hand,offhand,a,q,alpha,hero.spells?.ambushT>0);
  if (hero.key==='alexander') return cockBow(f,hand,a,q,alpha,hero.spells?.aimT>0);
  if (hero.key==='kesh') return warmClaws(f,hand,a,q,alpha,hero.spells?.heat || 0);
  if (hero.key==='vesper') return silkDraw(f,hand,a,q,alpha);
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
  } else if (hero.def.melee) {
    const heavy = hero.key === 'axe';
    const tip = offset(hand, a, .14, 0, heavy ? .19 : .11);
    streak(f.light, tip, offset(tip,a,-.25,0,.56*q), .067, paint.light, alpha);
    glint(f, tip, (.14 + .19 * q) * (heavy ? 1.35 : 1), paint.accent, alpha, -.55);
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

function fletched(f, key, p, a, paint) {
  const long = key === 'sniper';
  const nock = offset(p, a, long ? -1.28 : -.89);
  const tip = offset(p, a, .2);
  streak(f.ink, nock, p, .057, paint.shade, 1, .065, paint.main);
  streak(f.ink, lift(nock,.04), lift(p,.04), .022, paint.main, 1, .026, paint.light);
  for (const i of [-1, 1]) {
    const quill = offset(nock, a, -.16, i * .16);
    const tip = offset(nock, a, long ? .43 : .31);
    f.ink.triangle(nock, quill, tip, long ? paint.accent : garnet.shade, 1, paint.light);
    streak(f.ink, quill, tip, .025, paint.light, 1);
    if (key === 'tynor') {
      // A fresh tine on either side of the jade point.
      const branch = offset(p,a,-.16,i*.21);
      shard(f, offset(p,a,-.52), branch, .074, jade);
      shard(f, branch, offset(branch,a,.25,i*.053), .053, jade);
    }
  }
  shard(f, offset(p,a,long ? -.32 : -.26), tip, long ? .15 : .18, paint, 1, .3);
  glint(f,p,.19,paint.light,.65,.42);
}

function splinteredStone(f, p, a, paint) {
  const edge = offset(p,a,.37,0,.05);
  shard(f, offset(p,a,-.45), edge, .36, paint, 1, .39);
  for (let i = 0; i < 4; ++i) {
    const q = offset(p, a, -.22 * i, (i % 2 ? .21 : -.27), .09 * Math.cos(i));
    const root = offset(q,a,-.17);
    shard(f,root,offset(q,a,.17),.19/(i+1),paint);
    streak(f.light, lift(q,.12),offset(q,a,.16,0,.21),.041,paint.accent,.96);
  }
}

export function flame(f, foot, top, r, alpha, phase) {
  // The branching tips lean apart and close together as the wave passes.
  const yaw = heading(foot, top);
  for (const i of [-1, 1, 0]) {
    const spread = i * (.66 + .23 * Math.sin(phase + i));
    const start = offset(foot, yaw, 0, r * i * .46);
    const end = offset(between(foot, top, i ? .68 : 1),yaw,0,spread * r * 1.63);
    const core = { shade:ember.main, main:ember.accent, light:ember.light };
    shard(f,start,end,r * (i ? .61 : .9),i ? ember : core,alpha,.23);
  }
  glow(f,between(foot,top,.25),r*2.7,ember.main,.58*alpha);
}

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
  if (bow.has(key)) return fletched(f,key,p,a,paint);
  if (key === 'scott') return splinteredStone(f,p,a,paint);
  const turn = f.reduced ? 0 : q * TAU;
  if (key === 'lina') {
    flame(f,offset(p,a,.22),offset(p,a,-1.23,0,.27),.32,1,turn);
    glint(f,lift(p,.12),.27,ember.light,.83);
  } else if (key === 'danny') {
    spinningMoon(f,p,a,q,focus);
  } else if (key === 'vesper') {
    silkDart(f,p,a,q);
  } else if (key === 'tiger') {
    starDart(f,p,a,q);
  } else if (key === 'nightshed') {
    for (const side of [-1,1]) {
      const jaw = offset(p,a,-.59,side*.26);
      shard(f,jaw,offset(p,a,.29,side*.06),.16,paint);
      shard(f,offset(p,a,-1.12),jaw,.093,paint);
    }
    glint(f,p,.29,paint.light,.87);
  } else if (key === 'rowan') {
    thornDart(f,p,a,turn);
  } else if (key === 'iska') {
    spindle(f,p,a,q,1);
  } else if (key === 'draco') {
    marshalDart(f,p,a,q);
  } else if (key === 'aaron') {
    for (const side of [-1, 1]) wing(f,p,a,side,.56,paint,1);
    glint(f,p,.44,paint.light,1,.1);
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
  for (let i = 1; i <= n; i++) {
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
  glow(f,p,long ? .42 : .75,paint.main,key==='tiger' || key==='rowan' || key==='iska' || key==='vesper' ? .31 : .51);
  projectileHead(f,key,p,yaw,paint,q,focus);
}

function meleeArc(f, cue, t) {
  const { key, from, p, yaw, paint, evaded } = cue;
  if (key==='kesh') return clawCut(f,cue,t);
  if (key==='torren') return swingMaul(f,cue,t);
  if (key==='corvin') return talons(f,cue,t);
  if (key==='turtle') return sentinelCut(f,cue,t);
  const d = Math.max(.95,Math.min(2.4,Math.hypot(p.x - from.x,p.z - from.z)));
  const a = yaw + (f.reduced ? 0 : (out(t) - .5) * .85);
  const alpha = 1-t*t;
  const center = lift(from, .21);
  switch (key) {
    case 'axe':
      sweep(f,center,a-1.54,2.93,d+.3,.59,paint,alpha,.08,-.58);
      sweep(f,center,a-1.22,2.48,d+.52,.16,paint,alpha*.68,.08,-.58);
      break;
    case 'sven':
      sweep(f,center,a-1.66,3.1,d+.29,.47,paint,alpha,.07,.06);
      sweep(f,center,a-1.66,2.62,d+.34,.14,silver,alpha,.07,.06);
      break;
    case 'john':
      sweep(f,center,a-.93,1.91,d+.14,.42,paint,alpha,.28,-.44);
      if (!evaded) splinters(f,p,paint,t,8,1.19,1.2,3,yaw,Math.PI);
      break;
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
  const core = f.reduced ? .68 : .91;
  glow(f,p,size * (.92 + .42 * t),col.main,alpha*core);
  glint(f,p,size * (.36 + .37 * alpha),strong ? 0xffbb35 : col.light,alpha,serial * .31);
  splinters(f,p,col,t,strong ? 15 : 9,size * 1.42,size*.86,serial);
  if (key === 'sniper') rangerHit(f,cue,t,alpha);
  else if (key==='danny') moonCut(f,p,f.reduced ? .48 : t,alpha,cue.empowered==='ambush');
  else if (key === 'alexander') splitBolt(f,cue,t,alpha);
  else if (key === 'vesper') silkImpact(f,p,t,alpha);
  else if (key === 'tiger') starHit(f,p,t,alpha);
  else if (key === 'iska') breakIce(f,p,t,alpha);
  else if (key === 'draco') marshalHit(f,p,t,alpha);
  else if (key === 'lina' && !f.reduced) {
    for (let i = -1; i <= 1; i++) {
      const root = offset(p,yaw,0,i * (.17+.26*out(t)),.3*t);
      flame(f,root,offset(root,yaw,.21,i*.23,.8*alpha),.16*alpha,.91*alpha,t*TAU+i);
    }
  } else if (key === 'scott') {
    for (let i = 0; i < 4; ++i) {
      const root = offset(p,i*1.62,.3+out(t)*.62,0,.23*alpha);
      shard(f,root,offset(root,i*1.62,.34,0,.26),.14*alpha,col,alpha);
    }
  } else if (key === 'rowan') {
    blossomImpact(f,p,t,alpha);
  }
}
