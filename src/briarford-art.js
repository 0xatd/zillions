import * as THREE from 'three';
import { captains } from './captains/roster.js';
import { pennant } from './briarford-pennant.js';
import { syncKeepCircle } from './keep-circle.js';
import { bannerCourts } from './briarford-courts.js';
import { courtyards, groundContact } from './briarford-ground.js';
import { placeHeroLabels } from './hero-labels.js';
import { fieldCondition } from './field-combat-art.js';
import { bannerInk } from './conquest-hud.js';
import { battleRole, SIDE_NAMES } from './briarford.js';
import { ARMOR_DISTANCE, ESCORT_DISTANCE } from './field-orders.js';
import { CAPTURE_SECONDS } from './conquest.js';

const gold = 0xffc750, brass = 0xb37736, slate = 0x243243, oak = 0x73442e;
const ivory = 0xeee1b5, stone = 0xb8aa96, silver = 0xb9d1d4, black = 0x111725;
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

export function briarfordBuilding(b, foe) {
  const { box, round, jewel, finish } = sculpt(), [cloth,roof,rune] = livery(foe);
  function turret(x, z, w, h, spire) {
    round(slate,x,.18,z,w*1.1,w*1.23,.36);
    round(stone,x,h/2,z,w*.88,w,h);
    round(ivory,x,h-.25,z,w*1.18,w*.9,.42);
    round(roof,x,h-.04,z,w*1.2,w*1.2,.19);
    for (let j = 0; j < 8; j++) {
      const a = j*Math.PI/4;
      const sx = Math.sin(a), sz = Math.cos(a);
      box(ivory,x+w*sx,h+.2,z+w*sz,w*.46,.46,w*.32,0,a);
      box(slate,x+.85*w*sx,h-.97,z+.85*w*sz,w*.24,.52,.08,0,a);
      box(0xffc761,x+.87*w*sx,h-.91,z+.87*w*sz,w*.12,.27,.09,0,a);
    }
    if (spire) {
      round(roof,x,h+.46,z,w*.63,w*1.09,.98);
      round(cloth,x,h+1.2,z,.04,w*.8,1.2);
      jewel(gold,x,h+1.9,z,.14,.34);
    } else {
      round(gold,x,h+.11,z,w*.76,w*.8,.16);
      jewel(rune,x,h+.62,z,.47,.74);
    }
  }
  if (b.kind === 'hq') {
    box(slate,0,.22,0,5.3,.48,5.3);
    box(stone,0,1.35,0,4.75,2.68,4.72);
    box(ivory,0,2.64,0,4.85,.26,4.84);
    box(roof,0,2.85,0,4.78,.14,4.78);
    for (const i of [-1,1]) {
      for (const j of [-1,1]) turret(i*2, j*2,.74, j<0 ? 4.35 : 3.15,true);
      for (let j=-2; j<=2; j++) {
        box(ivory,j*.59,3,i*2.26,.34,.48,.35);
        box(ivory,i*2.26,3,j*.59,.35,.48,.34);
      }
      box(slate,i*2.39,1.07,0,.1,2,1.68);
      box(oak,i*2.45,1,0,.08,1.85,1.4);
      for (const j of [-1,1]) box(gold,i*2.51,.97,j*.22,.07,.2,.13);
      box(cloth,i,1.88,2.42,.55,1.18,.05);
      jewel(gold,i,1.86,2.49,.18,.31);
    }
    box(slate,0,1.1,2.4,1.25,2.14,.16);
    box(oak,0,1,2.51,1.04,1.98,.1);
    for (let j=-2; j<=2; j++) box(brass,j*.21,1,2.58,.054,1.99,.07);
    turret(0,-.42,1.38,4.9,true);
    round(gold,0,7.31,-.42,.044,.066,1.58);
    box(cloth,.72,7.65,-.42,1.4,.75,.08);
    jewel(gold,.62,7.65,-.35,.22,.3);
  } else if (b.kind === 'tower') {
    turret(0,0,1,2.72,false);
    box(cloth,0,1.47,.96,.57,1.46,.05);
    jewel(gold,0,1.5,1,.23,.38);
  } else {
    box(oak,0,.2,0,2.42,.4,2.32);
    box(ivory,0,.87,0,2.23,1.39,2.05);
    for (const i of [-1,1]) {
      for (const j of [-1,1]) box(oak,i*1.02,.89,j*.99,.22,1.5,.2);
      box(roof,i*.64,1.91,0,1.7,.34,2.56,0,0,-i*.6);
      box(cloth,i*.64,1.98,0,1.8,.32,1.73,0,0,-i*.6);
      box(oak,i*1.15,1.23,0,.16,.15,2.23);
      box(slate,i*1.12,.85,0,.08,.55,.64);
      box(gold,i*1.18,.85,0,.04,.36,.41);
    }
    box(gold,0,2.5,0,.17,.17,2.55);
    box(slate,0,.74,1.07,.82,1.45,.09);
    box(oak,0,1.57,1.14,2.33,.16,.13);
    if (b.plotTier > 1) turret(.95,-.72,.55,2.3,true);
  }
  return finish();
}

