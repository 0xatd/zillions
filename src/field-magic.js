// Briarford-only presentation. The simulation already owns pending attacks,
// timed zones and travelling waves. The short queue below is solely for the
// follow-through of events that actually happened in this viewer's sight.
import * as THREE from 'three';
import { FIELD_PAINT, carriedField, castMotionSeconds, castSocket, guardAim } from './field-combat-art.js';
import { drawWindup, drawProjectile, drawRelease, drawContact, drawMiss } from './field-attacks.js';
import { fieldWidthScale } from './field-zones.js';
import { lionheart } from './field-oath.js';
import { halfTurns } from './field-brew.js';
import { reliefScout } from './field-marshal.js';
import { drawActiveSpells, drawSpellCue, fieldMastery } from './field-spells.js';
import { hearingGain } from './audio-distance.js';
import { FieldAudio } from './field-audio.js';
import { FieldStrokes, clamp01, heading, lift, offset, point } from './field-strokes.js';
import { hiddenByWeave, rivalInView, visibleInFog } from './fog-of-war.js';
import { HitFeedback, heroContactPoint } from './hit-feedback.js';
import { dodgeProtected, heroAbility } from './hero-abilities.js';

const CUE_LIMIT = 56;
const cueSeconds = { soul:.51, fracturemark:.32, weavehit:.37, heat:.39, fleececharge:.28, nightshedEssence:.68, shot:.38 };
const fieldTypes = new Set([
  'herorelease','heroimpact','spellhit','cast','stride','shot','groundstrike',
  'grenade','fortify','mend','summon','brewzone','stealth','weavehit','shieldproc','mastery',
  'fracturemark','fractureburst','nightshedEssence','soul','seedgrowth','fleececharge','thread','heat',
]);

export function clearFieldMagic(app) {
  const fx = app._fieldMagic;
  if (!fx) return;
  fx.strokes.dispose();
  fx.audio.dispose();
  app._fieldMagic = null;
}

function fieldTimeline(game) {
  return { game, queue:[], releases:new WeakMap(), misses:new WeakMap(), launch:new WeakMap(),
    channels:new WeakMap(), healing:new WeakMap(), blades:new WeakMap() };
}

// A Watch seek may advance the same game or replace it entirely. Neither
// old gestures nor their callbacks may carry over. Reuse ready instruments
// and the two geometry allocations while scrubbing within a recording.
export function seekFieldMagic(app) {
  const fx=app._fieldMagic;
  if (!fx) return;
  fx.audio.silence();
  const f=fx.strokes;
  f.visible=f.zones=f.map=null;
  f.ink.count=f.light.count=0;
  f.commit();
  Object.assign(fx,fieldTimeline(app.game));
}

function fieldMagic(app) {
  if (app._fieldMagic?.game !== app.game) {
    clearFieldMagic(app);
    app._fieldMagic = {
      ...fieldTimeline(app.game),strokes:new FieldStrokes(app.scene),audio:new FieldAudio(),
    };
  }
  return app._fieldMagic;
}

function handPoint(app, hero, center, yaw, socket) {
  const mesh = app.unitMeshes?.get(hero.id)?.mesh;
  const node = socket==='grip' ? mesh?.userData?.muzzle?.parent
    : mesh?.userData?.[socket] || mesh?.getObjectByName('socket_' + socket)
    || (socket==='chest' && (mesh?.userData?.ability || mesh?.getObjectByName('socket_ability')));
  if (node && mesh.visible) {
    const delta = node.getWorldPosition(new THREE.Vector3()).sub(mesh.position);
    return offset(center, yaw - mesh.rotation.y, delta.z, delta.x, delta.y);
  }
  return offset(center, yaw, .78, .08, 1.34);
}

// Sample the short blade only during this particular draw. Render passes
// between simulation steps refine the last sample rather than extending
// the sweep. Interrupting an attack releases the key to its entire trail.
function bladeTrail(app,fx,f,hero,pos,tip) {
  const attack=hero.attack, now=app.game.time;
  const grip=handPoint(app,hero,pos,hero.facing,'grip');
  if (!f.visible(grip.x,grip.z) || !f.visible(tip.x,tip.z)) return;
  if (f.reduced) return [{grip,tip}];
  let path=fx.blades.get(attack);
  if (!path) fx.blades.set(attack,path=[]);
  if (path.at(-1)?.time===now) path.pop();
  path.push({grip,tip,time:now});
  while (path.length>6 || now-path[0].time>.119) path.shift();
  return path;
}

