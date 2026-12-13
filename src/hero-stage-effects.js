// The Hall has no game, camera shake, combat targets or simulation RNG.
// Draw the same release effects at the moving sockets, plus a small cast
// motif for each hero. The practice field shows the full targeting area.
import * as THREE from 'three';
import { FIELD_PAINT, castSocket } from './field-combat-art.js';
import { drawWindup, drawRelease, blossom, wing, flame, splinters } from './field-attacks.js';
import { FieldAudio } from './field-audio.js';
import { FieldStrokes, TAU, offset, lift, glint, glow, point, shard, sweep, streak } from './field-strokes.js';

function flourish(f, key, hand, angle, phase, finale) {
  const paint = FIELD_PAINT[key], t = phase;
  const strength = Math.sin(t * Math.PI), power = finale ? 1.25 : 1;
  const focus = offset(hand, angle, .055, 0, .09);
  const radius = (.15 + .3 * strength) * power;
  const light = paint.light;
  glow(f, focus, radius * 1.42, paint.main, strength * .61);
  glint(f, focus, .18 * power, light, strength, Math.PI * t);
  if (f.reduced) return;
  const ground = point(0, .07, 0);
  const alpha = strength * .92;
  // A short floor reflection holds the movement against the painted floor.
  glow(f, ground, .85 * power, paint.main, strength * .49, true);
  const spin = angle + t * 2.8;
  switch (key) {
    case 'iska':
    case 'tiger': {
      const crystal = key === 'iska';
      const n = crystal ? 6 : 3;
      for (let i = 0; i < n; i++) {
        const a = spin + TAU * i / n;
        const root = offset(focus, a, radius * .67, 0, .15 * Math.cos(a));
        const tip = crystal ? offset(root, a, radius * .35, 0, (i % 2 ? .13 : .24) * strength)
          : offset(root, a, -.07, .13, -.07);
        shard(f, root, tip, .055 * power, paint, alpha);
        if (!crystal) sweep(f, focus, a, 1.8, radius, .042, paint, alpha, .03, -.11);
      }
      break;
    }
    case 'kesh':
    case 'lina':
      for (const i of [-1,0,1]) {
        const foot = offset(focus, angle, 0, i * radius * .37, -.1);
        const plume = key === 'lina' ? .52 : .34;
        const tip = offset(foot, spin, .08, 0, (.25 + plume * strength) * (i ? .72 : 1));
        flame(f, foot, tip, radius * .29, alpha, spin + i * 1.2);
      }
      splinters(f, focus, paint, t, 7, .49, .44);
      break;
    case 'sniper':
    case 'corvin':
    case 'draco':
      for (const side of [-1,1]) wing(f, focus, angle, side, radius * (key === 'corvin' ? 1.36 : 1.05), paint, alpha);
      break;
    case 'rowan':
    case 'danny':
    case 'nightshed':
      for (let i = 0; i < 4; i++) {
        const a = spin + i * Math.PI / 2;
        const root = offset(focus, a, radius * .81, 0, Math.sin(a) * .15);
        if (key === 'rowan') blossom(f, root, radius * .3, a, alpha);
        else shard(f, root, offset(root, a, .09, .16, key === 'danny' ? .19 : -.14), .062, paint, alpha);
        sweep(f, focus, a, 1.32, radius * .79, .041, paint, alpha, -.045, .086);
      }
      break;
    case 'tynor':
    case 'alexander':
      for (let i = 0; i < 3; i++) {
        const tail = offset(focus, angle, -.58, (i - 1) * .18, .04);
        const tip = offset(tail, angle, .71 * strength, 0, .08);
        streak(f.light, tail, tip, .017, light, alpha * .34, .031, paint.main, alpha);
        shard(f, tip, offset(tip, angle, .2), .055, paint, alpha);
      }
      break;
    case 'vesper':
    case 'aaron':
    case 'john': {
      const count = key === 'vesper' ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const a = spin + i * TAU / count;
        sweep(f, focus, a, 3.8, radius * .84, .055, paint, alpha, .18, i % 2 ? .14 : -.14);
        glint(f, offset(focus, a, radius * .8), .086, paint.accent, alpha);
      }
      break;
    }
    default: {
      const heavy = key === 'axe' || key === 'torren';
      const low = lift(ground, heavy ? .05 : .3);
      for (const direction of [0, Math.PI])
        sweep(f, low, direction + angle - 3 * t, 2.7, power * (.71 + .43 * t), .144, paint, alpha, .076, .084);
      splinters(f, focus, paint, t, heavy ? 14 : 7, radius * 1.29, .32);
      break;
    }
  }
}

