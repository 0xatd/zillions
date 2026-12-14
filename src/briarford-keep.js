// Ivory bastions support the old hall. The main gate faces the viewer,
// while a second gate opens along the road toward the opposing Keep.
import { TAU, sides, shade } from './captains/sculpt.js';
import { pennant } from './briarford-pennant.js';
import {
  Stonework, ash, brass, cut, earth, facing, gold, granite,
  house, iron, oak, stone, sun, white,
} from './briarford-heraldry.js';

function gate(a,at) {
  const r=.55, shoulder=1.12;
  const arc=(t,w,d,c)=>at(w*Math.cos(t),shoulder+w*Math.sin(t),d,c);
  const door=[at(-r,.09,.017),at(r,.09,.017)];
  for (let i=0;i<=10;i++) door.push(arc(i*Math.PI/10,r,.017));
  a.facet(iron,door,at(0,1,.027));
  // Vertical oak planks in a deeply shadowed arch.
  for(let i=-4;i<=4;i++) {
    const u=i*.101;
    const y=shoulder+Math.sqrt(.48**2-u*u);
    a.patch(oak,[[at(u-.041,.16,.032,earth),at(u+.041,.16,.032,earth)],
      [at(u-.041,y,.032,ash),at(u+.041,y,.032,i%2?oak:ash)]]);
  }
  for(const y of [.32,.91,1.19]) {
    a.patch(brass,[[at(-.45,y,.045),at(.45,y,.045)],[at(-.45,y+.048,.046,gold),at(.45,y+.048,.046)]]);
  }
  for(const s of sides) {
    const u=.668*s;
    for(let i=0;i<4;i++) {
      const y=.069+.26*i;
      const block=(level,w,d,c)=>[
        at(u-w,level,.01,c),at(u+w,level,.01,c),
        at(u+w,level,d,c),at(u-w,level,d,c),
      ];
      a.patch(stone,[block(y,.119,.153,stone),block(y+.217,.119,.156,cut),
        block(y+.253,.101,.129,sun)],{flat:true,closed:true,caps:true});
    }
    a.facet(gold,[at(.09*s,.63,.049),at(.17*s,.72,.049),at(.09*s,.81,.049),
      at(.02*s,.72,.049)],at(.09*s,.72,.092,white));
  }
  for(let i=0;i<9;i++) {
    const t=(i+.028)*Math.PI/9,q=(i+.972)*Math.PI/9;
    const frame=(r,d,c)=>[arc(t,r,.01,c),arc(q,r,.01,c),arc(q,r,d,c),arc(t,r,d,c)];
    a.patch(stone,[frame(r,.121,stone),frame(.62,.151,cut),
      frame(i===4 ? .864 : .796,i===4 ? .20 : .16,i%2?sun:cut)],{flat:true,caps:true,closed:true});
  }
  a.crest(at,1.848,.175,.205);
}

function bastion(a,x,side,paint) {
  const z=1.8;
  a.course(x,z,.49,.49,.094,[
    [-.06,.17,granite],[.25,.17,granite],[.48,.084,stone],[.6,.075,cut],
    [.644,0,stone],[2.16,0,cut],[2.26,.074,sun],[2.38,.081,stone],
    [2.46,.055,stone],[2.64,.175,cut],[2.74,.175,sun],[2.772,.142,granite],
  ]);
  a.banner(facing(x,z,0,.5),2.48,.69,1.77,paint);
  a.window(facing(x,z,side*Math.PI/2,.5),1.16,.307,.85);
  // Merlons on a chamfered rim. Leave the center dark and hollow.
  for(const i of [-1,0,1]) for(const j of [-1,0,1]) {
    if(!i&&!j) continue;
    a.block(cut,x+i*.496,2.73,z+j*.496,.276,i && j ? .46 : .36,.276,0,.042);
  }
  a.block(granite,x,2.774,z,.653,.102,.65,0,.051);
  a.block(paint.slate,x,2.856,z,.56,.071,.56,0,.044);
  const flame=shade(0xffb62f,1.6), core=shade(white,2.5);
  a.drum(x,z,[[2.915,.216,iron],[3.12,.168,brass],[3.21,.24,iron],
    [3.29,.213,gold],[3.32,.147,flame],[3.52,.16,core],[3.7,.02,flame]],7);
  for(let i=0;i<4;i++) {
    const t=i*Math.PI/2;
    a.tube(brass,[[x+.184*Math.sin(t),3.26,z+.184*Math.cos(t),.051],
      [x+.179*Math.sin(t),3.54,z+.179*Math.cos(t),.018]],4);
  }
}

function spire(a,x,z,h,paint) {
  const {roof,slate}=paint;
  a.drum(x,z,[
    [.028,.646,granite],[.34,.65,stone],[.62,.528,stone],[2.32,.505,cut],
    [2.42,.608,stone],[2.55,.612,sun],[2.67,.502,stone],[h-.36,.502,cut],
    [h-.25,.57,stone],[h-.155,.623,sun],[h-.067,.632,slate],[h,.691,brass],
  ]);
  for(let j=-2;j<=2;j++) {
    const at=facing(x,z,j*TAU/8,.504);
    a.window(at,2.78,.235,h-3.32);
  }
  // The lower course projects past the eave. Three receding bands give
  // the spire a swept silhouette; the gilded cap catches the light.
  a.drum(x,z,[
    [h,.716,slate],[h+.11,.695,roof],[h+.41,.451,roof],[h+.44,.488,slate],
    [h+.75,.328,roof],[h+.803,.341,slate],[h+1.19,.21,roof],
    [h+1.22,.24,slate],[h+1.61,.071,roof],
    [h+1.62,.106,gold],[h+1.91,.012,white],
  ]);
}

