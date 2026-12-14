import { bloodCast, bloodOath, challenge, finalToll, finalWarning, reversal, victory } from './field-highland.js';
import { FIELD_PAINT, carriedField, guardAim } from './field-combat-art.js';
import {
  TAU, clamp01, glint, glow, lift, offset, out, shard, streak,
} from './field-strokes.js';
import {
  broadSweep, catchStandard, hammerTravel, raiseStandard, standFast, thunderclap, thunderImpact, thunderMark,
} from './field-oath.js';
import { crumble, earthfall, shock, shockWarning, stonebound } from './field-quarry.js';
import { barrelDistance, barrelRoll, brewPatch, lastDrop, unstopper } from './field-brew.js';
import { benediction, openWard, raiseSun, sanctuary, spiritGate } from './field-choir.js';
import { bloomBurst, serpentField, takeEssence, venomMark, willowCast } from './field-serpent.js';
import { dawnStrike, flashover, gatherStorm, sparkCast, sunSeal, takeEmber, wildfire } from './field-dawn.js';
import { splinters } from './field-attacks.js';
import { fracture, hartField, hartStrike, looseTines, splitGem } from './field-hart.js';
import { boundBriar, flyingBriar, nightthorn, partVeil, splitSnare, theWeave, weaveCut } from './field-weave.js';
import { burstCompass, compassAim, compassStrike, glassSight, openSight, vault } from './field-compass.js';
import { breatheFire, caldera, catchHeat, kilnHeart, scorch, vent } from './field-kiln.js';
import { moonPulse, moonStitch, silkField, silkImpact, silverThread, spinSilk, trailSilk, weaveCrest } from './field-silk.js';
import { calledTo, catchBlow, earthquake, fleece, ironGuard, liftBell, ramCharge, toll } from './field-bell.js';
import { anchorFeather, duskMark, duskStrike, ravenStride, razorHit, razorRing } from './field-raven.js';
import { breakIce, frostField, iceStrike, tipIce, winterTouch } from './field-frost.js';
import { bindRoot, greenPulse, groveStrike, heartwood, raiseBranch, rootGrowth, thornPatch } from './field-grove.js';
import { hawkeye, hawkStrike, hawkImpact, rainImpact, thornRain, windCrest, windPatch, windstep } from './field-ranger.js';
import { armorBadge, ironCircle, ironPulse, lastStand, passGuard, receiveShield, rush, shieldCrest, spines } from './field-bastion.js';
import { astrolabe, starFall, takeBearing } from './field-astrolabe.js';
import { commandSignal, marshalCall, showRelief, vanguard, waystoneCrossing } from './field-marshal.js';
import { heroAbility, abilityRequiredLevel } from './hero-abilities.js';
import { castBarrier } from './field-casting.js';
import { recallBlock } from './wing-recall.js';
import { hiddenByWeave, rivalInView } from './fog-of-war.js';

const healing = { shade:0x114436, main:0x4ce499, light:0xe6ffcc, accent:0x93f589 };
const danger = 0xff6353;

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