function resolveTarget(game, shot) {
  if (shot.nest) return game.nests?.find(u => u.id === shot.id && u.alive);
  if (shot.building) return game.buildings.find(u => u.id === shot.id && u.alive);
  const pool = shot.rival ? game.units : game.zombies;
  return pool.find(u => u.id === shot.id && !u.dead && u.hp > 0);
}

function arrival(app, source, target, rival) {
  const building = target.cx != null;
  let x = target.x, z = target.z;
  if (building) {
    const contact = heroContactPoint({ targetKind:'building', targetSize:target.size,
      fx:source.x, fz:source.z, tx:target.cx, tz:target.cz });
    x = contact.tx; z = contact.tz;
  }
  const guard = guardAim(target);
  if (guard) {
    const center = point(x,app.map.groundY(x,z)+guard.height,z);
    return offset(center,heading(source,center),-guard.front);
  }
  const y = building ? 1.52 : (target.hero ? 1.28 : rival ? .82 : .73) + (target.def?.airHeight || 0);
  return point(x, app.map.groundY(x,z)+y, z);
}

function liveShots(f, app, fx, hero, concealed) {
  for (const shot of hero.attackShots || []) {
    // A witnessed crescent can finish flying when Nix starts the Weave.
    // Keep its saved launch point. Never reconstruct an unseen release.
    const released = fx.releases.get(shot);
    if (concealed && !released) continue;
    const target = resolveTarget(app.game,shot);
    if (!target || hiddenByWeave(app.game,target) || !f.visible(shot.fx,shot.fz)) continue;
    const origin = f.floor(shot.fx,shot.fz,0);
    let to = arrival(app,origin,target,shot.rival);
    if (!f.visible(to.x,to.z)) continue;
    // Don't bend a shaft sideways after a well-timed roll. Hold its last
    // visible bearing only if protection covers the remaining flight.
    // A late arrival still tracks, and only heroimpact can award a miss.
    if (released && target.hero) {
      if (dodgeProtected(target) && target.dodgeIT > shot.t) {
        released.to ??= to;
        to = released.to;
        if (!f.visible(to.x,to.z)) continue;
        fx.misses.set(hero,released);
      } else released.to = to;
    }
    const from = released?.from || offset(origin,heading(origin,to),.72,0,1.3);
    // Inside the draw hand the release and impact overlap. Never turn
    // the arrow or the silk dart backwards through its own caster.
    if ((hero.key==='sniper' || hero.key==='vesper')
      && (to.x-from.x)*(to.x-origin.x)+(to.z-from.z)*(to.z-origin.z)<=0) continue;
    // Old saves predate shot.duration. Recovery from those saves still
    // follows the remaining lifetime and can never replay a release sound.
    const duration = shot.duration || released?.duration || Math.max(.08, Math.min(.45,
      Math.hypot(to.x-shot.fx,to.z-shot.fz) / (hero.def.projectileSpeed || 30)));
    const q = clamp01(1 - shot.t / duration);
    const focus = released?.focus || ((hero.key==='danny' || hero.key==='scott') && shot.onHit?.bonus>0);
    drawProjectile(f,hero.key,from,to,q,rivalInView(app.game,hero),shot.serial,focus);
  }
}

function record(fx, cue, life) {
  if (fx.queue.length >= CUE_LIMIT) fx.queue.shift();
  fx.queue.push({ ...cue, born:fx.game.time, life });
}

// A continuous field may restore health on every fixed tick. Show a
// single glint per recipient and spell, independent of whether the
// healer or the center of the field is also in sight.
function healingCues(app,e,caster,visible) {
  const game = app.game;
  const key = caster.id+':'+e.abilityKey;
  for (const recipient of e.recipients) {
    if (!(recipient.heal>0) || !visible(recipient.x,recipient.z)) continue;
    const hero = game.heroes.find(h=>h.id===recipient.id);
    if (!hero || hero.dead || hiddenByWeave(game,hero)) continue;
    const fx = fieldMagic(app);
    let prior = fx.healing.get(hero);
    if (!prior) fx.healing.set(hero,prior=new Map());
    const elapsed = game.time-prior.get(key);
    if (elapsed>=0 && elapsed<.72) continue;
    prior.set(key,game.time);
    record(fx,{type:'heal',recipient:hero.id,amount:recipient.heal,p:recipient},.54);
    if (e.abilityKey==='silk_stream') {
      const viewer = app.myHero();
      fx.audio.play(app.audio,viewer || (app.isSpectator ? app.focus : null),recipient,caster.key,'mend',{
        spell:e.abilityKey,local:viewer===caster || viewer===hero,
      });
    }
  }
}

