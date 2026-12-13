// Torren. The ridged bronze and enamel of the bell maul repeat along
// his charge, on the four clasps of Iron Fleece and in the final toll.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, groundOffset, heading, lift, offset, out,
  ribbon, shard, streak, variation,
} from './field-strokes.js';

const maul = FIELD_PAINT.torren;
const bronze = { shade:0x682d22, main:0xd78236, light:0xffdb75 };
const cobalt = { shade:0x101d44, main:0x2355b1, light:0x79bcff };
const gold = { shade:0x954111, main:0xffb23e, light:0xfff5b1 };
const signs = [-1,1];

// An open skirt, an enamel band and a clapper swinging under a shared
// pivot. Back and front faces catch the light from different angles.
function chime(f,p,size,swing,alpha) {
  const n = f.crowded ? 6 : f.low ? 9 : 13;
  const sin = Math.sin(swing), cos = Math.cos(swing);
  const at = (x,h,z=0) => {
    const u = (h-1.15)*cos-x*sin;
    // Cant the crown away from the viewer to expose the waist.
    return {x:p.x+size*(x*cos+(h-1.15)*sin),
      y:p.y+size*(1.15+.91*u+.414*z), z:p.z+size*(.91*z-.414*u)};
  };
  const levels = [
    [.64,.15,bronze.shade],[.61,.29,gold.light],[.41,.47,bronze.main],
    [.38,.512,cobalt.main],[.367,.83,cobalt.shade],[.316,1.01,bronze.light],[.126,1.13,gold.light],
  ];
  let last;
  for (let i=0;i<=n;i++) {
    const a = i*TAU/n;
    const x = Math.sin(a), z = Math.cos(a);
    const next = levels.map(([r,h])=>at(x*r,h,z*r));
    if (last) {
      for (let j=0;j<next.length-1;j++) {
        const shade = levels[j][2], light = levels[j+1][2];
        const body = j===3 && i%3===1 ? cobalt.light : shade;
        f.ink.strip(last[j],next[j],last[j+1],next[j+1],body,.91*alpha,light,.79*alpha);
      }
      streak(f.ink,next[1],last[1],.041*size,gold.light,alpha,.041*size);
    }
    last = next;
  }
  const knob = at(-.54*sin,-.04);
  shard(f,at(0,.45),knob,.136*size,bronze,alpha,.78);
  shard(f,at(0,1.04),at(0,1.43),.153*size,gold,alpha,.41);
  glint(f,knob,.212*size,gold.light,alpha,.31);
}

function horns(f,p,yaw,size,alpha) {
  for (const side of signs) {
    const path = q => {
      const turn = -1.86+q*4.51;
      const outer = 1-.51*q;
      return offset(p,yaw,size*(.217+.88*Math.sin(turn)*outer),
        side*size*(.85+.56*Math.cos(turn)*outer),size*(.69-.54*q));
    };
    ribbon(f,path,q=>size*(.246-.224*q),bronze,alpha,f.low ? 9 : 15);
    const n = f.low ? 3 : 6;
    for (let j=0;j<n;j++) {
      const q = .09+.72*j/n;
      const cut = path(q);
      const lip = offset(cut,yaw,(1-q)*.08*size,side*size*.114*(1-q),.16*size*(1-q));
      if (f.visible(cut.x,cut.z)) streak(f.ink,cut,lip,.059*size,gold.light,.84*alpha);
    }
    const tip = path(1);
    if (f.visible(tip.x,tip.z)) glint(f,tip,.263*size,maul.light,alpha,.07);
  }
}

function rubble(f,p,t,alpha,radius,force) {
  if (f.reduced || f.crowded) return;
  const n = f.low ? 7 : 13;
  for (let i=0;i<n;i++) {
    const v = variation(i+83), u = clamp01(t*(1.09+.34*v));
    const y = force*u*(3.7-4.1*u)*(.58+.62*variation(i+4));
    if (y<=0) continue;
    const a = i*2.41;
    const tip = groundOffset(f,p,a,radius*(.29+out(u)*(.41+.33*v)),.097,y+.13);
    if (!f.visible(tip.x,tip.z)) continue;
    const base = offset(tip,a,-.39*force,0,-.42*force*(1-2*u));
    shard(f,base,tip,.143*force*alpha,i%3 ? bronze : cobalt,alpha,.36+.21*v);
    if (!f.low) glint(f,tip,.16*force,maul.light,alpha,.54);
  }
}

