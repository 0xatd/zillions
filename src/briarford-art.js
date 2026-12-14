import * as THREE from 'three';
import { syncPostUpgrade } from './outpost-art.js';
import { companyUnit } from './briarford-company.js';
import { captains } from './captains/roster.js';
import { pennant } from './briarford-pennant.js';
import { markRecall } from './recall-route.js';
import { syncKeepCircle } from './keep-circle.js';
import { briarfordPaths } from './briarford-paths.js';
import { bannerCourts } from './briarford-courts.js';
import { courtyards, groundContact } from './briarford-ground.js';
import { placeHeroLabels, releaseCue } from './hero-labels.js';
import { fieldCondition } from './field-combat-art.js';
import { bannerInk } from './conquest-hud.js';
import { SIDE_NAMES } from './briarford.js';
import { ARMOR_DISTANCE, ESCORT_DISTANCE } from './field-orders.js';
import { CAPTURE_SECONDS } from './conquest.js';

const gold = 0xffc750, brass = 0xb37736, slate = 0x243243, oak = 0x73442e;
const ivory = 0xeee1b5, stone = 0xb8aa96;
const livery = foe => foe ? [0xc34052, 0x6d243f, 0xff8b77] : [0x128a8d, 0x154263, 0x64ffdc];

// Bake colors and facet normals once per articulated part. No individual
// draw calls for trim, gemstones, roof tiles or battlements.
function sculpt() {
  const position = [], color = [];
  function add(geo, c, x, y, z) {
    const rgb = new THREE.Color(c);
    const pos = geo.getAttribute('position'), index = geo.index;
    for (let i = 0, n = index?.count ?? pos.count; i < n; i++) {
      const j = index ? index.getX(i) : i;
      position.push(pos.getX(j) + x, pos.getY(j) + y, pos.getZ(j) + z);
      color.push(rgb.r, rgb.g, rgb.b);
    }
    geo.dispose();
  }
  const box = (c,x,y,z,w,h,d,rx=0,ry=0,rz=0) =>
    add(new THREE.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz),c,x,y,z);
  const round = (c,x,y,z,t,b,h,n=8) =>
    add(new THREE.CylinderGeometry(t,b,h,n).rotateY(Math.PI/n),c,x,y,z);
  const jewel = (c,x,y,z,r,h=r) => add(new THREE.OctahedronGeometry(r).scale(1,h/r,1),c,x,y,z);
  function finish() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    geo.computeVertexNormals();
    const model = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({vertexColors:true}));
    model.castShadow = model.receiveShadow = true;
    return model;
  }
  return { box, round, jewel, finish };
}

export { briarfordBuilding } from './briarford-garrison.js';

export function briarfordUnit(u, foe) {
  if (u.hero && Object.hasOwn(captains, u.key)) return captains[u.key](foe);
  return companyUnit(u.key, foe);
}

function ring(radius, width, y) {
  const geo = new THREE.RingGeometry(radius-width, radius, 96).rotateX(-Math.PI/2).rotateY(-Math.PI/2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent:true, depthWrite:false, opacity:.84 }));
  mesh.position.y = y;
  return mesh;
}

// Low silhouettes below the flag leave the entire capture zone playable.
// Dress the northern ridge in grey stone and the ford in reeds and timbers.
function makeStandard(site, map) {
  const group = new THREE.Group(), { box, round, jewel, finish } = sculpt();
  const r = site.radius, z = -r+.63;
  round(slate,0,.14,z,.74,.86,.28);
  round(stone,0,.34,z,.71,.75,.16);
  round(0x766659,0,.455,z,.52,.61,.078);
  round(brass,0,.58,z,.23,.45,.22);
  round(oak,0,2.23,z,.069,.092,3.27);
  for (const h of [.74,1,2.35,3.75,3.9]) round(gold,0,h,z,.113,.113,.09);
  jewel(gold,0,4.11,z,.179,.31);
  for (let i=0;i<8;i++) {
    const a = (i+.5)*Math.PI/4;
    box(brass,.5*Math.sin(a),.438,z+.5*Math.cos(a),.068,.036,.31,0,a);
  }
  for (let j=0;j<16;j++) {
    const angle = (j+.5)*Math.PI/8, x = Math.sin(angle)*(r+.24), dz = Math.cos(angle)*(r+.24);
    // The rear edge stays low so the flag and post improvement read together.
    const corner = (j%4===1 || j%4===2) && dz>-3.9;
    if (!corner) box(stone,x,.095,dz,.92,.16,.31,0,angle);
    else {
      const rock = site.id===1;
      round(rock ? slate : oak,x,.31,dz,.15,.24,.69,6);
      round(rock ? stone : brass,x,.64,dz,.22,.22,.139,6);
      jewel(gold,x,.818,dz,.15,.19);
    }
  }
  const flag = pennant(site.id);
  flag.mesh.position.set(0,3.05,z);
  const base = ring(r,.171,.086), arc = ring(r-.2,.21,.096);
  group.add(finish(), flag.mesh, base, arc);
  group.position.set(site.x,map.groundY(site.x,site.z),site.z);
  return { group, flag, base, arc };
}

