import * as THREE from 'three';
import { Masonry } from './briarford-stone.js';
import { TAU } from './captains/sculpt.js';
import { securePost } from './outposts.js';
import { dressObject } from './presentation.js';

const gold = 0xe6a54d, rim = 0xffebae, wood = 0x803f27, ebony = 0x271e2a;
const cloth = foe => foe ? 0xbe2946 : 0x007579;
const trim = foe => foe ? 0xff7655 : 0x36e3cc;
const flat = {flat:true};

// A field pavilion with a divided canvas entrance. The front flap is
// cut away, keeping the dark arch visible from the normal play camera.
function pavilion(a, foe) {
  const color = cloth(foe);
  a.stack(wood, [[.1,.76],[.27,.7,.7,0,0,gold],[.88,.6,.6,0,0,color]], 10, flat);
  a.stack(gold, [[.78,.69],[.91,.76,.76,0,0,rim],[.99,.73,.73,0,0,gold],
    [1.15,.57,.57,0,0,color],[1.63,.24,.24,0,0,rim],[1.77,.09,.09,0,0,gold]], 10, flat);
  for (let i=0; i<10; i++) {
    const angle = i * TAU / 10;
    const at = (radius,y,r) => [radius*Math.sin(angle),y,radius*Math.cos(angle),r];
    a.tube(rim, [at(.76,.94,.023),at(.58,1.16,.024),at(.1,1.77,.018)], 4);
    if (i>0) a.tube(wood, [at(.8,.11,.048),at(.68,.87,.033)], 5);
  }
  a.facet(ebony, [[-.29,.19,.73],[.29,.19,.73],[.16,.83,.675],[-.16,.83,.675]],[0,.52,.74]);
  for(const side of [-1,1]) {
    a.facet(gold, [[0,.99,.77],[side*.39,.94,.67],[side*.36,.5,.69],[side*.21,.6,.736]],
      [side*.2,.78,.8,rim]);
    a.block(wood,.39*side,.19,.59,.21,.26,.28,side*.24);
    a.block(gold,.39*side,.37,.59,.18,.06,.24,side*.24);
  }
  a.tube(gold, [[0,1.59,0,.052],[0,2.2,0,.037]], 6);
  a.facet(trim(foe), [[0,2.18,0],[.68,2.05,0],[.57,1.94,-.07],[.63,1.82,0],[0,1.91,0]],[.31,2.06,.09,rim]);
}

function fountain(a, foe) {
  const blue=0x277ca5, foam=0xb0fffa;
  a.stack(0x516284,[[.16,.57],[.43,.33],[.52,.46,.46,0,0,cloth(foe)],
    [.67,.79,.79,0,0,trim(foe)],[.8,.82,.82,0,0,gold],[.85,.72,.72,0,0,rim],
    [.76,.62,.62,0,0,blue],[.8,.17,.17,0,0,foam]],12,flat);
  for(let j=0;j<6;j++) {
    const angle = (j+.5)*TAU/6;
    const bezier = (d,y,w,c=blue) => [d*Math.sin(angle),y,d*Math.cos(angle),w,w,c];
    a.tube(blue,[bezier(.1,.75,.088),bezier(.26,1.15,.065,foam),bezier(.46,1.22,.05,foam),
      bezier(.58,1.07,.04,0x39dae8),bezier(.62,.8,.026,foam)],5);
    a.tube(gold,[bezier(.55,.22,.12),bezier(.69,.53,.066,rim),bezier(.8,.65,.078)],5,flat);
  }
  a.stack(blue, [[.78,.2],[1.1,.11,.11,0,0,foam],[1.3,.068]],8,flat);
}

function model(kind, foe, id) {
  const a = new Masonry();
  a.stack(ebony, [[-.2,.9],[.08,.89,.89,0,0,0x645970],[.21,.8,.8,0,0,0xdec396]],12,flat);
  if (kind === 'camp') pavilion(a, foe);
  else fountain(a, foe);
  const prop = a.mesh('post-' + kind);
  // A flat grassy bank clear of the causeway, approach lanes and ring.
  prop.position.set(-5.16,0,id === 1 ? -3.62 : 3.62);
  if (kind === 'spring') {
    const stone = new THREE.Mesh(new THREE.OctahedronGeometry(.27),
      new THREE.MeshStandardMaterial({color:0xbcfffb, emissive:0x1ad8ec, roughness:.21}));
    stone.name = 'spring-crystal';
    stone.scale.y=1.57;
    stone.raycast = () => {};
    prop.add(stone);
  }
  return prop;
}

// Buildings and ownership are public, but combatants and the result of
// each healing pulse need no extra world markers through fog. Reuse meshes
// across changes of ownership. The field root disposes of them on teardown.
export function syncPostUpgrade(view, site, team, t, still, pbr = false) {
  const kind = site.outpost?.kind;
  const foe = site.owner !== team;
  const key = kind && kind + (foe ? '-rival' : '-ally');
  if (view.structure !== key) {
    if (view.structure) view.structures.get(view.structure).visible = false;
    view.structure = key;
    if (!kind) return;
    view.structures ??= new Map();
    if (!view.structures.has(key)) {
      const prop = model(kind, foe, site.id);
      // Purchases arrive after the initial scenery pass. Reuse the same
      // stone finish already compiled for this quality tier.
      if (pbr) dressObject(prop, true);
      view.group.add(prop);
      view.structures.set(key,prop);
    }
    view.structures.get(key).visible = true;
  }
  if (kind !== 'spring') return;
  const gem = view.structures.get(key).children[0];
  const live = securePost(site);
  gem.material.emissiveIntensity = live ? .87 : .05;
  gem.position.y = 1.7 + (still || !live ? 0 : Math.sin(t * 2.7) * .1);
  gem.rotation.y = still ? 0 : t * .96;
}
