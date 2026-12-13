// The stone river wardens share a gold eye, a band of verdigris, and a
// broken sandstone shell. A hunched hound runs, a lantern floats, and the
// bridge brute wears the parapet. These only occupy the eight guard spots.
import * as THREE from 'three';
import { Surface, sides } from './captains/sculpt.js';

const slate=0x3e3650, basalt=0x625871, stone=0x978999, sun=0xdbb07a;
const brass=0x97612c, patina=0x547466, moss=0x95af4d, shade=0x42513a;
const flat={flat:true};
function carve(surface) {
  const g=new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(surface.points,3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(surface.colors,3));
  g.setIndex(surface.indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

function eye(body,light,x,y,z,w,h) {
  const cuts = (p,depth,color) => [
    [x-w*p,y,z+depth,color], [x,y-h*p,z+depth,color],
    [x+w*p,y,z+depth,color], [x,y+h*p,z+depth,color],
  ];
  body.patch(brass,[cuts(1.5,-.071,brass),cuts(1.24,-.01,sun),cuts(1,0,slate)],{closed:true});
  light.facet(0xffffff,cuts(.94,0,0xffd571),[x,y,z+.05,0xffffff]);
}

function boulder(body,arms,light,brute) {
  for(const s of sides) {
    const x=s*.219;
    body.stack(slate,[[0,.202,.29,.05,x],[.18,.221,.25,.06,x,basalt],
      [.27,.153,.156,0,x,stone],[.57,.144,.144,0,x,slate]],6,flat);
    body.stack(patina,[[.16,.226,.264,.06,x],[.201,.22,.273,.06,x,sun]],6);
    // An opened stone fist drives forward from the shoulder pivot.
    const h=s*.497;
    arms.tube(basalt,[[h*.88,.042,-.04,.18],[h*1.18,-.233,.043,.135, .15,slate],
      [h*1.16,-.38,.23,.18],[h*1.074,-.406,.433,.2,.196,stone]],6,flat);
    arms.stack(stone,[[-.11,.263,.293,.018,h,basalt],[.042,.318,.32,.018,h],
      [.219,.21,.242,0,h,sun],[.255,.14,.172,0,h,moss]],6,flat);
    for(let i=-1;i<=1;i++) {
      const fx=h*1.071+i*.121;
      arms.stack(slate,[[-.549,.059,.112,.462,fx],[-.384,.077,.168,.499,fx,basalt],
        [-.287,.064,.098,.49,fx,stone]],5,flat);
    }
    arms.tube(brass,[[h*1.162,-.335,.173,.21],[h*1.155,-.362,.232,.218,.234,sun]],7);
    if(brute) {
      arms.stack(patina,[[.05,.329,.346,0,h],[.184,.303,.344,0,h,brass],[.21,.294,.345,0,h,sun]],7,flat);
      for(const z of [-.125,.125])
        arms.stack(stone,[[.204,.127,.119,z,h],[.464,.095,.091,z,h+s*.131,sun]],4,flat);
    }
  }
  body.stack(basalt,[[.37,.298,.214],[.527,.441,.31,0,0,stone],[.666,.347,.276],
    [1.048,.569,.39,-.063,0,stone],[1.186,.41,.274,-.052,0,patina]],7,flat);
  body.stack(brass,[[.623,.39,.312],[.712,.416,.337,0,0,sun]],7,flat);
  body.stack(slate,[[.981,.271,.281,.173],[1.139,.346,.337,.173],
    [1.411,.345,.331,.164,0,basalt],[1.47,.264,.281,.13,0,stone]],7,flat);
  eye(body,light,0,1.235,.497,.224,.088);
  body.stack(brass,[[1.318,.352,.356,.157],[1.389,.387,.385,.157,0,sun],
    [1.448,.333,.357,.14,0,stone],[1.542,.215,.247,.101,0,moss]],7,flat);
  if(brute){
    for(let j=0;j<5;j++){
      const a=Math.PI*2*j/5;
      const x=Math.sin(a)*.284,z=.13+Math.cos(a)*.286;
      body.stack(basalt,[[1.414,.12,.12,z,x],[1.656,.149,.139,z,x,stone],
        [1.71,.105,.106,z,x,sun]],4,flat);
    }
    eye(body,light,0,.873,.345,.122,.165);
  } else {
    for(const s of sides)body.tube(shade,[[0,1.464,.159,.09],[s*.084,1.628,.16,.079,.061,moss],
      [s*.25,1.71,.14,.006]],5,flat);
  }
}

function hound(body,arms,light) {
  body.stack(basalt,[[.33,.281,.479],[.613,.375,.671,0,0,stone],[.879,.274,.42,0,0,patina]],7,flat);
  body.tube(slate,[[0,.63,-.413,.146],[0,.841,-.738,.137,.121,basalt],
    [0,1.27,-.688,.14,.128,moss],[0,1.43,-.526,.008]],6,flat);
  for(const s of sides){
    const x=s*.225;
    for(const rear of [true,false]){
      const off=rear?0:-.62;
      const z=rear?-.428:.411;
      const m=rear?body:arms;
      m.stack(slate,[[off,.129,.201,z+.064,x],[off+.136,.127,.166,z,x,stone],
        [off+.272,.078,.102,z-.119,x],[off+.66,.164,.199,z,x,patina]],6,flat);
    }
    body.stack(patina,[[.87,.176,.24,.427,x],[1.113,.142,.165,.341,x,brass],
      [1.44,.014,.014,.091,x*1.75,sun]],5,flat);
  }
  body.stack(slate,[[.55,.214,.321,.619],[.742,.312,.341,.645],
    [.927,.42,.349,.479,0,basalt],[1.062,.273,.271,.374,0,stone]],6,flat);
  for(const s of sides)eye(body,light,.178*s,.887,.839,.109,.061);
  body.oval(slate,0,.776,.972,.151,.115,.099,6,3,flat);
  body.stack(brass,[[.45,.364,.359,.31],[.541,.418,.396,.31,0,sun]],7,flat);
}

function lantern(body,arms,light){
  body.stack(patina,[[.037,.033],[.384,.31,.319,0,0,brass],[.594,.411,.413],
    [1.03,.429,.386,0,0,slate],[1.298,.296,.318,0,0,basalt]],8,flat);
  body.stack(brass,[[.436,.383],[.516,.423,.423,0,0,sun]],8);
  eye(body,light,0,.887,.394,.228,.238);
  // Split lotus hood and a ring of opening petals below the eye.
  for(let i=0;i<7;i++){
    const a=(i+.5)*2*Math.PI/7,x=Math.sin(a),z=Math.cos(a);
    const p=(r,y,w,t)=>[x*r,y,z*r,w,w*.59,t];
    body.tube(shade,[p(.041,1.389,.07,moss),p(.351,1.349,.169,moss),
      p(.486,1.191,.227,patina),p(.629,1.249,.009,sun)],5,flat);
    arms.tube(patina,[p(.203,-.089,.116,shade),p(.531,-.216,.173,patina),
      p(.752,-.182,.116,moss),p(.899,.038,.008,sun)],5,flat);
  }
  body.stack(brass,[[1.33,.143],[1.529,.17,.182,0,0,sun],[1.727,.014]],6,flat);
  light.oval(0xffffff,0,1.69,0,.103,.196,.103,6,3,flat);
}

function makeGuard(type){
  const body=new Surface(),arms=new Surface(),eyes=new Surface();
  const dog=type==='runner', lotus=type==='spitter';
  if(dog)hound(body,arms,eyes);
  else if(lotus)lantern(body,arms,eyes);
  else boulder(body,arms,eyes,type==='brute');
  return { body:carve(body), arms:carve(arms), eyeGeometry:carve(eyes),
    pivot:[0,dog ? .62 : lotus ? .548 : .964,0], swingAmp:dog ? .24 : lotus ? .16 : .084, swingRate:dog ? 8 : lotus ? 3 : 4 };
}

export const watchmen = Object.fromEntries(['walker','runner','spitter','brute']
  .map(type=>['post_'+type,()=>makeGuard(type)]));
