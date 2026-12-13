import * as THREE from 'three';
import { castMotionSeconds, FIELD_PAINT } from './field-combat-art.js';

// Individual sitting distances keep the eyes near the upper third. Crops
// favor the face over the weapon. A slight turn gives the main light a
// cheek to catch even on the smallest desktop HUD.
const sittings = {
  sniper:[1.17,.1,.16], alexander:[1.32,.062,-.13], tynor:[1.32,.08,.01],
  scott:[1.29,.08,-.1], sven:[1.32,.1,.13], turtle:[1.38,.07,.12],
  axe:[1.27,.11,.15], torren:[1.44,.07,.16], danny:[1.21,.1,.12],
  corvin:[1.22,.08,-.19], kesh:[1.36,.05,.37], tiger:[1.27,.08,.11],
  lina:[1.21,.1,-.21], iska:[1.32,.064,.14], rowan:[1.3,.09,-.22],
  nightshed:[1.24,.09,.14], draco:[1.29,.035,.18], aaron:[1.19,.11,-.14],
  john:[1.34,.09,-.23], vesper:[1.25,.1,.06],
};
const unit = v => THREE.MathUtils.clamp(v,0,1);
const face = new THREE.Vector3();

export function captainBust(hero, model, pivot, center) {
  const head = model.node.getObjectByName('head');
  const [height,drop,yaw] = sittings[hero.key];
  const aura = new THREE.PointLight(FIELD_PAINT[hero.key].main,0,3,2);
  aura.position.set(-.65,center.y-.19,1);
  model.node.add(aura);
  const aim = center.clone();
  aim.y -= drop;
  const origin = center.clone();
  return {
    height,
    animate(phase, active, channel, key, seconds) {
      const state = hero.spells;
      const ability = active && hero.def.abilities.find(a => a.key === key);
      const delay = channel && ability?.delay;
      const cast = active && !delay ? unit(1 - seconds/castMotionSeconds(ability)) : 0;
      const held = delay ? unit((delay-channel.delay)*3) : 0;
      const recoil = unit((hero.attackRecovery || 0)/.24);
      const attack = hero.attack;
      // Full swings would pass across the eyes. Keep the expression,
      // follow-through and livery, scaled for a tight camera.
      model.pose({
        time:phase, skill:key, cast, channel:held, move:hero.moving ? .28 : 0,
        charge:attack ? unit(1-attack.t/(attack.duration || 1)) : 0,
        recovery:attack ? 0 : recoil,
        brewHits:state?.brewHits, heat:state?.heat, soul:state?.soul, threads:state?.thread,
        essence:state?.essence, sightUp:unit((state?.aimT || 0)*4),
        fault:state?.faultT>0, sharp:state?.quillT>0, ambush:state?.ambushT>0, shroud:unit((hero.weaveT || 0)*5),
        reduced:true,
      });
      aura.intensity = .14 + 1.55*Math.sin(cast*Math.PI) + held*.85 + .3*recoil;
      pivot.rotation.y = yaw+.054*Math.sin(phase*1.47);
      head.getWorldPosition(face);
      // Follow a little of the vertical travel, keeping the camera steady.
      center.copy(aim);
      center.y += .58*(face.y-origin.y);
      center.x += .37*(face.x-origin.x);
    },
  };
}