function dormer(a,x,paint) {
  const at=facing(x,1.057);
  a.block(granite,x,4.981,.817,.426,.476,.467);
  a.block(cut,x,5.034,1.033,.421,.39,.055);
  a.triangle(sun,at(-.212,5.42,.004),at(.212,5.42,.004),at(0,5.664,.004));
  a.window(at,5.062,.228,.331);
  for(const side of sides) {
    const roof=(v,c)=>[
      at(.251*side,5.373,v,c),at(.131*side,5.516,v,c),at(0,5.716,v,c),
    ];
    a.patch(paint.slate,[roof(-.559,paint.roof),roof(.024,paint.slate),roof(.081,gold)]);
    a.tube(brass,[[x+.25*side,5.391,1.133,.032],[x,5.706,1.135,.026]],4);
  }
}

function hall(a,paint) {
  const {slate,roof}=paint;
  const z=-.055;
  a.course(0,z,1.047,.98,.148,[
    [2.19,.16,granite],[2.65,.14,stone],[2.75,.145,sun],[2.85,0,stone],
    [4.17,0,cut],[4.28,.13,sun],[4.36,.14,granite],[4.45,.136,cut],[4.54,.22,sun],
  ]);
  a.banner(facing(0,z,0,.988),4.33,.881,1.773,paint);
  for(const side of sides) {
    a.window(facing(.681*side,z,0,.992),2.97,.312,1.11);
    for(let j=-1;j<=1;j++) a.window(facing(0,z+j*.515,side*Math.PI/2,1.061),3,.317,.99);
    a.block(cut,side*.956,2.76,z+.853,.183,1.56,.29);
    a.block(brass,side*.956,3.956,z+.874,.235,.074,.34);
  }
  a.course(0,z,1.3,1.26,.212,[
    [4.54,0,slate],[4.6,0,brass],[4.67,-.016,slate],[4.96,-.283,roof],
    [5.01,-.242,slate],[5.36,-.514,roof],[5.41,-.481,slate],
    [5.74,-.686,roof],[5.783,-.656,slate],[6.38,-.936,roof],
    [6.43,-.895,brass],[6.51,-.935,gold],[6.65,-1.165,slate],
  ]);
  for(const s of sides) dormer(a,s*.488,paint);
  a.drum(0,z,[[6.45,.118,brass],[6.75,.13,gold],[6.85,.04,brass],
    [7.984,.038,gold],[8.037,.108,brass],[8.14,.012,white]],6);
}

export function keep(foe,east) {
  const a=new Stonework(), paint=house(foe);
  a.course(0,0,2.485,2.485,.217,[
    [-.09,-.255,granite],[.24,-.255,granite],[.32,-.255,stone],[.68,-.255,stone],
    [1.946,-.255,cut],[2.13,-.111,stone],[2.24,-.103,sun],[2.29,-.156,granite],
  ]);
  gate(a,facing(0,0,0,2.24));
  gate(a,facing(0,0,east ? -Math.PI/2 : Math.PI/2,2.24));
  const anchor=east ? -1 : 1;
  a.block(stone,0,.017,2.336,1.63,.151,.31);
  a.block(stone,2.336*anchor,.017,0,.31,.151,1.63);
  for(let i=0;i<4;i++) {
    a.block(i%2 ? cut : stone,0,2.25,1.203+.269*i,1.21-.04*i,.427-.09*i,.32);
  }
  for (const side of sides) {
    bastion(a,side*1.81,side,paint);
    spire(a,side*1.693,-1.545,side===anchor ? 4.32 : 3.89,paint);
    for(let j=-2;j<=2;j++) {
      a.block(cut,side*2.204,2.266,j*.542,.284,.327,.297);
      a.block(cut,j*.532,2.266,side*2.204,.306,.327,.282);
    }
    a.block(stone,side*.994,.27,2.286,.211,1.84,.281);
    a.block(sun,side*.994,1.82,2.331,.28,.118,.26);
  }
  hall(a,paint);
  const keep=a.finish('briarford-keep');
  const flag=pennant(0), reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  flag.update(foe,0,true);
  flag.mesh.name='briarford-keep-standard';
  flag.mesh.material.color.multiplyScalar(1.46);
  flag.mesh.material.emissive.setHex(foe?0x35050b:0x04272a);
  flag.mesh.position.set(.012,7.429,-.055);
  flag.mesh.scale.set(east ? .96 : -.96,.89,.96);
  flag.mesh.castShadow=false;
  flag.mesh.onBeforeRender=()=>flag.update(foe,performance.now()*.001,reduced?.matches);
  keep.add(flag.mesh);
  return keep;
}
