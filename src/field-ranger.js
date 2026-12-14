// Fen. Two different threats share his green fletching. Thorn Rain
// falls from above. Windstep leaves hooked, grounded vines at departure.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, heading, lift, offset, out, ribbon, shard, streak, variation,
} from './field-strokes.js';

const amber = FIELD_PAINT.sniper;
const leaf = { shade:0x164633, main:0x4ba93b, light:0xe2fb73 };
const lime = { shade:0x4b8131, main:0xb7e54e, light:0xfff9c3 };
const gust = { shade:0x307653, main:0xa6f277, light:0xf0ffda };
const gold = { shade:0xc37014, main:0xffd54a, light:0xfffcce };

function quill(f, tip, tail, a, alpha) {
  const neck = between(tip,tail,.35);
  streak(f.ink,tail,tip,.047,leaf.shade,alpha,.067,amber.main);
  streak(f.ink,tail,tip,.02,amber.light,alpha,.038);
  shard(f,neck,tip,.124,amber,alpha,.31);
  for (const s of [-1,1]) {
    const vane = offset(tail,a,-.06,s*.16,.04);
    const root = between(tip,tail,.64);
    f.ink.triangle(root,tail,vane,leaf.main,alpha,leaf.light);
    streak(f.ink,root,vane,.036,amber.light,alpha);
  }
}

export function looseArrow(f,p,yaw,t) {
  const q = out(t), alpha = (1-t)**2;
  glint(f,p,.36,amber.light,.84*alpha,.46);
  if (f.reduced) return;
  for (const s of [-1,1]) {
    const turn = v=>offset(p,yaw,.16*q-.64*v,s*(.09+.48*q)*Math.sin(2.34*v),s*.18*v);
    ribbon(f,turn,v=>.074*Math.sin(Math.PI*v),s<0 ? lime : leaf,alpha,5);
  }
}

// Keep the shaft tangent to its flight even on a slope. The dark
// underside separates it from the trail when looking along a lane.
export function fieldArrow(f,path,yaw,q,length) {
  const reach=Math.max(.15,length);
  const tail=path(q-Math.min(.83,1.37/reach));
  const tip=path(Math.min(1,q+.17/reach));
  if (!f.visible(tip.x,tip.z) || !f.visible(tail.x,tail.z)) return;
  const shoulder=between(tail,tip,.71);
  streak(f.ink,tail,tip,.079,leaf.shade,1,.086,amber.shade);
  streak(f.ink,lift(tail,.052),lift(tip,.052),.036,amber.light,1,.042,amber.main);
  for (const s of [-1,1]) {
    const vane = offset(tail,yaw,-.14,s*.214,.03);
    const root = between(tail,tip,.34);
    f.ink.triangle(root,tail,vane,leaf.main,1,lime.main);
    streak(f.ink,vane,root,.038,leaf.light,1);
  }
  shard(f,shoulder,tip,.153,amber,1,.28);
  glint(f,tip,.169,amber.light,.68,.42);
}

function risingVolley(f, p, from, radius, t) {
  const a = heading(from,p);
  for (let i = -1; i <= 1; i++) {
    const q = clamp01((t-.07-.058*(i+1))/(.93-.058*(i+1)));
    if (!q) continue;
    const ground = offset(p,a,i ? -.21*radius : .45*radius,i*.58*radius);
    const end = f.floor(ground.x,ground.z,.14);
    const path = k => offset(between(from,end,k),a,0,i*Math.sin(k*Math.PI)*.73,
      4*k*(1-k)*(i ? 3.65 : 4.23));
    const head = path(q);
    if (!f.visible(head.x,head.z)) continue;
    const length = Math.max(.1,Math.hypot(from.x-p.x,from.z-p.z));
    const tail = path(Math.max(0,q - 1.16/Math.hypot(length,12*Math.abs(q*2-1))));
    if (!f.visible(tail.x,tail.z)) continue;
    const alpha = Math.min(1,q*9);
    ribbon(f,u=>path(Math.max(0,q-u*.21)),u=>.086*(1-u),gold,alpha*.74,5);
    quill(f,head,tail,a,alpha);
    glow(f,head,.55,amber.main,alpha*.46);
    glint(f,head,.23,amber.light,alpha);
  }
}