// A short brass echo on either side of the clapper follows the draw.
export function liftMaul(f,hand,yaw,q,alpha) {
  for (const side of signs) {
    const rim = offset(hand,yaw,-.23,side*(.59-.21*q),.17*q);
    const lower = offset(rim,yaw,.21,side*.12,-.21);
    streak(f.ink,lower,rim,.068,gold.main,alpha,.029,maul.light);
  }
  glow(f,hand,.51,maul.main,alpha*.61);
  glint(f,hand,.184+.24*q,maul.light,alpha,.51);
}

export function swingMaul(f,cue,age) {
  const { p,from,sword,yaw,evaded } = cue;
  const t = f.reduced ? .37 : out(age);
  const alpha = (1-age*age)*(evaded ? .46 : 1);
  const high = sword || offset(from,yaw,.14,-.61,.79);
  const end = offset(p,yaw,evaded ? -.51 : .19,.18,-.83);
  const middle = offset(p,yaw,.44,-.38,.78);
  const path = q => {
    const u = .64*t+q*(1-.64*t);
    return between(between(high,middle,u),between(middle,end,u),u,.273*Math.sin(u*Math.PI));
  };
  ribbon(f,path,q=>.243*Math.sin(Math.PI*q),bronze,alpha,f.low ? 7 : 12);
  for (const side of signs) {
    const lip = q=>offset(path(q),yaw,0,side*.21);
    ribbon(f,lip,q=>.043*Math.sin(Math.PI*q),gold,alpha,f.low ? 6 : 10);
  }
  if (evaded) return;
  const base = f.floor(end.x,end.z,.22);
  glow(f,base,1.31,maul.main,.62*alpha,true);
  rubble(f,base,t,alpha,1.24,.79);
}

export function ramCharge(f,cue,t,alpha) {
  const {from,end,yaw,hostile} = cue;
  const depart = from && f.visible(from.x,from.z);
  const arrive = end && f.visible(end.x,end.z);
  if (depart) rubble(f,from,t,alpha,1.38,.81);
  if (arrive) {
    const head = offset(end,yaw,.92,.03,.84);
    horns(f,head,yaw,1.17-.19*t,alpha);
    glow(f,head,1.23,maul.main,.69*alpha);
    rubble(f,end,t,alpha,2.15,1.18);
  }
  if (!depart || !arrive) return;
  const distance = Math.hypot(from.x-end.x,from.z-end.z);
  for (const side of signs) {
    const path = q => {
      const d = distance*(.48*t+(1-.48*t)*q);
      const y = .29+.824*q+t*.23;
      return groundOffset(f,from,yaw,d,side*(1.26-.37*q),y);
    };
    ribbon(f,path,q=>.207*Math.sin(Math.PI*q),cobalt,alpha,f.low ? 7 : 10);
    ribbon(f,q=>lift(path(q),.14),q=>.071*Math.sin(Math.PI*q),gold,alpha,f.low ? 7 : 10);
    if (f.reduced) continue;
    for (let d=.12;d<distance;d+=.86) {
      const edge = groundOffset(f,from,yaw,d,side*1.45);
      const back = offset(edge,yaw,-.29,-side*.42);
      const tip = offset(edge,yaw,.33,side*.041,.14+.19*variation(Math.floor(d*10)));
      if (!f.visible(edge.x,edge.z) || !f.visible(tip.x,tip.z)) continue;
      shard(f,back,tip,.131,bronze,alpha,.57);
      streak(f.ink,edge,tip,.057,hostile ? 0xff6353 : maul.accent,alpha);
    }
  }
}


// Each clasp has a raised brow and two flared corners. It is deliberately
// different from the pointed shield carried by Turtle's protected allies.
function clasp(f,p,a,size,alpha,lit=false) {
  const q = (x,z,y) => offset(p,a,z*size,x*size,y*size);
  const jewel = q(0,.14,.08);
  const top = q(0,.01,.71), heel = q(0,.14,-.52);
  for (const s of signs) {
    const ridge = q(.61*s,0,.35), base = q(.49*s,.054,-.31);
    const main = lit ? bronze.main : cobalt.main;
    const lower = lit ? bronze.shade : cobalt.shade;
    const color = lit ? gold.light : cobalt.light;
    f.ink.triangle(top,ridge,jewel,main,alpha,color);
    f.ink.triangle(ridge,base,jewel,lower,alpha,main);
    f.ink.triangle(heel,base,jewel,lower,alpha,main);
    streak(f.ink,ridge,top,.096*size,lower,alpha,.076*size,main);
    streak(f.ink,ridge,top,.044*size,color,alpha,.037*size,gold.light);
    streak(f.ink,base,heel,.069*size,lower,alpha,.056*size,main);
  }
  if (lit) {
    shard(f,lift(jewel,-.259*size),lift(jewel,.37*size),.213*size,gold,alpha,.53);
    glint(f,jewel,size*.283,maul.light,alpha,.27);
  }
}