// Return true for events owned here, including invisible events. A hidden
// event must never fall back to an audible legacy effect.
export function consumeFieldEvent(app, e, vision) {
  const game = app.game;
  if (!game.conquest || !fieldTypes.has(e.type)) return false;
  const visible = (x,z) => visibleInFog(vision,x,z);
  // The legacy projectile renderer draws the whole path. Only hand it
  // shots with both endpoints in sight. Guard impacts stay independent.
  if (e.type === 'shot' && !e.abilityKey) return !visible(e.fx,e.fz) || !visible(e.tx,e.tz);
  const id = e.heroId ?? e.fromId;
  const hero = game.heroes.find(h => h.id === id);
  if (!hero || !FIELD_PAINT[hero.key]) {
    return !visible(e.tx ?? e.x,e.tz ?? e.z) || (e.fx != null && !visible(e.fx,e.fz));
  }
  if (e.recipients?.length) healingCues(app,e,hero,visible);
  if (e.type==='stealth' || e.type==='fortify') return true;
  // Reprieve sends one event per actual stagger. The other fields use
  // this event on every simulation step and are drawn from live state.
  if (e.type==='brewzone' && e.abilityKey!=='brew') return true;
  // Point spells already carry the whole area gesture in groundstrike.
  if (e.type==='mend' && (e.abilityKey==='moon_stitch' || e.abilityKey==='kiln_heart')) return true;
  const key = hero.key;
  const might = key==='sven' && lionheart(hero);
  const spell = e.abilityKey || e.empowered || e.key || (might ? 'gods_strength' : undefined);
  const paint = FIELD_PAINT[key];
  const ability = e.slot == null
    ? hero.def.abilities?.find(a => a.key === spell) : heroAbility(hero.def,e.slot);
  const listener = app.myHero() || (app.isSpectator ? app.focus : null);
  const local = hero === listener;
  // Attack pitch variation should never detune the seven-step Ember scale.
  const serial = e.type==='soul' ? 0 : e.serial ?? hero.attackSerial ?? 0;
  const hostile = rivalInView(game,hero);
  const strong = !!(e.crit || e.precision);
  const hidden = hiddenByWeave(game,hero);
  const target = e.targetId == null ? null : game.heroes.find(h => h.id === e.targetId);
  if (hiddenByWeave(game,target)) return true;
  if ((e.type==='thread' || e.type==='heat' || e.type==='soul') && (!local || hidden || hero.dead)) return true;
  // A single wave may touch several enemies at once. Sound only the
  // final pitch earned on that step and leave the damage cues intact.
  if (e.type==='soul' && hero.spells?.soul!==e.soul) return true;
  if (hidden && (e.type==='groundstrike' || e.type==='fleececharge') && carriedField(spell)) return true;
  const info = { key, id, spell, paint, hostile, serial, strong, radius:e.radius || e.r || ability?.radius };
  if (e.empowered) info.empowered = e.empowered;
  if (might) info.might = true;
  if (e.thread!=null) info.thread = e.thread;
  if (e.heat!=null) info.heat = e.heat;
  if (e.refreshed) info.refreshed = true;
  const ground = (x,z,y = 0) => point(x,app.map.groundY(x,z)+y,z);
  const sound = (pos,cue,voice=spell) => fieldMagic(app).audio.play(app.audio,listener,pos,key,cue,{
    spell:voice,local,serial,strong,
  });

  // The cast, the hit and the reward are separate events. Only a confirmed
  // gain can play this answer, and opponents can't hear a refreshed cooldown.
  if (e.type==='mastery') {
    if (fieldMastery[spell]?.key!==key || !(e.gained>0) || hostile || hidden || hero.dead
      || !visible(e.x,e.z) || !visible(hero.x,hero.z)) return true;
    const p = ground(e.x,e.z);
    sound(p,'mastery');
    record(fieldMagic(app),{...info,type:'mastery',p,recipient:id,gained:e.gained},.58);
    return true;
  }

  if (e.type === 'herorelease') {
    if (local) app._coachSawAttack = true;
    if (hidden || !visible(e.fx,e.fz)) return true;
    const origin = ground(e.fx,e.fz);
    const yaw = Math.atan2(e.tx-e.fx,e.tz-e.fz);
    sound(origin,'release');
    if (e.kind === 'melee') return true;
    const fx = fieldMagic(app);
    const from = handPoint(app,hero,origin,yaw,'muzzle');
    const shot = hero.attackShots?.find(s => s.serial === serial);
    if (shot) fx.releases.set(shot,{from,serial,duration:e.duration,focus:hero.spells?.aimT>0 || spell==='ambush' || spell==='fault_charge'});
    record(fx,{...info,type:'release',p:from,yaw},.15);
    return true;
  }

  if (e.type === 'cast') {
    if (hidden || !visible(e.x,e.z)) return true;
    if (local && !app.replay && app.mpRole !== 'spectator') {
      app._battlePortrait?.noteCast(hero,spell,performance.now());
    }
    const duration = castMotionSeconds(ability);
    const rec = app.unitMeshes?.get(id);
    if (rec && spell !== 'assassinate' && spell!=='meridian') rec.cast = { t:duration, dur:duration, kind:spell, targetX:e.targetX, targetZ:e.targetZ };
    const p = ground(e.x,e.z);
    const aimed = e.targetX != null && (e.x !== e.targetX || e.z !== e.targetZ);
    const yaw = aimed ? Math.atan2(e.targetX-e.x,e.targetZ-e.z) : hero.facing;
    if (e.essenceSpent>0) info.spent=e.essenceSpent;
    sound(p,info.spent ? 'draw'+info.spent : 'cast');
    if (spell === 'assassinate' || spell === 'meridian' || spell === 'relay_step') return true; // drawn from live channel state
    if (spell==='gods_strength' || spell==='counter_helix' || spell==='culling_blade') info.recipient=hero.id;
    if (spell==='warcry') {
      // Mark recipients, including troops, from the actual buff. Reserve
      // queue space for impacts if a large marching group is present.
      const fx=fieldMagic(app);
      let scouts=0;
      for (const unit of game.units) {
        if (unit.dead || (!unit.hero && scouts>=8) || !unit.spellBuffs?.['warcry:'+hero.id]) continue;
        if (hiddenByWeave(game,unit) || !visible(unit.x,unit.z)) continue;
        if (!unit.hero) scouts++;
        record(fx,{type:'standard',p:ground(unit.x,unit.z),recipient:unit.id,troop:!unit.hero},.59);
      }
    }
    if (spell==='cinder_fan' && !ability) return true;
    if (spell==='cinder_fan') {
      info.range = ability.range;
      info.halfAngle = ability.halfAngle;
    }
    const wave = spell==='barrel_roll' || spell==='faultline' || spell==='dragon_slave'
      || spell==='rift_lance' || spell==='silk_stream';
    const hand = handPoint(app,hero,p,yaw,castSocket(key,spell));
    if (wave || spell === 'shrapnel' || spell === 'thorn_seed' || spell==='trueflight' || spell==='briar_snare') {
      const fx = fieldMagic(app);
      const volley = hero.spells?.effects?.find(v=>v.key === spell && (wave || v.delay>0) && !fx.launch.has(v));
      if (volley) fx.launch.set(volley,hand);
    }
    const aim = aimed && visible(e.targetX,e.targetZ) ? ground(e.targetX,e.targetZ) : null;
    record(fieldMagic(app),{...info,type:'cast',p,yaw,hand,aim},duration);
    return true;
  }

  if (e.type === 'stride') {
    const from = !hidden && visible(e.fx,e.fz) ? ground(e.fx,e.fz) : null;
    const end = !hidden && visible(e.x,e.z) ? ground(e.x,e.z) : null;
    if (!from && !end) return true;
    const yaw = from && end ? heading(from,end) : 0;
    if ((spell==='bastion' || spell==='stonebound') && from) sound(from,'depart');
    if (spell === 'wing_recall' && end) sound(end,'return');
    const fx=fieldMagic(app);
    record(fx,{...info,type:'stride',p:end || from,from,end,yaw},.43);
    if (spell==='bastion' && end && !hostile) {
      for (const ally of game.heroes) {
        if (ally===hero || ally.dead || !ally.spellBuffs?.['bastion:'+id]?.t
          || !visible(ally.x,ally.z) || hiddenByWeave(game,ally)) continue;
        record(fx,{...info,type:'guard',from:end,p:ground(ally.x,ally.z),recipient:ally.id},.43);
      }
    }
    return true;
  }

  if (key==='aaron' && e.type==='summon') {
    // Either sentinel may arrive in view even if the other spirit or
    // the summoner is out of sight. Gate each spawn independently.
    for (const entry of e.spirits || [e]) {
      if (visible(entry.x,entry.z)) {
        record(fieldMagic(app),{...info,type:'summon',p:ground(entry.x,entry.z)},.59);
      }
    }
    return true;
  }

  const contact = heroContactPoint(e);
  const x = contact.tx ?? e.x, z = contact.tz ?? e.z;
  if (!visible(x,z)) return true;
  let from = !hidden && e.fx != null && visible(e.fx,e.fz) ? ground(e.fx,e.fz,1.03) : null;
  const p = ground(x,z);
  const yaw = from ? (spell==='great_cleave' && e.dx!=null ? Math.atan2(e.dx,e.dz) : heading(from,p)) : 0;
  if (spell==='great_cleave' && from) info.distance=hero.def.cleave?.distance;
  if (e.type==='shot' && from && (spell==='assassinate' || spell==='meridian' || spell==='trueflight')) {
    from = handPoint(app,hero,ground(e.fx,e.fz),yaw,castSocket(key,spell));
    const rec = app.unitMeshes?.get(id);
    if (rec && !hero.dead && spell!=='trueflight') rec.channelShot = {t:.31,yaw};
  }
  if (e.type==='shot' && from && spell==='laguna_blade') from=handPoint(app,hero,ground(e.fx,e.fz),yaw,castSocket(key,spell));
  const guard = e.targetId==null || target ? null : guardAim(game.zombies.find(u=>u.id===e.targetId));
  if (e.type==='shot') {
    info.height = (target ? 1.26 : guard?.height ?? .81)+(e.targetAirHeight || 0);
    // A roll may have ended by the time a batched volley is drawn.
    // Match its actual contact, never a later dodge or a shielded hit.
    if (spell==='assassinate' && target) {
      info.evaded = game.events.some(v => v.type==='evade' && v.dodgeId===target.id && v.x===x && v.z===z)
        && !game.events.some(v => v.type==='spellhit' && v.heroId===id && v.targetId===target.id && v.abilityKey===spell);
    }
  }
  const fx = fieldMagic(app);
  if (e.type === 'heroimpact' || e.type === 'spellhit') {
    const basic = e.type === 'heroimpact';
    // A dodge still completes the swing. Keep its contact silent and
    // distinct from a silver deflection against a shield.
    if (basic && e.evaded) {
      if (e.kind === 'melee' && from) {
        record(fx,{...info,type:'contact',from,p:lift(p,1.1),yaw,melee:true,evaded:true},.3);
      } else if (e.kind === 'hero' && target && from) {
        const miss = fx.misses.get(hero);
        const through = miss?.serial===serial ? miss.to : lift(p,1.28+(e.targetAirHeight || 0));
        if (!visible(through.x,through.z)) return true;
        const bearing = heading(from,through);
        const across = (through.x-x)*Math.cos(bearing)-(through.z-z)*Math.sin(bearing);
        const away = target.dodgeT>0 && target.dodgeZ*Math.sin(bearing)-target.dodgeX*Math.cos(bearing);
        const side = (Math.sign(across || away) || (serial%2 ? 1 : -1))*Math.max(0,.91-Math.abs(across));
        record(fx,{...info,type:'miss',from,p:through,yaw:bearing,side},.18);
      }
      return true;
    }
    const labels = app.hitFeedback ??= new HitFeedback(app.scene,(x,z) => app.map.groundY(x,z));
    const marker = { ...contact, field:true, fieldYaw:app.camYaw };
    if (basic) labels.show(marker);
    else labels.addSpellHit(marker);
    if (e.continuous) return true;
    if (local && e.damage > 0) {
      const prior = app.audio.eventGain;
      app.audio.eventGain = hearingGain(listener,p);
      try { app.audio.hitConfirm(strong); }
      finally { app.audio.eventGain = prior; }
    }
    const height = target ? 1.28 : e.targetKind==='building' ? 1.52 : guard?.height ?? .78;
    const chest = lift(p,height+(e.targetAirHeight || 0));
    const hit = from ? offset(chest,yaw,target ? -.43 : -(guard?.front ?? .18)) : chest;
    if (basic) {
      const melee = e.kind === 'melee';
      if (e.precision) info.precision=true;
      if (melee && from) {
        const origin = ground(e.fx,e.fz);
        const sword = handPoint(app,hero,origin,yaw,'muzzle');
        if (visible(sword.x,sword.z)) info.sword = sword;
        if (key==='corvin') {
          const blade = handPoint(app,hero,origin,yaw,'ability');
          if (visible(blade.x,blade.z)) info.offhand = blade;
        }
      }
      if (key==='scott' && spell==='fault_charge' && from && e.damage>0) {
        const d=Math.hypot(p.x-from.x,p.z-from.z);
        const angle=d>=.001 ? yaw : e.dx!=null ? Math.atan2(e.dx,e.dz) : hero.facing;
        const reach=(ability?.range ?? hero.def.trait?.range)-d;
        if (reach>0) info.fan={origin:p,length:reach,yaw:angle};
      }
      if (target?.key === 'turtle' && target.fortifyT>0 && e.damage>0 && from) {
        info.thorns = true;
        fx.audio.play(app.audio,listener,p,'turtle','reflect',{spell:'fortify',local:target===listener,serial});
      }
      if (e.damage > 0) sound(hit,'contact',e.precision ? 'headshot' : spell);
      record(fx,{...info,type:'contact',from,p:hit,yaw,melee,blocked:!(e.damage>0)},strong ? .37 : melee ? .3 : .24);
    } else {
      if (info.refreshed && !hidden && visible(hero.x,hero.z)) info.refreshSide = hero.x>p.x ? -1 : 1;
      record(fx,{...info,type:'spellhit',p:hit},info.refreshed ? .61 : .27);
      if (spell==='assassinate' && e.damage>0) sound(hit,'impact');
      if (ability?.spell==='wave' || ability?.spell==='tide' || ability?.spell==='fan' || spell==='raven_step' || spell==='horn_rush') sound(hit,'strike');
      if ((spell==='dusk_fall' || spell==='culling_blade') && info.refreshed) sound(hit,'renew');
    }
    return true;
  }
  if (e.type==='groundstrike' && spell==='counter_helix' && !hero.dead && !hidden && visible(hero.x,hero.z)) {
    info.yaw = hero.facing;
    const rec = app.unitMeshes?.get(id);
    if (rec) rec.cast = {t:.38,dur:.38,kind:'counter_helix'};
  }
  if (e.type === 'groundstrike' && spell === 'bell_quake' && !hero.dead && !hidden && visible(hero.x,hero.z)) {
    const rec = app.unitMeshes?.get(id);
    if (rec) rec.cast = {t:.39,dur:.39,kind:'bell_quake_impact'};
  }
  if (spell==='iron_fleece') {
    info.counters = e.counters || 0;
    if (e.type==='fleececharge') {
      if (hero.dead) return true;
      info.recipient = hero.id;
      sound(p,'clasp'+info.counters);
    }
  }
  if (e.type==='nightshedEssence') {
    if (hidden || hero.dead || !local || !visible(hero.x,hero.z)) return true;
    info.count=e.count;
    if (hero.spells?.essence===e.count) sound(ground(hero.x,hero.z),'seed'+e.count,'fracture_rounds');
  }
  if (e.type==='fracturemark' || e.type==='fractureburst') {
    info.height = target ? 1.31 : guard?.height ?? .83;
    info.crossed = key==='tynor' && !!e.crossedBand;
    sound(p,e.type==='fracturemark' ? 'mark' : info.crossed ? 'crossed' : 'split','fracture_rounds');
  }
  if (e.type==='weavehit') sound(p,'strike');
  if (e.type==='soul') {
    info.recipient=hero.id;
    info.soul=e.soul;
    sound(p,'ember'+e.soul);
  }
  if (e.type==='thread' || e.type==='heat') {
    info.recipient = hero.id;
    sound(p,e.type==='thread' ? 'take'+e.thread : 'coal'+e.heat);
  }
  if (e.type === 'seedgrowth') {
    info.growth = e.growth;
    sound(p,e.growth===1 ? 'bud' : 'open');
  }
  if (e.pulse>0) {
    info.pulse = e.pulse;
    info.final = e.pulse===e.total;
  }
  if (e.type==='brewzone' && spell==='brew') sound(p,'stagger');
  if (e.type==='mend' && spell==='barrel_roll') sound(p,'break');
  if (e.type==='mend' && spell==='second_wind') {
    info.recipient=hero.id;
    info.soaked=!!e.soaked;
    sound(p,e.soaked ? 'double' : 'mend');
  }
  if (e.type === 'mend' && spell === 'heartwood') sound(p,'strike');
  if (e.type==='mend' && spell==='moonwake') sound(p,'beat'+(e.pulse || 1));
  if (e.type === 'shieldproc' && key === 'turtle') {
    info.recipient = e.targetId;
    if (spell === 'shell_guard') sound(p,'strike');
  }
  if (e.type === 'summon' && spell === 'relief_column') {
    const squad = game.units.filter(u=>reliefScout(u,id) && visible(u.x,u.z));
    info.positions = squad.map(u=>ground(u.x,u.z));
    sound(p,'strike');
  }
  if (e.type === 'mend' && spell === 'relay_step') {
    info.arrival = e.arrival ?? (Math.hypot(hero.x-x,hero.z-z)<.1);
    sound(p,info.arrival ? 'strike' : 'depart');
  }
  // A fresh seed and a mature patch are the same simulation effect.
  // Its second strike has the actual, enlarged radius.
  if (e.type==='groundstrike' && spell==='thorn_seed' && e.radius>ability?.radius) info.spell='deep_roots';
  if (e.type === 'groundstrike' || e.type === 'shot' || e.type === 'grenade') {
    const finish = (info.final && spell==='whiteout') || (spell==='iron_fleece' && info.counters===4);
    let note = finish ? 'finish' : 'strike';
    if (spell==='aftershock' && e.radius>ability?.core) {
      info.inner=ability.core*.7;
      note='echo';
    }
    if (spell==='soulbloom' && e.essenceSpent>0) {
      info.spent=e.essenceSpent;
      note='bloom'+info.spent;
    }
    if (spell==='moon_stitch') note='stitch'+(e.thread || 0);
    if (spell==='briar_snare' && info.radius>1) note='split';
    if (spell==='kiln_heart') note='burst'+(e.heat || 0);
    if (spell==='caldera') note=info.final ? 'finish' : e.pulse%2 ? 'strike' : 'answer';
    sound(local && spell==='assassinate' && from ? from : p,note,info.spell);
  }
  // Clear the spent center before the echo. The second impact leaves
  // the inner eye safe, so old rubble must not hang over that warning.
  const core = e.type==='groundstrike' && spell==='aftershock' && !info.inner;
  const life = core ? .31 : cueSeconds[e.type] || .57;
  record(fx,{...info,type:e.type,p,from,yaw:info.yaw ?? yaw,strong:strong || e.crossedBand},life);
  return true;
}