// Small details disappear first at low quality. Give the moving hands
// distinct profiles as well as color, baked into the two existing arms.
function fieldRelic(hand, key, cloth, glow) {
  const { round, box, jewel } = hand;
  round(oak,0,-.16,.36,.055,.055,1.65,6);
  round(gold,0,.51,.36,.126,.08,.17,6);
  switch (key) {
    case 'draco':
      box(gold,.14,.72,.36,.72,.07,.08);
      box(cloth,.26,.41,.36,.42,.57,.081);
      box(gold,.26,.22,.36,.44,.067,.087);
      jewel(glow,0,.86,.36,.153);
      break;
    case 'nightshed':
      for (const sign of [-1,1]) box(0xa4f78d,sign*.14,.69,.36,.094,.456,.089,0,0,-sign*.58);
      jewel(0x4df8c2,0,.857,.36,.161,.29);
      break;
    case 'lina':
      round(gold,0,.58,.36,.225,.08,.179,7);
      jewel(0xff7320,0,.813,.36,.216,.417);
      jewel(0xffed95,.04,.752,.531,.117,.235);
      break;
    case 'aaron':
      for (let i=0; i<3; i++) box(gold,0,.78,.36,.099,.657,.089,0,0,i*Math.PI/3);
      jewel(ivory,0,.78,.36,.19);
      break;
    default:
      round(gold,0,.615,.36,.236,.1,.14);
      jewel(0xc392ff,0,.867,.36,.237,.288);
      round(ivory,0,.866,.36,.25,.25,.049);
  }
}

function heavyHands(hand, key, left, cloth, trim, glow) {
  const { round, box, jewel } = hand;
  if (key === 'scott') {
    box(slate,0,-.295,.398,.43,.468,.59);
    for (const z of [.23,.56]) box(brass,0,-.29,z,.482,.516,.123);
    box(glow,0,-.28,.712,.241,.256,.073);
  } else if (key === 'john') {
    const size = left ? .158 : .264;
    round(oak,0,-.207,.455,size,size,size*2.95);
    for (const sign of [-1,1]) round(gold,0,-.207+sign*size,.455,size+.02,size+.02,.078);
    if (left) jewel(ivory,0,.01,.455,.177,.09);
  } else if (key === 'axe') {
    if (left) return;
    round(oak,0,-.077,.37,.062,.063,1.32,5);
    for (const sign of [-1,1]) {
      box(slate,sign*.17,.371,.37,.32,.225,.16,0,0,sign*.25);
      box(silver,sign*.302,.411,.37,.167,.471,.106,0,0,-sign*.23);
    }
    jewel(gold,0,.41,.46,.117);
  } else if (left) {
    const size = key==='turtle' ? 1.39 : 1;
    box(trim,-.04,-.3,.43,.57*size,.77*size,.15);
    box(cloth,-.04,-.3,.53,.44*size,.64*size,.06);
    if (key==='turtle') {
      for (const side of [-1,1]) box(gold,-.04+side*.318,-.3,.55,.06,1,.058);
    }
    jewel(gold,-.04,-.3,.6,.16*size,.25*size);
  } else {
    box(gold,0,-.2,.41,.46,.09,.14);
    jewel(silver,0,.18,.52,.136,key==='sven' ? .77 : .57);
    if (key==='sven') jewel(glow,0,.18,.648,.06,.64);
  }
}