// The buff carries the original armor value if Sure Foot is upgraded
// during its four seconds. Recover the number hit from that saved value.
function footsteps(hero,armor) {
  const trait = hero.def.trait;
  if (!Array.isArray(trait?.armor)) return 1;
  for (let n=1;n<=trait.capacity;n++) {
    if (trait.armor.some(rank=>Math.abs(n*rank-armor)<1e-5)) return n;
  }
  return 1;
}

export function ironGuard(f,hero) {
  let guard = 0;
  for (const name in hero.spellBuffs) {
    const buff = hero.spellBuffs[name];
    if (buff.kind==='iron_fleece') guard = Math.max(guard,buff.t);
  }
  if (guard>0) for (const s of signs) {
    const p = f.floor(hero.x+s*1.06,hero.z+.31,.64+.043*Math.cos(f.time*3));
    clasp(f,p,s*.54,.66,clamp01(guard*2.42),true);
  }
  if (hero.key!=='torren') return;
  const buff = hero.spellBuffs['sure_foot:'+hero.id];
  if (!buff || buff.t<=0) return;
  const n = footsteps(hero,buff.mods.armor);
  for (let i=0;i<n;i++) {
    const p = groundOffset(f,hero,(i-(n-1)/2)*.43,1.25,0,.28);
    const a = clamp01(buff.t*2.33);
    shard(f,lift(p,-.134),lift(p,.39),.211,cobalt,a,.46);
    streak(f.ink,offset(p,0,.12,-.17),offset(p,0,.12,.17),.061,gold.main,a,.061,gold.light);
  }
}

// Taunted units mark their own side of the pull. If either actor
// disappears the directional cue disappears with it.
export function calledTo(f,target,caster,remaining) {
  const yaw = heading(target,caster);
  const alpha = clamp01(remaining*3.2);
  const amount = f.reduced ? .5 : (remaining*2)%1;
  for (let i=0;i<2;i++) {
    const edge = groundOffset(f,target,yaw,1.13+.29*i+.33*(1-amount),0,.35);
    if (!f.visible(edge.x,edge.z)) continue;
    for (const side of signs) {
      const back = offset(edge,yaw,-.27,side*.27);
      streak(f.ink,back,edge,.093,bronze.shade,alpha,.093,bronze.main);
      streak(f.ink,back,edge,.041,maul.main,alpha,.045,maul.light);
    }
  }
}

// Keep all four clasps just inside the near rim. An enemy standing
// behind Torren must not obscure whether the retaliation is fully charged.
function pocket(f,p,i,r) {
  return groundOffset(f,p,(i-1.5)*.513,r,0,.38);
}

export function fleece(f,p,e,ab) {
  const t = 1-clamp01(e.t/ab.duration);
  const r = e.radius*.81;
  for (let i=0;i<4;i++) {
    const lit = e.counters>i;
    const center = pocket(f,p,i,r);
    if (!f.visible(center.x,center.z)) continue;
    clasp(f,center,.13*(i-1.5),.96,.96,lit);
    if (lit) glow(f,center,.71,gold.main,.31);
    if (i===3) continue;
    const next = pocket(f,p,i+1,r);
    if (!f.visible(next.x,next.z)) continue;
    const a = between(center,next,.345), b = between(center,next,.655);
    streak(f.ink,a,b,.089,cobalt.shade,.84,.089);
    streak(f.ink,a,b,.033,lit ? gold.main : cobalt.light,.91,.033);
    if (!f.reduced && t>.71) {
      const flare = between(a,b,(t-.71)*3.19);
      glint(f,flare,.148,maul.light,.72);
    }
  }
}

export function catchBlow(f,cue,t,alpha) {
  const anchor = pocket(f,cue.p,cue.counters-1,cue.radius*.81);
  if (!f.visible(anchor.x,anchor.z)) return;
  const start = lift(cue.p,1.08);
  const current = f.reduced ? anchor : between(start,anchor,t,.82*Math.sin(t*Math.PI));
  if (!f.visible(current.x,current.z)) return;
  glint(f,current,.66*alpha,maul.light,alpha,.47);
  if (!f.reduced) streak(f.ink,current,between(current,start,.47),.127,maul.light,alpha,0,gold.main);
}

function peal(f,p,radius,phase,alpha,hostile) {
  const n = f.low ? 4 : 6;
  for (let i=0;i<n;i++) {
    const start = (i+.08)*TAU/n;
    const edge = q => {
      const a = start+q*.84*TAU/n;
      const h = .25+Math.sin(Math.PI*q)*.71*(1-phase);
      return groundOffset(f,p,a,radius*(.28+.68*phase),0,h);
    };
    ribbon(f,edge,q=>Math.sin(Math.PI*q)*.131,gold,alpha,f.low ? 5 : 8);
    if (f.crowded) continue;
    const tip = edge(.51);
    if (!f.visible(tip.x,tip.z)) continue;
    const up = lift(tip,.35*(1-phase));
    streak(f.light,tip,up,.086,hostile ? 0xff6a41 : maul.accent,.72*alpha);
  }
}