function warning(f, e, p, ab, paint, hostile) {
  const t = clamp01(1-e.delay/(ab.delay||e.delay));
  const size = e.radius * (f.reduced ? .66 : .91-.61*out(t));
  const n = 5;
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

function targetSpell(f, game, hero, e, ab, hostile, muzzle) {
  const target = game.units.find(u=>u.id===e.targetId) || game.zombies.find(u=>u.id===e.targetId);
  if (!target || target.dead || hiddenByWeave(game,target) || !f.visible(target.x,target.z)) return;
  if (e.key==='storm_hammer') {
    const travel=hammerTravel(e,ab);
    if (e.delay>travel+1e-6 || travel<=0) return;
    const h=(target.hero ? 1.26 : guardAim(target)?.height ?? .91)+(target.def?.airHeight || 0);
    const to=f.floor(target.x,target.z,h);
    const start=muzzle(hero,e,to,travel-e.delay);
    return thunderclap(f,start,to,clamp01(1-e.delay/travel),hostile);
  }
  if (e.key==='laguna_blade') {
    const y=(target.hero ? 1.22 : guardAim(target)?.height ?? .88)+(target.def?.airHeight || 0);
    return gatherStorm(f,f.floor(target.x,target.z,y),e,ab,hostile);
  }
  if (e.key==='nightthorn') return nightthorn(f,target,e);
  if (e.key==='briar_snare') {
    const to=f.floor(target.x,target.z,(target.hero ? 1.11 : guardAim(target)?.height ?? .76)+(target.def?.airHeight || 0));
    return flyingBriar(f,muzzle(hero,e,to),to,e,ab);
  }
  if (e.key==='dusk_fall') {
    const foot = f.floor(target.x,target.z,.21+(target.def?.airHeight || 0));
    return duskMark(f,foot,e,ab,hostile);
  }
  if (e.key==='assassinate' || e.key==='meridian' || e.key==='trueflight') {
    const to = f.floor(target.x,target.z,(target.hero ? 1.31 : guardAim(target)?.height ?? .88) + (target.def?.airHeight || 0));
    const start = muzzle(hero,e,to);
    if (e.key==='assassinate') hawkeye(f,start,to,clamp01(1-e.delay/ab.delay),hostile);
    else compassAim(f,start,to,e,ab,hostile);
    return;
  }
  const p=f.floor(target.x,target.z,.14+(target.def?.airHeight || 0));
  if (e.key==='battle_hunger') bloodOath(f,p,e,ab);
  if (e.key==='culling_blade') finalWarning(f,p,e,ab);
}

export function drawActiveSpells(f, game, viewer, muzzle) {
  for (const brew of game.brews || []) {
    if (f.visible(brew.x,brew.z)) brewPatch(f,f.floor(brew.x,brew.z),brew);
  }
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
      if (e.key==='caldera') {
        caldera(f,f.floor(hero.x,hero.z),e,spells.heat || 0);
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
      if (e.kind === 'bolt' || e.kind === 'cull' || e.kind === 'curse' || e.kind==='snare') {
        targetSpell(f,game,hero,e,ab,hostile,muzzle);
        continue;
      }
      if (!f.visible(e.x,e.z)) continue;
      const p = f.floor(e.x,e.z,.19);
      if (e.key==='dragon_slave') wildfire(f,p,e,ab,hostile,ab.range-e.remaining<5 ? muzzle(hero,e,p) : null);
      else if (e.key==='aftershock') shockWarning(f,p,e,ab,hostile);
      else if (e.key==='still_ward') sanctuary(f,p,e,ab,hostile);
      else if (e.key==='light_strike_array') sunSeal(f,p,e,ab);
      else if (hero.key==='nightshed' && (e.kind==='tide' || e.key==='faultline' || e.key==='soulbloom')) {
        const start = e.key==='faultline' && ab.range-e.remaining<7.3 ? muzzle(hero,e,p) : null;
        serpentField(f,p,e,ab,hostile,start);
      }
      else if (hero.key==='tynor') {
        const start = e.key==='faultline' && ab.range-e.remaining<8 ? muzzle(hero,e,p) : null;
        hartField(f,p,e,ab,hostile,start);
      }
      else if (hero.key==='vesper') {
        const hand=e.key==='silk_stream' && e.sx!=null && ab.range-e.remaining<7 ? muzzle(hero,e,p) : null;
        silkField(f,p,e,ab,hostile,hand);
      }
      else if (hero.key==='iska') frostField(f,p,e,ab,hostile);
      else if (hero.key === 'tiger') {
        const start=e.key==='rift_lance' && ab.range-e.remaining<6.3 && e.sx!=null ? muzzle(hero,e,p) : null;
        astrolabe(f,p,e,ab,hostile,start);
      }
      else if (e.key === 'thorn_seed') thornPatch(f,p,e,ab,e.delay>0 ? muzzle(hero,e,p) : null);
      else if (e.key === 'heartwood') heartwood(f,p,e,ab);
      else if (e.key === 'shrapnel') thornRain(f,e,p,e.delay>0 ? muzzle(hero,e,p) : null,ab,hostile);
      else if (e.key === 'windstep') windPatch(f,p,e,ab);
      else if (e.key==='barrel_roll') {
        const near=barrelDistance(e)<1.83;
        barrelRoll(f,p,e,hostile,near ? muzzle(hero,e,p) : null);
      }
      else if (e.key==='hearthmist') brewPatch(f,p,e,true);
      else if (e.kind==='feather') {
        // Opponents see the anchor but never learn whether the route
        // is open, or where its owner is standing beyond the shroud.
        const recall = hero===viewer && !hero.dead ? heroAbility(hero.def,1) : null;
        const ready = recall && hero.level>=abilityRequiredLevel(recall)
          && !castBarrier(hero,1,0,game) && !recallBlock(game,hero,recall,e);
        anchorFeather(f,p,e,ab,hostile,recall ? (ready ? 'ready' : 'blocked') : null);
      }
      else if (e.delay>0 && e.radius) warning(f,e,p,ab,paint,hostile);
    }
    if (hero.dead || !f.visible(hero.x,hero.z) || hiddenByWeave(game,hero)) continue;
    if (hero.spellBuffs || viewer?.key==='iska') winterTouch(f,hero,game.heroes,game.time,viewer);
    if (hero.spellBuffs) {
      armorBadge(f,hero,hostile);
      if (!boundBriar(f,hero,game.heroes)) bindRoot(f,hero);
      ironGuard(f,hero);
      trailSilk(f,hero);
      let rally=0;
      for (const name in hero.spellBuffs) {
        const effect = hero.spellBuffs[name];
        if (effect.kind==='warcry') rally=Math.max(rally,effect.t);
        if (!effect.mods.taunt) continue;
        const caller = game.heroes.find(h=>h.id===effect.mods.taunt);
        if (caller && !caller.dead && !hiddenByWeave(game,caller) && f.visible(caller.x,caller.z))
          calledTo(f,hero,caller,effect.t);
      }
      if (rally>0) standFast(f,hero,rally);
    }
    if (hero.key==='danny' && hero.weaveT>0) theWeave(f,hero);
    else if (hero.key==='alexander' && spells?.aimT>0) glassSight(f,hero,hostile);
    else if (hero.key==='turtle' && hero.fortifyT>0) spines(f,hero,hostile);
    else if (hero.key==='axe' && hero.fortifyT>0) challenge(f,hero);
    if (hero === viewer && spells?.fractures) {
      for (const [id,until] of Object.entries(spells.fractures)) {
        const unit = game.units.find(u=>u.id===Number(id)) || game.zombies.find(u=>u.id===Number(id));
        if (!unit || unit.dead || until<=game.time || hiddenByWeave(game,unit) || !f.visible(unit.x,unit.z)) continue;
        // Captains have health banners with their own mark text.
        if (unit.hero) continue;
        const height = (guardAim(unit)?.mark ?? 1.82)+(unit.def?.airHeight || 0);
        const p = f.floor(unit.x,unit.z,height);
        const size = Math.sqrt(f.lineScale || 1);
        if (hero.key==='tynor') {
          splitGem(f,p,size);
          continue;
        }
        shard(f,lift(p,-.31*size),lift(p,.38*size),.23*size,paint);
        glint(f,p,.33*size,paint.light,.88);
      }
    }
  }
}