export function thornRain(f, e, p, from, ab, hostile) {
  const radius = e.radius;
  if (e.delay > 0) {
    const t = clamp01(1-e.delay/ab.delay);
    if (from && !f.reduced) risingVolley(f,p,from,radius,t);
    // The bright inward barbs and the edge clock are both readable
    // when the ranger or the airborne volley is outside the viewer's sight.
    for (let i = 0; i < 6; i++) {
      const a = i*TAU/6 + .19;
      const apex = offset(p,a,radius*(f.reduced ? .59 : .81-.38*t),0,.12);
      if (!f.visible(apex.x,apex.z)) continue;
      const base = offset(apex,a,.72,0,.21);
      shard(f,base,apex,.134,amber,.73+t*.27,.55);
      for (const s of [-1,1]) {
        const vane = offset(base,a,.18,s*.19,.1);
        streak(f.ink,vane,between(base,apex,.47),.081,hostile ? 0xff5a54 : leaf.light,.95);
      }
    }
    glow(f,p,radius*.86,amber.main,.15+.17*t,true);
    return;
  }
  const age = ab.duration-e.t;
  const strength = clamp01(e.t*2);
  const count = f.low ? 6 : 9;
  for (let i = 0; i < count; i++) {
    const arrival = age*1.04 + i/count;
    const t = f.reduced ? .72 : arrival%1;
    const seed = i + (f.reduced ? 0 : count*Math.floor(arrival));
    const a = i*2.4 + variation(seed)*.51;
    const at = offset(p,a,radius*(.34+.49*variation(seed+4)));
    if (!f.visible(at.x,at.z)) continue;
    const foot = f.floor(at.x,at.z,.19);
    const h = 4.1*(1-clamp01(t/.52)**2);
    const q = offset(foot,-1.27,.19*h,0,h);
    const tail = offset(q,-1.27,.21,0,1.08);
    const alpha = strength*Math.min(1,8*t,5*(1-t));
    quill(f,q,tail,0,alpha);
    if (h>0) {
      streak(f.light,q,offset(tail,-1.27,.16,0,1),.131,amber.main,.62*alpha);
      glow(f,foot,.51,amber.main,.44*alpha,true);
    } else {
      const burst = f.reduced ? .21 : 1-clamp01((t-.52)*4);
      for (const s of [-1,1])
        shard(f,foot,offset(foot,a,.16,s*.27,.34+.22*burst),.104,leaf,alpha,.29);
      glint(f,lift(foot,.15),.55*burst,amber.light,alpha,.17);
    }
  }
}

export function rainImpact(f, p, r, t, alpha) {
  const n = f.low ? 6 : 10;
  for (let i = 0; i < n; i++) {
    const a = i*TAU/n+.15;
    const g = offset(p,a,r*(.38+variation(i)*.39));
    if (!f.visible(g.x,g.z)) continue;
    const base = f.floor(g.x,g.z,.15);
    const tip = offset(base,a,.11,0,.89+.13*variation(i-2));
    quill(f,base,tip,a,alpha);
    glow(f,base,.72,amber.main,.49*alpha);
    if (!f.reduced) for (const s of [-1,1]) {
      const splinter = offset(base,a,.18+s*.36*t,s*.38*t,.8*t*(1-t)*3);
      shard(f,splinter,offset(splinter,a,.12,s*.09,.19),.071,lime,alpha);
    }
  }
}

export function windPatch(f, p, e, ab) {
  const n = f.low ? 6 : 8;
  const strength = clamp01(e.t*3);
  const growth = f.reduced ? 1 : out(clamp01((ab.duration-e.t)*4.4));
  for (let i = 0; i < n; i++) {
    const a = i*TAU/n + .23;
    const height = (.61+variation(i+4)*.61)*growth;
    const radius = e.radius*(.58+.16*variation(i));
    const foot = offset(p,a,radius);
    if (!f.visible(foot.x,foot.z)) continue;
    const base = f.floor(foot.x,foot.z,.146);
    const path = q => offset(base,a,.48*Math.sin(q*3.9),.46*q,height*q);
    ribbon(f,path,q=>.139*(1-q*q),leaf,strength,7);
    for (const s of [-1,1]) {
      const fork = path(.47+.17*s);
      shard(f,fork,offset(fork,a,-.21,.37*s,.33*growth),.096,lime,strength,.23);
    }
  }
}

