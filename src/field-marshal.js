// Draco's standard carries the same sun as his crown. The three calls have
// different silhouettes at lane scale: cloth, descending lances and a gate.
import { FIELD_PAINT } from './field-combat-art.js';
import {
  TAU, between, clamp01, glint, glow, heading, lift, offset, out, point, ribbon, shard, streak,
} from './field-strokes.js';

const draco = FIELD_PAINT.draco;
const gold = { shade:0x773624, main:0xffb142, light:0xfff7c7 };
const sea = { shade:0x123749, main:0x1abeba, light:0xa7fff8 };
const coral = { shade:0x65202b, main:0xc93243, light:0xff8b76 };
const stone = { shade:0x202653, main:0x595199, light:0xbfb6ff };
const ether = { shade:0x493ca1, main:0x9485ff, light:0xe9e7ff };
const tealFold = [sea.shade,0x0f555f,0x14777b,0x148c8f,0x19aea9,sea.main];
const redFold = [coral.shade,0x7f2235,0x95293a,0xaf2b41,0xc53348,0xdd5060];

function sun(f, p, r, alpha) {
  const ray = (a,s) => point(p.x+Math.cos(a)*s*r,p.y+.76*Math.sin(a)*s*r,p.z-.5*Math.sin(a)*s*r);
  for (let i = 0; i < 8; i++) {
    const a = i*TAU/8;
    const left = ray(a-.4,.41), right = ray(a+.4,.41);
    f.ink.triangle(left,right,p,draco.accent,alpha,gold.light);
    f.ink.triangle(left,right,ray(a,i%2 ? .72 : 1),gold.main,alpha,gold.light);
  }
  glint(f,p,r*.64,gold.light,alpha,.21);
}

export function marshalDart(f,p,yaw,q) {
  // A spear of sunlight enclosed in two curled, teal vanes.
  const rear = offset(p,yaw,-1.34);
  shard(f,rear,offset(p,yaw,.37),.14,gold,1,.72);
  for (const side of [-1,1]) {
    const path = t => offset(rear,yaw,1.42*t,side*Math.sin(t*Math.PI)*.393,
      .14*Math.sin((t+(f.reduced ? 0 : q))*TAU)*side);
    ribbon(f,path,t=>.106*(1-t*t),sea,.96,5);
    shard(f,path(.31),offset(rear,yaw,-.04,side*.47,.1),.087,draco);
  }
  glint(f,offset(p,yaw,.16),.263,gold.light,.92);
}

export function marshalHit(f,p,t,alpha) {
  sun(f,p,f.reduced ? .56 : .49+.41*t,alpha);
  if (f.reduced) return;
  for (let i = 0; i < 6; i++) {
    const a = i*TAU/6+.54;
    const root = offset(p,a,.23+out(t)*.67,0,.36*t);
    if (!f.visible(root.x,root.z)) continue;
    shard(f,root,offset(root,a,.46*alpha),.108*alpha,i%2 ? sea : gold,alpha);
  }
}

function cloth(f, top, size, ink, alpha) {
  const corner = (u,v) => {
    const phase = f.time*5.1-u*4.6-v*.62;
    const fold = Math.sin(phase)*u;
    const fork = u>.65 ? (u-.65)*.61*(1-Math.abs(v-.5)*2) : 0;
    return point(top.x-size*(u*1.48-fork),top.y-size*(.25+.83*v+.092*fold+.085*u),
      top.z+size*(.21*fold+.04*v));
  };
  const folds = ink===sea ? tealFold : redFold;
  const shade = u => folds[Math.round(2.5+2.5*Math.cos(f.time*5.1-u*7.3))];
  let a = corner(0,0), b = corner(0,.5), c = corner(0,1);
  let prior = shade(0);
  for (let i = 1; i <= 7; i++) {
    const u = i/7;
    const x = corner(u,0), y = corner(u,.5), z = corner(u,1);
    const next = shade(u);
    f.ink.strip(a,b,x,y,prior,alpha,next);
    f.ink.strip(b,c,y,z,prior,alpha,next);
    prior = next;
    streak(f.ink,a,x,.041*size,gold.light,alpha,.041*size);
    streak(f.ink,c,z,.046*size,gold.main,alpha,.046*size,gold.light);
    if (i===7) {
      streak(f.ink,x,y,.041*size,gold.light,alpha,.041*size);
      streak(f.ink,y,z,.041*size,gold.light,alpha,.041*size);
    }
    a = x; b = y; c = z;
  }
  sun(f,corner(.44,.47),.367*size,alpha);
}

