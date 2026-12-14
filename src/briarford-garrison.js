import { TAU, shade, sides } from './captains/sculpt.js';
import {
  Stonework, ash, brass, cut, earth, facing, flat, gold,
  granite, house, iron, oak, stone, sun, white,
} from './briarford-heraldry.js';
import { keep } from './briarford-keep.js';
import { protectSight } from './briarford-clearance.js';

function beacon(paint) {
  const a=new Stonework();
  const {rune,glint,shadow}=paint;
  // The crystal and its two prongs are one pivot. The existing tower
  // cue turns this toward its target and drives the recoil on a shot.
  a.stack(rune,[[2.74,.086,.075,0,0,shadow],[3.147,.326,.33,0,0,rune],
    [3.39,.341,.36,.03,0,shade(rune,1.6)],[4.06,.014,.019,.177,0,glint]],7,flat);
  for(const s of sides) {
    a.tube(brass,[[s*.14,2.75,-.14,.118,.113,iron],[s*.43,3.03,-.18,.093,.134,gold],
      [s*.507,3.32,-.203,.076,.126,brass],[s*.42,3.663,-.112,.013,.017,white]],5,flat);
    a.tube(rune,[[s*.46,3.073,-.048,.052],[s*.53,3.335,-.128,.032,.042,glint]],4);
  }
  const head=a.finish('briarford-crystal');
  head.material.emissive.setHex(rune);
  head.material.emissiveIntensity=.15;
  return head;
}

function tower(paint) {
  const a=new Stonework();
  a.drum(0,0,[
    [-.071,.967,iron],[.12,.967,granite],[.239,.928,stone],[.3,.9,cut],[.495,.797,stone],
    [.58,.79,sun],[.68,.757,granite],[.73,.748,stone],[1.868,.667,cut],
    [1.927,.73,brass],[1.99,.727,gold],[2.04,.724,granite],[2.31,.951,stone],
    [2.412,.939,sun],[2.47,.9,paint.slate],[2.526,.944,cut],[2.554,.932,stone],
  ]);
  for(const j of [-2,-1,1,2]) a.window(facing(0,0,j*TAU/8,.72),.93,.257,.743);
  a.banner(facing(0,0,0,.735),2.105,.739,1.44,paint);
  for(let j=0;j<8;j++) {
    const t=j*TAU/8;
    const x=.813*Math.sin(t),z=.813*Math.cos(t);
    const high=j%2===1;
    a.block(high?cut:stone,x,2.516,z,.371,high ? .476 : .316,.281,-t,.061);
    if(high) a.block(gold,x,2.941,z,.362,.102,.278,-t,.027);
  }
  a.drum(0,0,[[2.522,.687,granite],[2.61,.61,iron],[2.721,.489,paint.shadow],
    [2.763,.502,gold],[2.858,.45,iron],[2.91,.415,paint.rune]]);
  const mesh=a.finish('briarford-ward');
  const head=beacon(paint);
  mesh.add(head);
  if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) mesh.userData.head=head;
  return mesh;
}

// A pitched timber lodge with a dyed canvas awning. An upgraded lodge
// gains a stone gallery, brass roof straps and a raised bell turret.
function lodge(paint,upgraded) {
  const a=new Stonework(), lift=upgraded ? .29 : 0;
  a.course(0,0,.925,.93,.089,[[-.085,0,granite],[.168,0,stone],[.261,-.03,cut],
    [.33+lift,-.119,upgraded?granite:oak],[.452+lift,-.121,upgraded?cut:ash],
    [1.2+lift,-.136,cut],[1.29+lift,-.078,oak]]);
  const ridge=2.244+lift;
  for(const s of sides) {
    for(const v of sides) {
      a.block(oak,s*.786,.17,v*.78,.17,1.257+lift,.163,0,.026);
      a.block(ash,s*.786,.28+lift,v*.78,.218,.119,.209);
    }
    const side=facing(0,0,s*Math.PI/2,.789);
    for(const v of sides) a.window((u,y,d,c)=>side(u+.329*v,y,d,c),.55+lift,.316,.57);
    a.block(ash,.82*s,1.215+lift,0,.17,.176,1.882);
    // Ribbed canvas with a sunlit welt at the eaves.
    const roof=(z,c)=>[
      [.031*s,ridge,z,c],[.319*s,ridge-.227,z,c],
      [.711*s,ridge-.734,z,c],[.985*s,ridge-.89,z,c],
      [.985*s,ridge-1.022,z,paint.shadow],
    ];
    a.patch(paint.cloth,[
      roof(-.98,paint.roof),roof(-.81,paint.roof),roof(-.753,gold),
      roof(-.716,paint.shadow),roof(-.337,paint.cloth),roof(-.171,paint.shadow),
      roof(.23,paint.cloth),roof(.522,paint.cloth),roof(.743,paint.shadow),
      roof(.772,gold),roof(.83,paint.roof),roof(.985,paint.roof),
    ],flat);
    if(upgraded) for(const z of [-.61,.58]) {
      a.tube(brass,[[s*.062,ridge+.023,z,.047],[.344*s,ridge-.216,z,.039,.037,gold],
        [.739*s,ridge-.695,z,.047,.046,gold],[s*.95,ridge-.886,z,.054]],4);
    }
    const gable=facing(0,0,s<0?Math.PI:0,.816);
    a.triangle(sun,gable(-.782,1.24+lift,0),gable(.782,1.24+lift,0),gable(0,ridge-.054,0));
    a.block(oak,0,1.219+lift,s*.822,1.819,.189,.192);
    for (const t of sides) {
      a.tube(ash,[[.888*t,1.256+lift,s*.895,.094],[0,ridge-.018,s*.895,.074]],4);
    }
    a.crest(gable,1.556+lift,.225,.063);
  }
  a.block(gold,0,ridge-.052,0,.122,.134,1.97);
  a.block(earth,0,.228,.821,.84,1.005+lift,.073);
  for(const s of sides) {
    a.block(ash,s*.432,.22,.881,.092,1.046+lift,.167);
    a.block(oak,s*.214,.26,.858,.337,.922+lift,.078);
    a.block(brass,s*.103,.741+lift,.905,.044,.117,.053);
  }
  a.block(ash,0,.17,.937,.956,.111,.121);
  if (upgraded) {
    a.course(0,-.431,.366,.353,.052,[[1.97,0,stone],[2.617,0,sun],[2.707,.046,cut]]);
    a.window(facing(0,-.048),2.431,.258,.261);
    a.course(0,-.431,.421,.412,.052,[[2.737,0,paint.slate],[2.792,0,gold],
      [2.948,-.143,paint.roof],[3.192,-.336,paint.cloth],[3.269,-.386,gold]]);
  }
  return a.finish(upgraded?'briarford-company-hall':'briarford-lodge');
}

export function briarfordBuilding(b,foe) {
  const mesh=b.kind==='hq' ? keep(foe,b.cx>40)
    : b.kind==='tower' ? tower(house(foe)) : lodge(house(foe),b.plotTier>1);
  return protectSight(mesh);
}