// The small arc counts to the actual release. It stays anchored to the
// dais while the player rotates the model. No timer survives a new pick.
function countdown(f, key, t) {
  const paint = FIELD_PAINT[key];
  const foot = point(0,.082,0);
  const a = -.5*Math.PI + TAU*t;
  sweep(f,foot,-.5*Math.PI,TAU*t,.91,.066,paint,.86);
  glint(f,offset(foot,a,.91),.101,paint.light,.92,.3);
}

function arrival(f, key, skill, angle, t) {
  const paint = FIELD_PAINT[key];
  const heavy = skill === 'bell_quake';
  const p = point(0,.09,0);
  const alpha = 1-t*t, radius = .64+.61*t;
  glow(f,p,radius,paint.main,.42*alpha,true);
  if (f.reduced) return;
  for (let i=0;i<3;i++)
    sweep(f,p,angle+i*TAU/3,2.04,radius,.13,paint,alpha,.046);
  if (heavy) {
    for (let i=0;i<10;i++) {
      const a = angle+i*TAU/10;
      const root = offset(p,a,radius*.77);
      shard(f,root,offset(root,a,.24,0,(i%2 ? .31 : .52)*alpha),.092,paint,alpha);
    }
  } else splinters(f,p,paint,t,8,.84,.76);
}

export function stageEffects(scene, pivot, hero, audio, preference) {
  const key = hero.key, origin = { x:0, z:0 };
  const weapon = pivot.getObjectByName('socket_muzzle');
  const magic = pivot.getObjectByName('socket_ability') || weapon;
  const sockets = { muzzle:weapon, ability:magic, chest:pivot.getObjectByName('socket_chest') || magic };
  const pos = new THREE.Vector3(), voice = new FieldAudio();
  const actor = { key, def:hero, facing:0 };
  let enabled = false, brush, played;
  const muted = !audio || audio.muted || !(window.AudioContext || window.webkitAudioContext);
  function sound(cue, spell) {
    if (enabled) voice.play(audio, origin, origin, key, cue, { local:true, spell });
  }
  return {
    muted,
    silence() {
      voice.silence();
      played = true; // Don't finish the old preview over the film's audio.
    },
    sound(on) {
      enabled = on && !muted;
      if (enabled) audio.init();
      else voice.dispose();
      return enabled;
    },
    start(action, skill) {
      played = false;
      if (action === 'cast') sound('cast', skill);
    },
    update(action, elapsed, pose, clip) {
      const active = action === 'attack' || action === 'cast';
      if (!brush && !active) return;
      brush ||= new FieldStrokes(scene, 1024);
      brush.begin({ motionPreference:preference, game:{ time:elapsed } }, () => true);
      if (active && FIELD_PAINT[key]) {
        const angle = actor.facing = pivot.rotation.y;
        const skill = clip?.skill || pose.skill;
        const socket = action === 'attack' ? weapon : sockets[castSocket(key,skill)] || magic;
        if (socket) socket.getWorldPosition(pos);
        else pos.set(-.36, 1.25, .32);
        if (action === 'cast') {
          const ability = hero.abilities.find(a => a.key === skill);
          const delay = clip?.second || clip?.delay;
          if (delay >= .2 && elapsed < delay) countdown(brush,key,elapsed/delay);
          if (clip?.heldShot) {
            if (pose.channel > 0) drawWindup(brush,actor,pos,pose.channel,!!weapon);
            if (pose.recovery > 0) drawRelease(brush,key,pos,angle,1-pose.recovery);
          } else if (pose.cast > 0) {
            flourish(brush,key,pos,angle,1-pose.cast,ability?.rankLevels?.[0] >= 4);
          }
          if (delay >= .2 && elapsed >= delay && elapsed < delay+.39) {
            if (!played) { sound(clip.heldShot ? 'release' : 'strike',skill); played = true; }
            if (!clip.heldShot) arrival(brush,key,skill,angle,(elapsed-delay)/.39);
          }
        } else if (pose.charge > 0) drawWindup(brush, actor, pos, pose.charge, !!weapon);
        else if (pose.recovery > 0) {
          if (!played) { sound('release'); played = true; }
          drawRelease(brush, key, pos, angle, 1 - pose.recovery);
          if (pose.heal) {
            const q = point(-.63,1.54-.4*pose.recovery,.58);
            for (const v of [0,1]) {
              const end = d => offset(q,0,0,v*d,(1-v)*d);
              streak(brush.light,end(-.125),end(.125),.063,0x6aff9a,pose.recovery,.063);
            }
          }
        }
      }
      brush.commit();
    },
    dispose() {
      voice.dispose();
      brush?.dispose();
    },
  };
}