export function windstep(f, cue, t, alpha) {
  const { from, end, yaw } = cue;
  const depart = from && f.visible(from.x,from.z);
  const arrive = end && f.visible(end.x,end.z);
  if (arrive) {
    const crest = offset(end,yaw,.41,0,.97);
    glint(f,crest,.68,amber.light,alpha,.33);
    glow(f,crest,.76,lime.main,.56*alpha);
  }
  if (!depart || !arrive || f.reduced) return;
  for (const s of [-1,1]) {
    const path = q => {
      const crest = Math.sin(q*Math.PI);
      return offset(between(from,end,q),yaw,0,s*(.26+.59*crest),
        .29 + (.63+.5*s)*crest + .21*Math.sin(q*TAU));
    };
    ribbon(f,path,q=>.138*Math.sin(q*Math.PI),gust,alpha*.83,12);
    for (let i = 0; i < 5; i++) {
      const k = (i+.54)/5;
      const angle = yaw + s*t*3.17;
      const root = offset(path(k),yaw,.46*t,s*t*(.39+variation(i)),t*.83);
      if (f.visible(root.x,root.z))
        shard(f,root,offset(root,angle,-.42,0,.19),.116,i%2 ? leaf : lime,alpha,.58);
    }
  }
}

function pinion(f, root, yaw, side, spread, alpha) {
  const curve = k => offset(root,yaw,
    spread*(.25*k-.36*Math.sin(Math.PI*k)),
    side*spread*(.09+1.31*k),spread*(.16*Math.sin(Math.PI*k)+.23*k));
  ribbon(f,curve,k=>spread*(.076+.1*Math.sin(Math.PI*k)),gold,alpha,7);
  for (let i = 0; i < 4; i++) {
    const k = i*.17+.34;
    const base = curve(k);
    const tip = offset(base,yaw,-spread*(.19+.86*k*k),side*(.24+.46*k)*spread,-.039*spread);
    if (!f.visible(base.x,base.z) || !f.visible(tip.x,tip.z)) continue;
    shard(f,base,tip,.141*spread,i===3 ? gold : amber,alpha,.28);
  }
}

export function windCrest(f,p,q,alpha) {
  for (const side of [-1,1]) pinion(f,p,0,side,.31+.27*q,alpha);
  shard(f,lift(p,-.51),lift(p,.43),.183,leaf,alpha,.59);
}

// Open golden wings at the drawn bow. On the victim, two barbed marks
// close towards the shoulders. The marks are still visible if the shooter
// has fallen back behind the fog. There is no line to that hidden origin.
export function hawkeye(f, from, target, t, hostile) {
  const alpha = .69 + .31*t;
  const color = hostile ? 0xff4c47 : 0x6ef7ee;
  const q = f.reduced ? .63 : out(t);
  const lock = clamp01((t-.86)/.14);
  const width = 1.77 - .75*q - (f.reduced ? 0 : .18*lock);
  for (const s of [-1,1]) {
    const mark = offset(target,0,0,s*width,.05);
    if (!f.visible(mark.x,mark.z)) continue;
    const back = offset(mark,0,0,.42*s);
    for (const v of [-1,1]) {
      const tip = offset(back,0,.42*v,.08*s,.17*v);
      streak(f.ink,tip,mark,.13,amber.shade,alpha,.16);
      streak(f.ink,tip,mark,.094,color,alpha,.11);
      streak(f.ink,lift(tip,.058),lift(mark,.058),.052,amber.light,alpha,.063);
    }
    if (lock>0) glint(f,mark,.36,amber.light,lock,.34);
    glow(f,mark,.31,t>.5 ? amber.main : color,.56*alpha);
  }
  if (!from || !f.visible(from.x,from.z)) return;
  const yaw = heading(from,target);
  const range = Math.hypot(target.x-from.x,target.z-from.z);
  for (const side of [-1,1]) pinion(f,offset(from,yaw,.12),yaw,side,.42+.61*q,alpha);
  const n = Math.max(3,Math.ceil(range*1.36));
  for (let i = 0; i < n; i++) {
    const begin = between(from,target,i/n);
    const end = between(from,target,(i+.43+.5*t)/n);
    if (!f.visible(begin.x,begin.z) || !f.visible(end.x,end.z)) continue;
    const w = (.027+.034*t)*(f.lineScale || 1);
    streak(f.ink,begin,end,w+.023,amber.shade,alpha*.74,w+.023);
    streak(f.ink,begin,end,w,color,alpha,w,amber.light);
    if (i%3===1 && t>.62 && !f.reduced) {
      const k = (t-.62)/.38;
      const pos = between(begin,end,k);
      glint(f,pos,.21,amber.light,k);
    }
  }
  glow(f,from,.44+.67*q,amber.main,alpha*.67);
  glint(f,from,.27+.53*q,amber.light,alpha,.15);
}