function bannerFoot(f,p,r) {
  const rear = offset(p,-2.22,r*.58);
  const anchor = f.visible(rear.x,rear.z) ? rear : p;
  return f.floor(anchor.x,anchor.z,.17);
}

export function commandSignal(f,cue,t,alpha) {
  const { hand,aim,spell,radius } = cue;
  if (f.reduced || !aim || !f.visible(aim.x,aim.z)) return;
  const banner = spell==='relay_field';
  const target = banner ? lift(bannerFoot(f,aim,radius),1.96) : lift(aim,1.34);
  const yaw = heading(hand,target);
  const bend = q=>offset(between(hand,target,q),yaw,0,.47*Math.sin(q*Math.PI),.76*Math.sin(q*Math.PI));
  const head = bend(t);
  if (!f.visible(head.x,head.z)) return;
  ribbon(f,q=>bend(Math.max(0,t-.56*q)),q=>.111*(1-q),banner ? sea : gold,alpha,7);
  glint(f,head,.31,gold.light,alpha,.16);
  glow(f,head,.45,banner ? sea.light : gold.main,.52*alpha);
}

function warBanner(f,game,hero,e,ab,hostile) {
  const age = ab.duration-e.t;
  const alpha = clamp01(e.t*2.7);
  const rise = f.reduced ? 1 : out(clamp01(.21+age*3.9));
  const clothSize = f.reduced ? 1 : out(clamp01((age-.03)*2.82));
  const r = e.radius, ink = hostile ? coral : sea;
  // Offset to the trailing edge. An ally standing on the field center
  // should still be able to see which standard they are defending.
  const base = bannerFoot(f,e,r);
  const top = lift(base,rise*2.12);
  streak(f.ink,base,top,.095,gold.shade,alpha,.067,gold.main);
  streak(f.ink,base,top,.034,gold.main,alpha,.021,gold.light);
  for (let i = 0; i < 3; i++) {
    const a = i*TAU/3;
    shard(f,offset(base,a,.32),lift(base,.51*rise),.123,ink,alpha);
  }
  if (clothSize>.05) cloth(f,top,clothSize,ink,alpha);
  shard(f,lift(top,-.21),lift(top,.27),.152,gold,alpha);
  glint(f,lift(top,.09),.25,gold.light,alpha);
  glow(f,base,.87,draco.main,.46*alpha,true);
  glow(f,f.floor(e.x,e.z),r,ink.main,.17*alpha,true);
  if (f.reduced) return;
  // Ground motes head towards actual allied occupants. No unobserved
  // troops or enemies on the far side of the shroud can seed a trail.
  let shown = 0;
  for (const u of game.units) {
    if (u.dead || (u.x-e.x)**2+(u.z-e.z)**2 > r*r || !f.visible(u.x,u.z)
      || !game.alliedUnits(hero,u) || (hostile && u.weaveT>0)) continue;
    const t = (age*.93+u.id*.311)%1;
    const tip = f.floor(u.x,u.z,.52);
    const yaw = heading(base,tip);
    const bend = q=>offset(between(base,tip,q),yaw,0,.49*Math.sin(q*Math.PI),.33*Math.sin(q*Math.PI));
    const strength = alpha*Math.sin(t*Math.PI);
    const at = bend(t);
    if (f.visible(at.x,at.z)) {
      ribbon(f,q=>bend(Math.max(0,t-.3*q)),q=>.063*(1-q),sea,strength,4);
      glint(f,at,.23,draco.light,strength,.14);
      glow(f,at,.42,draco.main,.44*strength);
    }
    if (++shown >= 5) break;
  }
}