export function toll(f,p,e,ab,hostile) {
  const t = clamp01(1-e.t/ab.duration);
  const beat = f.reduced ? .42 : (t*3)%1;
  const land = f.reduced ? 0 : clamp01((t-.82)/.18);
  for (const side of signs) {
    const a = side*(f.reduced ? 1.24 : 1.12+.28*t);
    const rise = (f.reduced ? .76 : .91-.16*Math.cos(beat*TAU))*(1-land*land);
    const base = groundOffset(f,p,a,e.radius*.68,0,.26+rise);
    if (!f.visible(base.x,base.z)) continue;
    const swing = side*(f.reduced ? .18 : Math.sin(beat*TAU)*.39);
    chime(f,base,1.06,swing,.96);
    glow(f,base,.91,gold.main,.21);
  }
  peal(f,p,e.radius,beat,.86-.59*beat,hostile);
}

export function liftBell(f,cue,t,alpha) {
  const { spell,hand,p } = cue;
  if (spell==='horn_rush') return;
  if (spell==='iron_fleece') {
    const q = f.reduced ? .78 : t;
    for (let i=0;i<4;i++) {
      const clasp = pocket(f,p,i,cue.radius*.81);
      if (!f.visible(clasp.x,clasp.z)) continue;
      const end = between(hand,clasp,q,.81*Math.sin(q*Math.PI));
      const base = between(hand,end,.43);
      shard(f,base,end,.119,gold,alpha,.62);
      glint(f,end,.28,maul.light,alpha,.21);
    }
  }
  glint(f,hand,.71,maul.light,alpha,.79);
  glow(f,hand,.96,maul.main,.62*alpha);
}

export function earthquake(f,cue,age) {
  const {p,radius:r,spell,counters=0} = cue;
  const alpha = 1-age*age;
  const t = f.reduced ? .61 : out(age);
  if (spell==='bell_quake') {
    // Each cut breaks a strip of ground into a pair of tilted planes.
    const n = f.low ? 7 : 11;
    for (let i=0;i<n;i++) {
      const a = TAU*i/n+.07;
      const size = .36+.34*variation(i+6);
      const base = groundOffset(f,p,a,r*(.18+.43*t),0,.16);
      if (!f.visible(base.x,base.z)) continue;
      const top = offset(base,a,.14,0,size*alpha);
      const rear = offset(base,a,-.87);
      const toe = offset(base,a,.78);
      for (const side of signs) {
        const corner = offset(base,a,-.12,side*size);
        f.ink.triangle(rear,corner,top,cobalt.shade,.83*alpha,bronze.main);
        f.ink.triangle(corner,toe,top,bronze.shade,.86*alpha,bronze.light);
        streak(f.ink,corner,top,.051,gold.main,alpha,.047,maul.light);
      }
      streak(f.light,top,lift(top,.73*alpha),.133,gold.main,.8*alpha);
      const joint = groundOffset(f,p,a,r*(.22+.48*t),size*.77);
      const tip = groundOffset(f,p,a,r*(.29+.65*t),-size*.34);
      if (f.visible(tip.x,tip.z)) {
        streak(f.ink,base,joint,.114,bronze.shade,alpha,.093,bronze.main);
        streak(f.ink,joint,tip,.104,cobalt.shade,alpha,.022,bronze.main);
        streak(f.light,joint,tip,.037,gold.main,alpha);
      }
    }
    peal(f,p,r,t,alpha,cue.hostile);
    rubble(f,p,age,alpha,r,1.34);
  } else {
    // Unspent clasps burst blue. Every hit absorbed turns one gold.
    for (let i=0;i<4;i++) {
      const a = Math.PI*.25+TAU*i/4;
      const lit = i<counters;
      const base = groundOffset(f,p,a,r*(.28+.43*t));
      if (!f.visible(base.x,base.z)) continue;
      const at = lift(base,.26+.44*alpha);
      clasp(f,at,.26*Math.sin(a),lit ? 1.26 : .97,alpha,lit);
      horns(f,at,a,lit ? .94 : .68,alpha);
      if (lit) glow(f,at,1.28,maul.main,.34*alpha);
    }
    rubble(f,p,age,alpha,r,.67+.119*counters);
  }
  glow(f,lift(p,.26),r,gold.main,.31*alpha,true);
}
