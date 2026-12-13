import { joint, shade, sides } from './sculpt.js';
import { gold, brass, sun, silver, slate, boot, leather, gem } from './tailor.js';

// The sword ridge is two flat planes inside a bright, continuous bevel.
// Its local +Y runs from the fist to the point in every authored pose.
export function courtBlade({ paint, right, livery }, {
  hand=right.hand, length=.884, width=.109, sweep=0, edge=silver,
  steel=0x7598bd, guard=gold, bright=sun, accent=livery.gem,
}={}) {
  const grip=joint(hand,'weapon');
  const {cloth,metal,light}=paint(grip);
  cloth.stack(boot,[[-.271,.037],[-.113,.049],[.133,.048],[.193,.041]],7);
  metal.stack(guard,[[-.243,.026],[-.212,.077],[-.153,.063],[-.131,.041]],6);
  gem(light,accent,0,-.193,.061,.029,.034,.013,5);
  const base=.209;
  for (const s of sides) {
    metal.tube(guard,[
      [0,.151,0,.059,.067,brass],[s*.119,.183,0,.056,.05],
      [s*.203,.179,0,.042,.047],[s*.267,.226,.006,.019,.032,bright],
      [s*.284,.269,.009,.004,.005,bright],
    ],6,{axis:[0,1,0]});
    const blade=(t,w,r)=>[-1,-.737,0,.737,1].map((u,i)=>[
      width*w*u+sweep*t*t, base+t*length, s*r*(1-Math.abs(u)),
      i===0||i===4 ? edge : i===2 ? shade(edge,.83) : i===1 ? steel : shade(steel,.72),
    ]);
    metal.patch(steel,[
      blade(0,.65,.041),blade(.077,1.03,.052),blade(.291,.884,.043),
      blade(.737,.718,.036),blade(.923,.278,.018),blade(1,.01,.001),
    ],{flat:true,flip:s<0});
    metal.tube(guard,[[0,.173,s*.028,.029],[0,.273,s*.052,.035],
      [s*.009,.37,s*.039,.014],[0,.418,s*.034,.002]],5);
  }
  gem(metal,guard,0,.176,0,.104,.142,.091);
  gem(light,accent,0,.176,.089,.047,.073,.02);
  joint(grip,'socket_muzzle',sweep,base+length*.93,0);
  return grip;
}

const shieldOutline = [
  [0,.638],[.184,.546],[.373,.496],[.383,.271],[.347,-.019],[.278,-.258],[.152,-.487],
  [0,-.643],[-.152,-.487],[-.278,-.258],[-.347,-.019],[-.383,.271],[-.373,.496],[-.184,.546],
];
const curved=(x,y,offset=0)=>[x,y,.151-1.09*x*x-.067*y*y+offset];

// The heater's surface is dished left-to-right. Reuse the same curved
// coordinates for its relief, raised rim, bosses and wooden reverse.
export function leafShield({paint,left,livery}, {field=livery.flag, edge=gold, stone=livery.gem}={}) {
  const board=joint(left.hand,'heater',0,-.022,.196);
  const {cloth,metal,light}=paint(board);
  const row=(q,z,c)=>shieldOutline.map(([x,y])=>[...curved(x*q,y*q,z),c]);
  metal.patch(edge,[
    row(.97,-.091,brass),row(1,-.06,shade(edge,.68)),row(1,0,edge),
    row(.962,.024,sun),row(.856,.023,edge),row(.824,-.008,brass),
  ],{closed:true});
  for(const s of sides) {
    const panel=(y,w,z,c)=>[-1,-.69,0,.69,1].map(x=>[
      ...curved(x*w,y,z),Math.abs(x)>.92?shade(c,.55):c,
    ]);
    const layer = s>0 ? metal : cloth;
    const color = s>0 ? field : leather;
    const depth = s>0 ? 0 : -.099;
    layer.patch(color,[
      panel(-.553,.004,depth,color),panel(-.417,.126,depth,color),
      panel(-.223,.237,depth,color),panel(-.002,.301,depth,color),
      panel(.273,.329,depth,color),panel(.429,.317,depth,color),
      panel(.465,.162,depth,color),panel(.558,.005,depth,color),
    ],{flip:s<0});
  }
  metal.tube(edge,[[-.006,-.554,.13,.012],[0,-.217,.173,.032],
    [0,.166,.17,.027],[0,.449,.145,.018],[0,.573,.142,.009]],6);
  for(const s of sides){
    const leaf=(x,y,w,d,c=edge)=>[...curved(x*s,y,.028),w,d,c];
    for(let i=0;i<3;i++){
      const y=-.303+i*.202;
      const r=i===0?.171:.23;
      metal.tube(edge,[
        leaf(0,y,.009,.009),leaf(.067,y+.111,.02,.013),
        leaf(r*.553,y+.168,.042,.023),leaf(r*.817,y+.19,.037,.017,sun),
        leaf(r,y+.167,.003,.002,sun),
      ],5);
    }
    for (const [x,y] of [[.301,.402],[.343,.201],[.29,-.121],[.209,-.316],[.103,-.473]]){
      metal.oval(sun,...curved(x*s,y,.029),.018,.019,.022,5,3);
    }
    cloth.tube(slate,[[s*.123,-.116,.036,.034],[s*.091,-.132,-.116,.027],
      [s*.081,-.055,-.192,.026],[s*.083,.116,-.131,.034],[s*.124,.121,.026,.029]],5);
  }
  gem(metal,brass,0,.396,.162,.085,.13,.061);
  gem(light,stone,0,.397,.201,.048,.084,.036);
  joint(board,'socket_ability',0,.161,.198);
  return board;
}

export function tassets({pair,paint},plate,edge) {
  for (const {thigh,s} of pair) {
    const {metal}=paint(thigh);
    for(let i=2;i>=0;i--) {
      const a=-.11-.065*i, r=.188+.003*i;
      metal.stack(plate,[
        [a,r,.201,0,s*.012,shade(edge,.55)],[a+.028,r+.012,.21,0,s*.012,edge],
        [a+.042,r+.005,.205,0,s*.012,plate],[a+.101,r-.01,.151,.014,s*.012,shade(plate,.64)],
      ],7,{arc:2.68,start:s*Math.PI*.5-1.34,caps:false,flat:true,warp(p,t) {
        p[1]+=.046*Math.cos(2*t);
      }});
    }
  }
}

export function greaves({pair,paint,build},plate,edge,shadow) {
  for(const {foot,shin} of pair) {
    const shoe=paint(foot);
    const knee=paint(shin);
    const z0=build.ankle-.132;
    for(let i=0;i<2;i++) {
      const z=.184-i*.073;
      shoe.metal.tube(i?plate:edge,[[-.133,-.044-z0,z-.021,.024],
        [-.095,-.007-z0,z,.029],[0,.012-z0,z+.023,.029],
        [.095,-.007-z0,z,.029],[.133,-.044-z0,z-.021,.022]],4);
    }
    knee.metal.stack(plate,[
      [-.123,.08,.062,.098,0,shadow],[-.046,.149,.124,.069],
      [.042,.145,.126,.064,0,edge],[.068,.102,.103,.066,0,plate],
      [.117,.026,.046,.069,0,shadow],
    ],7,{flat:true});
    gem(knee.metal,edge,0,.004,.184,.039,.064,.021,5);
  }
}