function rails(map) {
  const { box, round, finish } = sculpt();
  for (const sign of [-1,1]) {
    for (const side of [-1,1]) {
      for (let i=0;i<=7;i++) {
        const x = 40 + side*(23+i*1.16), z = 40.5+sign*(6.12+.14*i);
        const y = map.groundY(x,z);
        round(oak,x,y+.36,z,.075,.125,.79,5);
        if (i<7) for (const h of [.23,.56]) box(0x966438,x+side*.58,y+h,z+sign*.07,1.25,.105,.085,0,-side*sign*.12);
      }
    }
  }
  return finish();
}

export function syncBriarford(app, t) {
  const { sites } = app.game.conquest, team = app.myPlayer >> 1;
  if (!app.fieldArt) {
    const root = new THREE.Group(), posts = sites.map(site => makeStandard(site, app.map));
    root.add(courtyards(app.map), bannerCourts(app.map, sites), rails(app.map), briarfordPaths(app.map), ...posts.map(post => post.group));
    app.scene.add(root);
    app.fieldArt = {root, posts};
  }
  syncKeepCircle(app, t);
  markRecall(app);
  for (const site of sites) {
    const { flag, base, arc } = app.fieldArt.posts[site.id];
    const color = bannerInk(site.owner, team);
    flag.update(site.owner == null ? null : site.owner !== team, t, app.motionPreference.matches);
    flag.mesh.position.y = 3.05 - (app.motionPreference.matches ? 0 : 1.23 * site.progress / CAPTURE_SECONDS);
    base.material.color.setHex(color);
    base.material.opacity = !site.contested || app.motionPreference.matches ? .85 : .72+.265*Math.sin(6*t);
    arc.visible = site.progress > 0;
    if (arc.visible) {
      arc.material.color.setHex(bannerInk(site.claimant, team));
      arc.geometry.setDrawRange(0, 6*Math.ceil(96*site.progress/CAPTURE_SECONDS));
    }
    syncPostUpgrade(app.fieldArt.posts[site.id], site, team, t, app.motionPreference.matches);
  }
}

// Reuse these meshes on the next purchase. The field owns their lifetime.
function movingStandard(foe) {
  const { box, jewel, finish } = sculpt(), [cloth, shade, light] = livery(foe);
  box(oak,0,1.46,0,.085,2.76,.085);
  box(gold,0,2.77,0,1.45,.08,.09);
  jewel(light,0,2.96,0,.17,.25);
  box(shade,0,2.23,0,1.11,1.05,.08);
  box(cloth,0,2.38,0,.94,.78,.1);
  for (const dir of [-1,1]) {
    box(gold,dir*.265,1.92,0,.64,.09,.11,0,0,-dir*.52);
    box(gold,dir*.52,2.36,0,.05,.78,.12);
  }
  jewel(ivory,0,2.4,0,.23,.31);
  const pole = finish(), group = new THREE.Group();
  const aura = ring(ARMOR_DISTANCE,.11,.11), range = ring(ESCORT_DISTANCE,.055,.09);
  range.material.color.setHex(0xffda80);
  range.material.opacity = .48;
  aura.material.color.setHex(light);
  group.add(pole, aura, range);
  return {group, pole, aura, range};
}

export function showStandards(app, canSee) {
  const {game,fieldArt:field,map} = app, team = app.myPlayer >> 1;
  const flags = field.flags ??= new Map();
  for (const flag of flags.values()) flag.group.visible = false;
  if (game.over) return;
  for (const wave of game.conquest.orders?.waves || []) {
    if (game.time >= wave.until) continue;
    const bearer = game.units.find(u => u.id === wave.ids[0] && !u.dead);
    const foe = wave.side !== team;
    if (!bearer || (foe && !canSee(bearer))) continue;
    // The cooldown starts at purchase. A held wave can still be bearing
    // a standard when the same commander sends the next one.
    const slot = flags.get(wave.seat)?.group.visible ? wave.seat + game.heroes.length : wave.seat;
    let flag = flags.get(slot);
    if (!flag) {
      flag = movingStandard(foe);
      flags.set(slot, flag);
      field.root.add(flag.group);
    }
    const {group, pole, aura, range} = flag;
    group.visible = true;
    group.position.set(bearer.x,map.groundY(bearer.x,bearer.z),bearer.z);
    pole.rotation.y = Math.atan2(app.camera.position.x - bearer.x,app.camera.position.z - bearer.z);
    aura.visible = wave.escorted;
    range.visible = !foe && !wave.escorted;
  }
}

// The canvas owns all gestures, including casts through a nameplate.
// For unit picks only, use the actual shifted label and health strip as
// an unambiguous way to reach a rival inside a crowded fight. This runs
// after the canvas hit test, without measuring labels for layout.
export function rivalTagAt(app, {clientX:x, clientY:y}) {
  const tags = app.fieldArt?.tags;
  if (!app.game.conquest || !tags) return null;
  for (let i=0; i<tags.length; i++) {
    const {tag,ally} = tags[i];
    if (ally || tag.hidden) continue;
    const box = tag.getBoundingClientRect();
    if (x >= box.left && x < box.right && y >= box.top && y < box.bottom) return app.game.heroes[i];
  }
  return null;
}

