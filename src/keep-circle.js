import * as THREE from 'three';
import { KEEP_RADIUS, atHomeKeep, keepHealRate } from './conquest.js';

// Leave the inside open for soldiers, spell tells and targeting. Crosses
// and small paired leaves sit inside the last step of the healing area.
function build(map, x, z) {
  const xyz = [];
  function point(angle, radius, tangent = 0) {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [x+c*radius-s*tangent, z+s*radius+c*tangent];
  }
  function quad(a,b,c,d) {
    for (const [px,pz] of [a,b,c,c,d,a]) xyz.push(px,map.groundY(px,pz)+.096,pz);
  }
  const r = KEEP_RADIUS;
  for (let i=0; i<144; i++) {
    const t = Math.PI*2/144, a=i*t, b=a+t;
    quad(point(a,r),point(a,r-.07),point(b,r-.07),point(b,r));
    if (i%3 && i%12>1 && i%12<10) {
      quad(point(a,r-.17),point(a,r-.205),point(b,r-.205),point(b,r-.17));
    }
    if (i%12) continue;
    const pt = (dx,dz) => point(a,r-.52+dx,dz);
    for (const sign of [-1,1]) {
      quad(pt(.06,.08*sign),pt(-.06,.08*sign),pt(-.06,.24*sign),pt(.06,.24*sign));
      quad(pt(.11,.34*sign),pt(.23,.49*sign),pt(.2,.83*sign),pt(.07,.55*sign));
    }
    quad(pt(.24,.06),pt(-.24,.06),pt(-.24,-.06),pt(.24,-.06));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  const material = new THREE.MeshBasicMaterial({ side:THREE.DoubleSide, transparent:true, depthWrite:false });
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'keep-restoration';
  return mesh;
}

export function syncKeepCircle(app, time) {
  const { game, fieldArt, myPlayer:seat } = app;
  const hero = game.heroes?.[seat], keep = hero && game.hqFor(seat);
  const visible = !app.replay && !game.over && app.mpRole !== 'spectator' && hero && !hero.dead && keep?.alive &&
    (hero.hp < hero.maxHp || hero.spells?.mana < hero.def.mana * .9) &&
    Math.hypot(hero.x-keep.cx, hero.z-keep.cz) < KEEP_RADIUS+6;
  if (!visible) {
    if (fieldArt.recovery) fieldArt.recovery.visible = false;
    return;
  }
  if (!fieldArt.recovery) {
    fieldArt.recovery = build(app.map, keep.cx, keep.cz);
    fieldArt.root.add(fieldArt.recovery);
  }
  const mesh = fieldArt.recovery;
  const inside = atHomeKeep(game,hero,seat), healing = !!keepHealRate(game,hero,seat);
  mesh.visible = true;
  mesh.material.color.setHex(healing ? 0xb5ffb5 : hero.hp < hero.maxHp && inside ? 0xffe4a0 : 0x90f3ee);
  mesh.material.opacity = !inside ? .51 : !healing || app.motionPreference.matches ? .73 : .78 + .13*Math.sin(time*4);
}