export function briarfordUnit(u, foe) {
  if (u.hero && Object.hasOwn(captains, u.key)) return captains[u.key](foe);
  const node = new THREE.Group(), limbs = {};
  const [cloth, trim, glow] = livery(foe);
  const hero = !!u.hero;
  const tile = hero ? battleRole(u.key).tile : 2;
  const heavy = tile === 2, mage = tile === 1, marshal = tile === 3;
  const { box, round, jewel, finish } = sculpt();
  // Boots pivot at the hip. The cloak and pauldrons follow the torso.
  for (const s of [-1,1]) {
    const foot = sculpt(), hand = sculpt();
    foot.box(slate,0,-.17,0,.23,.36,.23);
    foot.box(oak,0,-.39,.04,.24,.23,.34);
    foot.box(hero ? gold : silver,0,-.29,0,.26,.075,.27);
    hand.box(trim,0,-.13,.075,.21,.45,.22,-.4);
    hand.box(brass,0,-.26,.16,.25,.15,.28,-.4);
    hand.box(slate,0,-.34,.25,.21,.16,.22);
    hand.round(heavy ? silver : cloth,0,-.017,0,.15,.23,.24,6);
    hand.round(hero ? gold : stone,0,-.124,0,.24,.24,.055,6);
    if (heavy) heavyHands(hand, hero ? u.key : null, s < 0, cloth, trim, glow);
    else if (s > 0) {
      if (mage || marshal) fieldRelic(hand,u.key,cloth,glow);
      else {
        const color = u.key==='danny' ? 0xb6b1ef : u.key==='tynor' ? 0x83e1c0 : gold;
        for (const i of [-1,1]) hand.box(color,i*.12,-.31+i*.348,.47,.09,.85,.13,-i*.51,0,-.29);
        hand.box(ivory,0,-.31,.254,.024,1.42,.024,0,0,-.29);
      }
    }
    const arm = hand.finish(), leg = foot.finish(), suffix = s < 0 ? 'L' : 'R';
    arm.position.set(s*(heavy ? .46 : .4),1.13,0);
    leg.position.set(s*.16,.51,0);
    node.add(arm,leg);
    limbs['arm'+suffix] = arm;
    limbs['leg'+suffix] = leg;
  }
  round(trim,0,.59,0,.28,.4,.36);
  round(heavy ? silver : cloth,0,.93,0,.446,.327,.53,6);
  round(brass,0,.75,0,.377,.354,.108);
  box(cloth,0,.87,-.375,.78,1.14,.16,.31);
  box(gold,0,.34,-.546,.81,.073,.17,.31);
  if (hero) jewel(gold,0,.92,-.49,.158,.272);
  round(hero ? gold : trim,0,1.2,0,.37,.41,.125);
  jewel(glow,0,1.12,.385,.119,.145);
  round(black,0,1.458,.06,.29,.233,.39);
  for (const sign of [-1,1]) box(glow,sign*.116,1.45,.31,.121,.055,.05,0,0,sign*.14);
  if (heavy) {
    round(silver,0,1.66,0,.165,.36,.346);
    round(hero ? gold : cloth,0,1.528,0,.35,.375,.074);
    box(silver,0,1.43,.343,.055,.21,.04);
    if (u.key === 'john') {
      round(oak,0,1.697,0,.511,.515,.084,9);
      round(trim,0,1.816,0,.212,.343,.21,9);
      jewel(oak,0,1.234,.361,.23,.344);
    } else if (u.key === 'axe') {
      round(0x672c23,0,1.78,-.033,.22,.36,.301);
      jewel(0xb74d29,0,1.228,.314,.254,.352);
    } else if (u.key === 'scott') {
      box(brass,0,1.721,0,.625,.38,.671);
      box(slate,0,1.867,0,.676,.135,.69);
      box(glow,0,1.941,0,.344,.039,.38);
    } else if (hero) box(cloth,0,1.903,-.126,.123,.294,.626,-.25);
  } else if (marshal) {
    round(ivory,0,1.64,-.085,.208,.341,.321);
    jewel(ivory,0,1.27,.29,.216,.34);
    for (let i=-1; i<=1; i++) jewel(gold,i*.244,1.72,.202,.095,.218);
  } else {
    round(trim,0,1.444,-.11,.37,.414,.498);
    round(u.key === 'danny' ? 0x4c3b70 : cloth,0,1.769,0,.07,.446,.409);
    if (u.key === 'lina') {
      round(gold,0,1.656,0,.432,.422,.128);
      jewel(0xff883d,0,1.968,-.151,.366,.47);
    } else if (u.key === 'nightshed') {
      jewel(0x91e585,0,1.894,-.134,.184,.362);
      jewel(gold,0,1.625,.376,.103,.162);
    } else if (mage) {
      round(brass,0,1.617,0,.62,.61,.08);
      round(trim,0,1.939,0,.055,.443,.64);
      jewel(glow,0,2.29,0,.1);
    } else {
      for (let i=0; i<3; i++) box(ivory,-.349+i*.085,1.33,-.38,.046,.918,.046,0,0,.399);
    }
  }
  // The crown and shoulders remain visible at the game's overhead angle.
  // Bake individual silhouettes into the torso, preserving the four role
  // families and team cloth without adding materials or draw calls.
  if (hero) {
    const crest = (color, x, y, z, w, h, tilt) => box(color,x,y,z,w,h,.134,0,0,tilt);
    for (const side of [-1,1]) {
      switch (u.key) {
        case 'turtle':
          box(brass,side*.27,1.06,-.49,.28,.97,.22,.3,0,side*.28);
          round(silver,side*.39,1.74,-.13,.035,.126,.45,5);
          break;
        case 'axe':
          crest(ivory,side*.46,1.75,0,.19,.62,-side*.9);
          crest(ivory,side*.67,2,.01,.116,.35,side*.19);
          break;
        case 'sven':
          for (let j=0;j<3;j++) crest(gold,side*(.37+j*.083),1.61+j*.16,-.08,.127,.47,-side*.93);
          break;
        case 'scott':
          box(brass,side*.46,1.22,0,.39,.32,.68);
          box(glow,side*.46,1.394,0,.234,.044,.39);
          break;
        case 'john':
          round(oak,side*.34,.775,-.56,.191,.191,.66,7);
          for (const h of [.596,.958]) round(brass,side*.34,h,-.56,.21,.21,.07,7);
          break;
        case 'nightshed':
          for (let j=0;j<3;j++) jewel(0xa4f78d,side*(.29+.135*j),1.66-j*.15,-.22,.151,.417);
          break;
        case 'lina':
          jewel(0xff9736,.43*side,1.82,-.1,.17,.44);
          jewel(0xffde58,.43*side,2.08,-.1,.085,.253);
          break;
        case 'tiger':
          jewel(0xc58dff,side*.545,1.27,.064,.217,.318);
          break;
        case 'aaron':
          for (let j=0;j<4;j++) crest(ivory,side*(.325+j*.14),1.3+j*.127,-.39,.177,.72,-side*.748);
          break;
        case 'tynor':
          jewel(0x83e1c0,side*.276,1.83,-.1,.152,.409);
          break;
        case 'danny':
          crest(0xb6b1ef,side*.45,1.41,-.367,.115,.882,-side*.639);
          break;
      }
    }
    if (u.key === 'alexander') {
      round(oak,0,1.672,0,.678,.693,.096,10);
      round(trim,0,1.856,0,.325,.409,.339,8);
      crest(ivory,.448,1.96,.099,.125,.72,-.65);
    }
    if (u.key === 'draco') jewel(gold,0,1.86,-.01,.172,.36);
    if (u.key === 'sniper') crest(0x9ac977,-.287,1.864,-.168,.14,.693,.73);
  }
  node.add(finish());
  node.scale.setScalar(hero ? 1.09 : .634);
  return { node, limbs, kind: 'briarford' };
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
    const corner = j%4===1 || j%4===2;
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

function verge(map) {
  const { box, round, jewel, finish } = sculpt();
  for (const sign of [-1,1]) {
    for (const side of [-1,1]) {
      for (let i=0;i<=7;i++) {
        const x = 40 + side*(23+i*1.16), z = 40.5+sign*(6.12+.14*i);
        const y = map.groundY(x,z);
        round(oak,x,y+.36,z,.075,.125,.79,5);
        if (i<7) for (const h of [.23,.56]) box(0x966438,x+side*.58,y+h,z+sign*.07,1.25,.105,.085,0,-side*sign*.12);
      }
      for (let i=0;i<28;i++) {
        const x = 40 + side*(6+i*.905);
        const z = 40.5 + sign*(3.54+.92*Math.sin(i*.72)+.38*Math.cos(i*2));
        const y = map.groundY(x,z);
        if (i%3===1) {
          for (const j of [-1,0,1]) {
            jewel(0x579140,x+j*.16,y+.124,z+.21*j,.14,.25);
            jewel(sign<0 ? 0xeca3c0 : 0xffdc6c,x+j*.16,y+.367,z+.21*j,.092);
          }
        } else jewel(i%2 ? 0x999581 : 0xc7b699,x,y,z,.15+.14*Math.sin(i*3.5),.22);
      }
      for (let i=0;i<52;i++) {
        const x = 40 + side*(5.8+i*.357);
        const z = 40.5 + sign*(.968+.287*Math.sin(i*2+side));
        box(i%3 ? 0xba9471 : 0xd8b991,x,map.groundY(x,z)+.014,z,.342,.043,.37,0,Math.sin(i)*.162);
      }
    }
  }
  return finish();
}

export function syncBriarford(app, t) {
  const { sites } = app.game.conquest, team = app.myPlayer >> 1;
  if (!app.fieldArt) {
    const root = new THREE.Group(), posts = sites.map(site => makeStandard(site, app.map));
    root.add(courtyards(app.map), bannerCourts(app.map, sites), verge(app.map), ...posts.map(post => post.group));
    app.scene.add(root);
    app.fieldArt = {root, posts};
  }
  syncKeepCircle(app, t);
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

// Short, screen-space tags live just above each visible hero. Keep these
// separate from hit testing and drop them with the battlefield on restart.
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
      app.ui.root.append(tag);
      return { tag, label, health, status, mine, ally, prefix };
    });
  }
  app._hudInsets?.();
  const labels = [];
  for (const [index, hero] of game.heroes.entries()) {
    const { tag, label, health, status, mine, ally, prefix } = field.tags[index];
    if (hero.dead || game.over || (!ally && !canSee(hero))) { tag.hidden = true; continue; }
    const ndc = field.point.set(hero.x, map.groundY(hero.x,hero.z)+app._lift(hero)+3.46,hero.z).project(camera);
    if (Math.max(Math.abs(ndc.x), Math.abs(ndc.y), Math.abs(ndc.z)) > 1) { tag.hidden = true; continue; }
    const x = Math.round((1+ndc.x)*innerWidth/2);
    const y = Math.round((1-ndc.y)*innerHeight/2);
    ndc.set(hero.x, map.groundY(hero.x,hero.z) + app._lift(hero), hero.z).project(camera);
    const foot = Math.round((1-ndc.y)*innerHeight/2);
    if (!mine && app._hudInsetsCache?.labels?.some(box =>
      x >= box.left && x <= box.right && y >= box.top && foot < box.bottom)) {
      tag.hidden = true;
      continue;
    }
    const condition = fieldCondition(hero, game.heroes, game.time, app.myHero());
    if (condition !== status.textContent) {
      status.textContent = condition;
      status.hidden = !condition;
      status.classList.toggle('control', /^(Stun|Taunt|Root)/.test(condition));
    }
    const title = (mine ? 'YOU' : prefix + hero.def.name.split(' ')[0]) + ' · ' + hero.level;
    const half = Math.max(34, title.length * 3);
    const radius = Math.max(12, Math.round((foot - y) * .36));
    labels.push({ tag, mine, x, y, foot, half, radius, height:condition ? 40 : 24 });
    tag.classList.toggle('targetable', app._hoverRival === hero.id);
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