export function markRivalTag(app, target) {
  app.fieldArt?.tags?.forEach(({tag,ally}, i) => {
    if (!ally) tag.classList.toggle('targetable', target === app.game.heroes[i]);
  });
}

// Short, screen-space tags live just above each visible hero.
export function heroTags(app, canSee) {
  const field = app.fieldArt;
  if (!field) return;
  const { game, camera, map } = app;
  groundContact(app, canSee);
  showStandards(app, canSee);
  if (!field.tags) {
    field.point = new THREE.Vector3();
    field.tags = game.heroes.map((hero, seat) => {
      const tag = document.createElement('div');
      const watching = app.replay || app.mpRole === 'spectator';
      const mine = seat === app.myPlayer && !watching;
      const side = game.castleRelations.sides[seat];
      const ally = side === (app.myPlayer >> 1);
      const prefix = watching ? SIDE_NAMES[side][0] + ' ' : ally ? '+ ' : '× ';
      tag.className = 'hero-standard ' + (mine ? 'self' : ally ? 'ally' : 'enemy');
      tag.setAttribute('aria-hidden','true');
      const label = document.createElement('span'), health = document.createElement('i');
      const status = document.createElement('small');
      status.hidden = true;
      tag.append(status,label,health);
      const timing = mine ? document.createElement('b') : null;
      if (timing) tag.append(timing);
      app.ui.root.append(tag);
      return { tag, label, health, status, timing, mine, ally, prefix };
    });
  }
  app._hudInsets?.();
  const labels = [];
  for (const [index, hero] of game.heroes.entries()) {
    const { tag, label, health, status, timing, mine, ally, prefix } = field.tags[index];
    if (hero.dead || game.over || (!ally && !canSee(hero))) { tag.hidden = true; continue; }
    const ndc = field.point.set(hero.x, map.groundY(hero.x,hero.z)+app._lift(hero)+3.46,hero.z).project(camera);
    if (Math.max(Math.abs(ndc.x), Math.abs(ndc.y), Math.abs(ndc.z)) > 1) { tag.hidden = true; continue; }
    const x = Math.round((1+ndc.x)*innerWidth/2);
    const y = Math.round((1-ndc.y)*innerHeight/2);
    ndc.set(hero.x, map.groundY(hero.x,hero.z) + app._lift(hero), hero.z).project(camera);
    const foot = Math.round((1-ndc.y)*innerHeight/2);
    // A small screen can put the head under a call and the feet
    // under the minimap. Don't float a name over an unrelated hero.
    const covered = py => app._hudInsetsCache?.labels?.some(box =>
      x >= box.left && x <= box.right && py >= box.top && py < box.bottom);
    if (!mine && covered(y) && covered((y+foot)/2) && covered(foot)) {
      tag.hidden = true;
      continue;
    }
    const condition = fieldCondition(hero, game.heroes, game.time, app.myHero());
    if (condition !== status.textContent) {
      status.textContent = condition;
      status.hidden = !condition;
      status.classList.toggle('control', /^(Stun|Taunt|Root|Freeze)/.test(condition));
    }
    const title = (mine ? 'YOU' : prefix + hero.def.name.split(' ')[0]) + ' · ' + hero.level;
    const large = app._hudInsetsCache?.large;
    const half = large ? Math.max(36, title.length * 3.5) : Math.max(34, title.length * 3);
    const radius = Math.max(12, Math.round((foot - y) * .36));
    if (timing) {
      const cue = releaseCue(hero);
      if (cue) {
        if (timing.dataset.phase !== cue.phase) timing.dataset.phase = cue.phase;
        timing.style.transform = 'scaleX(' + Math.max(.08, Math.min(1, cue.progress)) + ')';
      } else if (timing.dataset.phase) delete timing.dataset.phase;
    }
    const height = (condition ? 40 : 24) + (mine ? 4 : 0) + (large ? 3 : 0);
    labels.push({ tag, mine, x, y, foot, half, radius, height });
    tag.hidden = false;
    if (title !== label.textContent) label.textContent = title;
    health.style.transform = 'scaleX(' + Math.max(0,hero.hp/hero.maxHp) + ')';
  }
  labels.sort((a, b) => Number(b.mine) - Number(a.mine));
  placeHeroLabels(labels, innerWidth, app._hudInsetsCache?.labels);
  for (const { tag, px, py, x, foot, height } of labels) {
    tag.style.transform = 'translate(' + px + 'px,' + py + 'px) translate(-50%,-100%)';
    if (py >= foot + height - 3 && Math.abs(px - x) < 30) tag.dataset.side = 'below';
    else if (Math.abs(px - x) >= 24) tag.dataset.side = px > x ? 'right' : 'left';
    else if (tag.dataset.side) delete tag.dataset.side;
  }
}