// The preparatory glyphs reserve as many places as the current cast has
// scouts. Arrival effects use the actual spawn positions after safe-tile
// checks. Only the temporary scouts retain the little gold tabard.
function ranks(f,p,count,t,hostile) {
  for (let i = 0; i < count; i++) {
    const a = TAU*i/count;
    const x = p.x+1.1*Math.cos(a), z = p.z+1.1*Math.sin(a);
    if (!f.visible(x,z)) continue;
    const foot = f.floor(x,z,.15);
    for (const sign of [-1,1]) {
      const left = offset(foot,Math.PI/2,.51);
      const right = offset(foot,Math.PI/2,-.51);
      const peak = offset(foot,0,sign*.56);
      streak(f.ink,peak,left,.09,hostile ? coral.light : sea.light,.9,.029);
      streak(f.ink,peak,right,.09,hostile ? coral.light : sea.light,.9,.029);
    }
    const transit = f.reduced ? .87 : out(t);
    const tip = lift(foot,.23+2.53*(1-transit));
    const tail = lift(tip,.76);
    shard(f,tail,tip,.19,gold,.91,.3);
    if (!f.reduced) streak(f.light,tail,lift(tail,.96),.11,gold.main,.78);
    glow(f,foot,.59,gold.main,.12+.33*t,true);
  }
}

export function vanguard(f,cue,t,alpha) {
  const ink = cue.hostile ? coral : sea;
  for (const foot of cue.positions || []) {
    if (!f.visible(foot.x,foot.z)) continue;
    const p = lift(foot,.17);
    glow(f,p,.87,ink.main,.63*alpha,true);
    for (const s of [-1,1]) {
      const foot = offset(p,0,0,s*(.32+.41*t));
      const top = offset(foot,0,0,s*.08,2.36-.51*t);
      streak(f.ink,foot,top,.068,ink.main,.83*alpha,.031,ink.light);
      streak(f.light,foot,top,.19,ink.main,.49*alpha,.15,gold.light,.16*alpha);
      shard(f,lift(foot,.63),offset(foot,0,0,s*.23,1.09),.108,gold,alpha);
    }
    const star = lift(p,1.76+.31*t);
    sun(f,star,.33,alpha);
    glow(f,star,.53,gold.main,.51*alpha);
  }
}

export function reliefScout(unit,owner) {
  return unit.temp && !unit.dead && unit.ownerHeroId===owner
    && typeof unit.squadId==='string' && unit.squadId.startsWith('relay:');
}

export function showRelief(f,game,hero,hostile) {
  for (const unit of game.units) {
    if (!reliefScout(unit,hero.id) || !f.visible(unit.x,unit.z)) continue;
    const p = f.floor(unit.x,unit.z,.74);
    const fade = clamp01((unit.expireT ?? 2)/2);
    const finial = offset(p,0,0,-.42,.43);
    shard(f,lift(finial,-.59*fade),finial,.111,hostile ? coral : sea,.86,.7);
    streak(f.ink,lift(finial,-.24),finial,.05,gold.main,.89,.043,gold.light);
    glint(f,finial,.107,gold.light,.78);
  }
}