// One knock per half-turn. Track the keg independently from the
// thrower, so it stays audible as it rolls into a new listener's view.
function rollingBeat(app,fx,hero,visible) {
  for (const e of hero.spells?.effects || []) {
    if (e.key!=='barrel_roll') continue;
    const step=halfTurns(e), prior=fx.channels.get(e);
    fx.channels.set(e,step);
    if (prior==null || step<=prior || !visible(e.x,e.z)) continue;
    const viewer=app.myHero();
    fx.audio.play(app.audio,viewer || (app.isSpectator ? app.focus : null),e,hero.key,'roll',{
      spell:e.key,local:hero===viewer,serial:step,
    });
  }
}

// Only play beats crossed during the visible channel or taunt. A
// cancelled cast or a restore cannot replay a string of old tones.
function channelBeats(app, fx, hero, visible) {
  for (const e of hero.spells?.effects || []) {
    const bell = e.key==='bell_quake';
    const lens = e.key==='meridian';
    if (!bell && ((!lens && e.key!=='assassinate') || !e.channel || e.delay<=0)) continue;
    const beat = bell ? (e.t<=.5 ? 2 : e.t<=1 ? 1 : 0)
      : e.delay < (lens ? .23 : .28) ? 2 : e.delay < (lens ? .74 : 1.06) ? 1 : 0;
    const prior = fx.channels.get(e);
    fx.channels.set(e,beat);
    if (prior == null || beat <= prior || !visible(hero.x,hero.z)) continue;
    const viewer = app.myHero();
    const note = bell ? (beat===1 ? 'sway' : 'fall') : beat===1 ? 'draw' : 'lock';
    fx.audio.play(app.audio,viewer || (app.isSpectator ? app.focus : null),hero,hero.key,note,{
      spell:e.key,local:viewer===hero,
    });
  }
}