function strike(f,cue,t,alpha) {
  const { spell,p } = cue;
  const r = cue.radius || 1.35;
  switch (spell) {
    case 'stonebound':
    case 'aftershock':
      return shock(f,cue,t,alpha);
    case 'iron_circle':
      return ironPulse(f,cue,t,alpha);
    case 'briar_snare':
      return splitSnare(f,cue,t,alpha);
    case 'kiln_heart':
      return kilnHeart(f,cue,t,alpha);
    case 'hearthmist':
      return lastDrop(f,cue,t,alpha);
    case 'still_ward':
      return openWard(f,cue,t,alpha);
    case 'soulbloom':
      return bloomBurst(f,cue,t,alpha);
    case 'light_strike_array':
    case 'laguna_blade':
      return dawnStrike(f,cue,t,alpha);
    case 'storm_hammer':
      return thunderImpact(f,cue,t,alpha);
    case 'great_cleave':
      return broadSweep(f,cue,t,alpha);
    case 'shrapnel':
      return rainImpact(f,p,r,t,alpha);
    case 'assassinate':
      return hawkStrike(f,cue,t,alpha);
    case 'meridian':
    case 'trueflight':
      return compassStrike(f,cue,t,alpha);
    case 'grenade':
      return burstCompass(f,cue,t,alpha);
    case 'culling_blade':
      return finalToll(f,cue,t,alpha);
    case 'thorn_seed':
    case 'deep_roots':
    case 'wild_bloom':
      return groveStrike(f,cue,t,alpha);
    case 'whiteout':
    case 'ice_break':
      return iceStrike(f,cue,t,alpha);
    case 'moon_stitch':
      return moonStitch(f,cue,t,alpha);
    case 'phase_brake':
    case 'compression_well':
      return hartStrike(f,cue,t,alpha);
    case 'unmake':
    case 'stillpoint':
    case 'dread_well':
      return starFall(f,cue,t,alpha);
  }
}

function stride(f,cue,t,alpha) {
  if (cue.spell==='grenade') return vault(f,cue,t,alpha);
  if (cue.spell === 'windstep') return windstep(f,cue,t,alpha);
  if (cue.spell==='horn_rush') return ramCharge(f,cue,t,alpha);
  if (cue.spell === 'bastion') return rush(f,cue,t,alpha);
  if (cue.spell==='stonebound') return stonebound(f,cue,t,alpha);
}