// A shot can fly through a roll or meet a shield. Only a subsequent
// spellhit opens the golden pinions and plays the heavy note.
export function hawkStrike(f, { p, from, yaw, height, evaded }, t, alpha) {
  const contact = lift(p,height ?? 1.27);
  const hit = evaded ? offset(contact,yaw,1.65+4.6*t,0,-.25*t) : contact;
  if (from && f.visible(from.x,from.z)) {
    const trail = alpha**3;
    const steps = Math.max(4,Math.ceil(Math.hypot(hit.x-from.x,hit.z-from.z)));
    for (let i = 0; i < steps; i++) {
      const a = between(from,hit,i/steps), b = between(from,hit,(i+1)/steps);
      if (!f.visible(a.x,a.z) || !f.visible(b.x,b.z)) continue;
      const strength = trail*(.36+.64*i/steps);
      const end = evaded && i+1===steps ? 0 : alpha;
      streak(f.ink,a,b,.117*alpha,amber.main,strength,.117*end);
      streak(f.light,a,b,.065*alpha,amber.light,strength,.065*end);
    }
    if (!f.reduced) for (const s of [-1,1]) {
      const path = q => {
        const flare = Math.sin(q*Math.PI);
        return offset(between(from,hit,q),yaw,0,s*flare*(.29+.37*t),.27*flare);
      };
      ribbon(f,path,q=>.075*Math.sin(q*Math.PI),lime,trail,steps);
    }
    if (evaded && f.visible(hit.x,hit.z)) {
      const tail = offset(hit,yaw,-.87);
      if (f.visible(tail.x,tail.z)) shard(f,tail,hit,.23,gold,trail,.28);
    }
  }
  if (!evaded) glint(f,hit,.28,amber.light,alpha,.31);
}

export function hawkImpact(f,hit,t,alpha) {
  const size = f.reduced ? .96 : .72+.61*t;
  for (const s of [-1,1]) pinion(f,hit,0,s,size,alpha);
  glint(f,hit,.62+.73*alpha,amber.light,alpha,.31);
  glow(f,hit,1.65,amber.main,alpha*.74);
}

export function rangerHit(f, { p, yaw, strong, precision, from }, t, alpha) {
  if (from && f.visible(from.x,from.z)) {
    // The vane compresses on arrival and flexes once on the rebound.
    const shift = f.reduced ? 0 : .086*Math.sin(t*TAU)*alpha;
    const tail = offset(p,yaw,-.98,shift,.12+shift);
    if (f.visible(tail.x,tail.z)) quill(f,p,tail,yaw,alpha);
    if (precision) {
      const q=f.reduced ? .67 : out(t);
      for (const s of [-1,1]) {
        const root = offset(p,yaw,-.32,s*.09,.07);
        const tip = offset(root,yaw,-.44-.51*q,s*(.56+.26*q),.38+s*.29);
        if (!f.visible(tip.x,tip.z)) continue;
        shard(f,root,tip,.159,gold,alpha,.58);
        glint(f,tip,.23,amber.light,alpha,.33);
      }
      return;
    }
  }
  if (!strong) return;
  for (let i = 0; i < 3; i++) {
    const a = .18+i*TAU/3;
    const end = offset(p,a,.65+(f.reduced ? .23 : .55*out(t)),0,.47);
    if (!f.visible(end.x,end.z)) continue;
    shard(f,between(p,end,.34),end,.133,gold,alpha,.61);
    glint(f,end,.25,amber.light,alpha,.09);
  }
}