// Reserve room for hits when several long-lived areas coincide. Use
// one detail level across every captain so ordering cannot starve the
// last cast. An unseen spell must not change the visible detail level.
function crowded(f,game,queue) {
  // Twelve large cues can be too many even with fewer than six
  // ongoing fields. Count both against the same triangle allowance.
  const limit = 18;
  let total=0;
  for (const hero of game.heroes) total+=hero.spells?.effects?.length || 0;
  if (3*total+2*queue.length<limit) return false;
  let cost=0;
  for (const hero of game.heroes) {
    if (hiddenByWeave(game,hero)) continue;
    for (const e of hero.spells?.effects || []) {
      const center = carriedField(e.key) ? hero : e;
      if (center.x==null || center.dead || !f.visible(center.x,center.z)) continue;
      cost+=3;
      if (cost>=limit) return true;
    }
  }
  for (const cue of queue) {
    if (cue.recipient!=null || game.time<cue.born || game.time>=cue.born+cue.life) continue;
    if (!f.visible(cue.p.x,cue.p.z)) continue;
    cost+=cue.type==='cast' || cue.type==='groundstrike' ? 2 : 1;
    if (cost>=limit) return true;
  }
  return false;
}

export function syncFieldMagic(app, visible) {
  const game = app.game;
  if (!game?.conquest) return;
  const fx = fieldMagic(app), f = fx.strokes;
  if (!app.replay?.seeking)
    fx.audio.prepare(app.audio,app.myHero()?.key || game.heroes[0]?.key,globalThis,game.heroes);
  f.begin(app,visible);
  f.lineScale = fieldWidthScale(app);
  f.zones = app._fieldZones;
  f.crowded = crowded(f,game,fx.queue);
  if (f.crowded) f.low = true;
  for (const hero of game.heroes) {
    if (!FIELD_PAINT[hero.key]) continue;
    if (hero.key==='john') rollingBeat(app,fx,hero,visible);
    if (hiddenByWeave(game,hero)) {
      liveShots(f,app,fx,hero,true);
      continue;
    }
    if (!hero.dead && (hero.key==='sniper' || hero.key==='torren' || hero.key==='alexander')) channelBeats(app,fx,hero,visible);
    if (!hero.dead && hero.attack && visible(hero.x,hero.z)) {
      const pos = f.floor(hero.x,hero.z,0);
      const hand = handPoint(app,hero,pos,hero.facing,'muzzle');
      const socket = app.unitMeshes?.get(hero.id)?.mesh?.userData?.muzzle;
      const blade = hero.key==='turtle' && socket?.parent?.name==='weapon'
        ? bladeTrail(app,fx,f,hero,pos,hand) : null;
      const offhand = hero.key==='corvin' || hero.key==='danny' ? handPoint(app,hero,pos,hero.facing,'ability') : null;
      drawWindup(f,hero,hand,clamp01(1-hero.attack.t/hero.attack.duration),!!socket,offhand,blade);
    }
    liveShots(f,app,fx,hero);
  }
  function muzzle(hero,e,target,flightAge) {
    if (hiddenByWeave(game,hero) || !visible(e.sx,e.sz)) return null;
    const center = f.floor(e.sx,e.sz,0), yaw = heading(center,target);
    // Thunderclap is held through the windup. Snapshot the actual hand
    // on release, then keep the launch point while the knight pursues.
    if (e.key==='storm_hammer' && !fx.launch.has(e) && flightAge<.068 && visible(hero.x,hero.z)) {
      const current=f.floor(hero.x,hero.z,0);
      fx.launch.set(e,handPoint(app,hero,current,heading(current,target),'ability'));
    }
    // A launched volley keeps its origin if its caster moves. A channel
    // continues to pull from the live bow until released or cancelled.
    const p = e.channel ? handPoint(app,hero,center,yaw,'muzzle')
      : fx.launch.get(e) || offset(center,yaw,.93,0,1.56);
    return visible(p.x,p.z) ? p : null;
  }
  drawActiveSpells(f,game,app.myHero(),muzzle);
  let used = 0;
  for (const cue of fx.queue) {
    const age = (game.time - cue.born) / cue.life;
    if (age >= 1 || age < 0) continue;
    if (cue.recipient != null) {
      const unit = game.units.find(u=>u.id===cue.recipient);
      if (!unit || unit.dead || hiddenByWeave(game,unit)) continue;
      cue.p = f.floor(unit.x,unit.z,0);
      if (cue.type==='thread' && unit.spells?.thread!=null && cue.thread!==unit.spells.thread) continue;
      if (cue.type==='cast' || cue.type==='thread') {
        cue.yaw=unit.facing;
        cue.hand=handPoint(app,unit,cue.p,cue.yaw,'muzzle');
      }
    }
    if (!visible(cue.p.x,cue.p.z)) continue;
    if (cue.type==='nightshedEssence') {
      const owner = app.myHero();
      if (!owner || owner.id!==cue.id || owner.dead || hiddenByWeave(game,owner) || !visible(owner.x,owner.z)) continue;
      cue.end=handPoint(app,owner,f.floor(owner.x,owner.z,0),owner.facing,'muzzle');
    }
    fx.queue[used++] = cue;
    if (cue.type === 'release') drawRelease(f,cue.key,cue.p,cue.yaw,age);
    else if (cue.type === 'miss') drawMiss(f,cue,age);
    else if (cue.type === 'contact') drawContact(f,cue,age);
    else drawSpellCue(f,cue,age);
  }
  fx.queue.length = used;
  f.commit();
}