function spellStart(f,cue,t,alpha) {
  const { hand,yaw,spell,paint } = cue;
  if (cue.key==='axe') return bloodCast(f,cue,t,alpha);
  if (cue.key==='sven') return raiseStandard(f,cue,t,alpha);
  if (cue.key==='scott') return earthfall(f,cue,t,alpha);
  if (cue.key==='john') return unstopper(f,cue,t,alpha);
  if (cue.key==='aaron') return raiseSun(f,cue,t,alpha);
  if (cue.key==='nightshed') return willowCast(f,cue,t,alpha);
  if (cue.key==='lina') return sparkCast(f,cue,t,alpha);
  if (cue.key==='tynor') return looseTines(f,cue,t,alpha);
  if (cue.key==='danny') return partVeil(f,cue,t,alpha);
  if (cue.key==='alexander') return openSight(f,cue,t,alpha);
  if (cue.key==='kesh') return breatheFire(f,cue,t,alpha);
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
    case 'fortify':
      return lastStand(f,cue,t,alpha);
    case 'bastion':
    case 'iron_circle':
      return; // protective geometry is drawn on the actual recipients
  }
  if (!f.reduced) splinters(f,hand,paint,t,6,.92,.49,3,yaw,1.48);
}

export const fieldMastery = {
  assassinate: {key:'sniper', draw:windCrest},
  iron_circle: {key:'turtle', draw:shieldCrest},
  silk_stream: {key:'vesper', draw:weaveCrest},
};

export function drawSpellCue(f,cue,age) {
  const { p, type, paint, spell } = cue;
  const alpha = 1-age*age;
  const t = f.reduced ? .32 : out(age);
  if (type==='mastery') {
    // The same shoulder, size and cadence across all three kits. Leave
    // the field, head and nameplate clear even as the captain moves.
    const q = f.reduced ? .94 : out(clamp01(age*2.2));
    const crest = offset(p,0,.71,-1.43,1.74+.48*q);
    if (!f.visible(crest.x,crest.z)) return;
    fieldMastery[spell].draw(f,crest,q,alpha,cue.gained);
    glow(f,crest,.72,paint.main,.24*alpha);
    glint(f,crest,.36-.21*q,0xffe6a9,.86*alpha,.11);
    return;
  }
  if (type==='fracturemark' || type==='fractureburst') {
    if (cue.key==='nightshed') return venomMark(f,cue,t,alpha);
    if (cue.key==='tynor') return fracture(f,cue,t,alpha);
  }
  if (type==='groundstrike' && spell==='counter_helix') return reversal(f,cue,age);
  if (type==='spellhit' && spell==='culling_blade' && cue.refreshed) return victory(f,cue,t,alpha);
  if (type==='soul') return takeEmber(f,cue,t,alpha);
  if (type==='spellhit' && cue.key==='lina') {
    if (spell==='dragon_slave') flashover(f,p,0,t,alpha);
    glint(f,p,.59,paint.light,alpha,.26);
    return;
  }
  if (type==='weavehit') return weaveCut(f,p,t,alpha);
  if (type==='heat') return catchHeat(f,cue,t,alpha);
  if (type==='groundstrike' && spell==='caldera') return vent(f,cue,age,alpha);
  if (type==='standard') return catchStandard(f,cue,t,alpha);
  if (type==='spellhit' && spell==='storm_hammer') return thunderMark(f,p,t,alpha);
  if (type==='spellhit' && cue.key==='scott') return crumble(f,p,t,alpha,spell==='fault_charge');
  if (type==='spellhit' && cue.key==='kesh') return scorch(f,p,t,alpha);
  if (type==='thread') return silverThread(f,cue,t,alpha);
  if (type==='guard') return passGuard(f,cue,t,alpha);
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
  if (type==='brewzone') return lastDrop(f,cue,t,alpha);
  if (type === 'mend') {
    if (cue.key==='john') return lastDrop(f,cue,t,alpha);
    if (cue.key==='aaron') return benediction(f,cue,t,alpha);
    if (spell==='moonwake') return moonPulse(f,cue,t,alpha);
    if (spell === 'heartwood') return greenPulse(f,lift(p,.21),cue.radius,t,alpha,cue.hostile);
    if (spell === 'relay_step') return waystoneCrossing(f,cue,t,alpha);
    return;
  }
  if (type === 'summon') {
    if (spell === 'relief_column') return vanguard(f,cue,t,alpha);
    if (cue.key==='aaron') return spiritGate(f,p,spell==='choir',t,alpha);
    return;
  }
  if (type==='nightshedEssence') return takeEssence(f,cue,age,alpha);
  if (type==='spellhit' && cue.key==='vesper') return silkImpact(f,p,age,alpha);
  if (type==='spellhit' && spell==='assassinate') return hawkImpact(f,p,t,alpha);
  if (type==='spellhit' && cue.key==='iska') return breakIce(f,p,age,alpha,cue.strong);
  const hit = type === 'spellhit' ? p : lift(p,.82);
  const scale = cue.strong ? 1.6 : 1;
  glint(f,hit,scale*.53,paint.light,alpha,.73);
  glow(f,hit,scale*.68,paint.main,.65*alpha);
  splinters(f,hit,paint,t,7,scale*.97,scale*.89,3);
}