function waystone(f,p,progress,arrival,hostile,alpha,opening) {
  if (!f.visible(p.x,p.z)) return;
  const base = f.floor(p.x,p.z,.16);
  const ink = hostile ? coral : ether;
  const t = f.reduced ? .86 : progress;
  const rise = opening ? .21+.79*out(t) : 1;
  const spread = opening ? .89+.16*rise : arrival ? 1.05+t*.49 : 1.05*(1-t);
  // Keep the paired stones readable from the fixed camera. The gold
  // cap and engraved front sit proud of a darker, receding stone face.
  for (const s of [-1,1]) {
    const foot = offset(base,0,0,s*spread);
    const lean = spread*(arrival ? .12 : .29);
    const tip = offset(foot,0,0,-s*lean,2.12*rise);
    const crown = offset(tip,0,0,.39*s,.32*rise);
    const baseEdge = offset(foot,0,0,.39*s);
    const inset = offset(foot,0,-.26,s*.11);
    const back = offset(crown,0,-.21,-.11*s);
    f.ink.strip(foot,inset,tip,back,stone.main,alpha,stone.light);
    f.ink.strip(foot,baseEdge,tip,crown,stone.shade,.94*alpha,stone.main);
    f.ink.triangle(tip,crown,back,ink.light,alpha,stone.light);
    const steps = offset(foot,0,.06,-s*.08);
    shard(f,steps,offset(steps,0,0,s*.54,.06),.106,gold,alpha,.36);
    for (const h of [.14,.21,.81]) {
      const edge = between(foot,tip,h);
      streak(f.ink,edge,between(baseEdge,crown,h),.044,gold.main,alpha,.032,gold.light);
    }
    streak(f.ink,baseEdge,crown,.06,gold.main,alpha,.027,gold.light);
    streak(f.ink,foot,tip,.069,ink.light,alpha,.053);
    const keystone = offset(between(foot,crown,.7),0,.06,-s*.07);
    shard(f,lift(keystone,-.31*rise),lift(keystone,.37*rise),.151,ink,alpha);
    shard(f,tip,lift(crown,.11),.13,gold,alpha);
    const reach = Math.max(0,spread-lean-.083);
    const arch = q => offset(tip,0,0,s*(.02-reach*q),(.43*Math.sin(q*1.63)+.11)*rise);
    ribbon(f,arch,q=>.089*(1-q*q),gold,alpha,6);
    const crest = arch(.86);
    glint(f,crest,.23,gold.light,.71*alpha);
    glint(f,keystone,.22,ink.light,alpha,.4);
    if (!opening) {
      const edge = offset(tip,0,0,.08*s,.57);
      streak(f.light,foot,edge,.19,ink.main,.69*alpha,.12,ink.light,0);
    }
  }
  const footLeft = offset(base,0,-.11,-spread), footRight = offset(base,0,-.11,spread);
  const apex = lift(base,2.39*rise);
  f.light.triangle(footLeft,footRight,apex,ink.main,alpha*.22,ink.light,.013);
  glow(f,base,1.61,ink.main,alpha*(.26+.36*t),true);
  if (f.reduced) return;
  for (let i = 0; i < 5; i++) {
    const a = i*TAU/5;
    const q = (t+i*.4)%1;
    const root = offset(base,a,.66,0,(arrival ? 1-q : q)*rise*1.72);
    shard(f,root,lift(root,.27),.087,i%2 ? gold : ink,alpha*Math.sin(q*Math.PI));
  }
}

export function waystoneCrossing(f,cue,t,alpha) {
  waystone(f,cue.p,t,cue.arrival,cue.hostile,alpha,false);
  const center = lift(cue.p,.53+1.11*(cue.arrival ? 1-t : t));
  sun(f,center,.51*alpha,alpha);
  glow(f,center,.91,ether.main,.61*alpha);
}

export function marshalCall(f,game,hero,e,ab,hostile) {
  if (e.kind==='redeploy') {
    const t = clamp01(1-e.delay/ab.delay);
    waystone(f,hero,t,false,hostile,.73+t*.26,true);
    waystone(f,e,t,true,hostile,.72+t*.28,true);
    return;
  }
  if (!f.visible(e.x,e.z)) return;
  if (e.kind==='ward') warBanner(f,game,hero,e,ab,hostile);
  if (e.kind==='reinforce') ranks(f,e,e.count,clamp01(1-e.delay/ab.delay),hostile);
}
