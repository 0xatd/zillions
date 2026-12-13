import { fabricJoint, joint, shade, sides, TAU } from './sculpt.js';
import { figure, reach } from './rig.js';
import { face, lock } from './faces.js';
import { gem, boots, gloves, sleeves, cloak, tunic, gold, brass, sun, slate } from './tailor.js';
import { coatTails, collar, spaulders, sunburst, tabard } from './regalia.js';

const linen=0xd4c7ae, ash=0x8b7c75, white=0xeadcc2, laurel=0x13725e;
const royal=0x234053, topaz=0x78ffdd, warmGold=0xd99532;

function mane(rig) {
  const {head,paint,before}=rig;
  const hair=paint(head).cloth;
  hair.stack(linen,[
    [-.343,.327,.161,-.133,0,ash],[-.213,.296,.214,-.107],[-.028,.281,.208,-.094],
    [.118,.28,.232,-.052],[.222,.249,.25,-.026],[.282,.203,.181],[.319,.133,.091],
  ],11);
  for (let i=-2;i<=2;i++) {
    const x=i*.063;
    lock(hair,i%2?linen:white,[
      [x,.225,.197,.051],[x*1.106,.287,.126,.063],
      [x,.312,-.01,.057],[x*.845,.281,-.162,.049],[x*.95,.207,-.264,.008],
    ]);
  }
  const wind=fabricJoint(head,'mane',0,.048,-.216);
  const locks=paint(wind).cloth;
  for(let i=-3;i<=3;i++) {
    const x=i*.071;
    lock(locks,i%2?linen:white,[
      [x*.75,.139,.061,.052],[x*.841,.031,-.052,.084],
      [x*1.172,-.137,-.098,.097],[x*1.35,-.21,-.139,.063],
      [x*1.126,-.475+.048*Math.abs(i),-.174,.006],
    ]);
  }
  for(const s of sides) {
    lock(hair,white,[
      [s*.199,.142,.036,.084],[s*.256,.068,.041,.065],
      [s*.265,-.082,.064,.083],[s*.334,-.142,.038,.049],[s*.369,-.129,.016,.008],
    ]);
    lock(hair,linen,[
      [s*.228,.043,.075,.044],[s*.255,-.091,.112,.055],
      [s*.241,-.222,.135,.064],[s*.289,-.325,.136,.039],[s*.361,-.323,.162,.005],
    ]);
  }
  const beard=joint(head,'beard',0,-.147,.174);
  const curls=paint(beard).cloth;
  curls.stack(ash,[
    [-.426,.052,.064,.126,0,ash],[-.341,.132,.104,.098],[-.198,.211,.144,.066],
    [-.103,.241,.131,.003,0,linen],[-.032,.209,.068,-.045],
  ],9,{warp(p,a,i){ p[1]+=.025*Math.sin(a)**2*i; p[3]=shade(p[3],1+.194*Math.cos(a*4)); }});
  for(const s of sides) {
    lock(curls,white,[
      [s*.215,.063,-.071,.036],[s*.211,-.017,.011,.061],
      [s*.173,-.097,.099,.068],[s*.196,-.159,.103,.054],[s*.135,-.228,.123,.009],
    ]);
    lock(curls,linen,[
      [s*.11,-.061,.041,.052],[s*.127,-.155,.128,.061],[s*.099,-.235,.151,.063],
      [s*.131,-.31,.153,.048],[s*.094,-.371,.174,.021],[s*.073,-.385,.188,.003],
    ]);
    // Swept moustache meets the beard at the cheek instead of crossing the lips.
    lock(curls,0xc0ab90,[
      [s*.006,.026,.062,.021],[s*.047,.026,.074,.03],
      [s*.098,.004,.083,.034],[s*.144,-.019,.062,.023],[s*.19,.012,.041,.009],
    ],{axis:[0,1,0]});
  }
  lock(curls,white,[[0,-.059,.068,.057],[.016,-.154,.153,.083],
    [-.016,-.286,.172,.079],[.018,-.4,.166,.052],[-.018,-.5,.216,.005]]);
  before.push(({time,step,walk,spell,breath,motion})=>{
    beard.rotation.x=-.133-.082*spell-.051*breath+.093*step+.053*walk;
    beard.rotation.z=.07*walk+.036*Math.sin(time*2.43)*motion;
    wind.rotation.x=.147+.26*step+.16*spell+.041*walk;
    wind.rotation.z=-.148*walk+.056*Math.sin(time*3.6)*motion;
  });
}

function diadem({head,paint}) {
  const {metal,light}=paint(head);
  metal.stack(gold,[
    [.09,.281,.262,0,0,brass],[.111,.302,.284,0,0,sun],[.144,.304,.283],
    [.18,.302,.284],[.195,.314,.297,0,0,sun],[.223,.289,.273,0,0,warmGold],
    [.257,.216,.213,0,0,brass],
  ],14,{warp(p,a,i) {if(i<4) p[1]-=.031*Math.max(0,Math.cos(a))**9;}});
  for(let i=0;i<14;i++) {
    const angle=i*TAU/14, x=Math.sin(angle), z=Math.cos(angle);
    const reach=i%2?.451:.512;
    const height= .321 + (i%2?0:.096) + .048*z;
    metal.tube(gold,[
      [x*.276,.128,z*.262,.049,.045,brass],
      [x*.298,.21,z*.285,.074,.064,gold],
      [x*(reach-.041),height-.04,z*(reach-.066),.024,.031,sun],
      [x*reach,height,z*(reach-.023),.002,.003,sun],
    ],4,{flat:true,axis:[z,0,-x]});
  }
  gem(metal,gold,0,.182,.311,.104,.153,.076);
  gem(light,topaz,0,.177,.38,.051,.082,.012);
}

function standard({right,paint,before,livery}) {
  right.rest={x:-1.585,y:.346,z:0,height:.193};
  const staff=joint(right.hand,'weapon');
  staff.scale.y=.927;
  const {cloth,metal,light}=paint(staff);
  cloth.stack(0x532633,[
    [-.992,.038],[-.901,.051,undefined,0,0,brass],[-.811,.044],
    [.771,.052],[.861,.061,undefined,0,0,warmGold],[.99,.047],
  ],7);
  for(const y of [-.975,-.168,.157,.368,.924]){
    metal.stack(gold,[[y-.044,.051],[y-.017,.073],[y+.023,.071,undefined,0,0,sun],[y+.048,.051]],7);
  }
  metal.stack(gold,[[.922,.072],[1.011,.15],[1.063,.122,undefined,0,0,sun],[1.096,.079]],8);
  gem(light,topaz,0,1.194,0,.104,.18,.104);
  for(const s of sides) {
    metal.tube(gold,[[0,1.019,0,.05],[s*.117,1.086,0,.041],
      [s*.166,1.211,0,.028],[s*.143,1.293,0,.005,.006,sun]],5);
  }
  const clothHinge=joint(staff,'royal_standard',-.027,.891,0);
  const banner=paint(clothHinge);
  const panel=(x,t,d=0,c=livery.flag)=>[
    -.659*x, -.467*t + x*.083 + Math.sin(6.6*x)*.037 - .053*x*t,
    .047*Math.sin(8*x+.74*t) - x*.119 + d, c,
  ];
  const line=(t,c)=>Array.from({length:10},(_,i)=>{
    const x=i/9, color=i===9?gold:i===8?livery.lining:c;
    return panel(x,t,0,shade(color, .97 + .26*Math.sin(8*x+.74*t)));
  });
  banner.cloth.patch(livery.flag,[
    line(0,gold),line(.071,gold),line(.119,laurel),line(.564,livery.flag),
    line(.876,livery.flag),line(.932,gold),line(1,gold),
  ]);
  // Two-sided goldwork is offset from the folded silk on both faces.
  for(const side of sides) {
    const at=(a,r,d=0)=>panel(.49+r*Math.cos(a),.504+r*1.48*Math.sin(a),side*(.018+d),sun);
    const edge=[];
    for(let i=0;i<10;i++) {
      const a=i*TAU/10;
      edge.push(at(a,.136,.006));
      banner.metal.facet(gold,[at(a-.25,.119),at(a,.244),at(a+.25,.119)],at(a,.161,.011));
    }
    banner.metal.facet(gold,edge,at(0,0,.038));
  }
  const socket=joint(staff,'socket_muzzle',0,1.214,0);
  before.push(({time,walk,step,draw,strike,spell,motion,down})=>{
    clothHinge.rotation.set(.036*walk,.039*Math.sin(time*4)*motion-.46*step-.22*draw-.21*strike,
      .083*Math.sin(time*3.3)*motion-.12*walk-.25*spell);
    clothHinge.rotation.y *= 1-down;
    socket.position.z=.031*(strike+spell);
  });
}

function embroidery({metal},point) {
  const at=(a,w,depth=.02,c=gold)=>[
    ...point(.49*w*Math.sin(a),.51-.24*w*Math.cos(a),depth),c,
  ];
  const ring=[];
  for(let i=0;i<12;i++) {
    const a=i*TAU/12;
    ring.push(at(a,.382,.051));
    metal.facet(gold,[
      at(a-.216,.323),at(a-.13,.61),at(a,i%2?.84:1,.029,sun),
      at(a+.078,.63),at(a+.215,.311),
    ],at(a,.489,.054,sun));
  }
  metal.facet(gold,ring,at(0,0,.12,sun));
  for(const s of sides) {
    const seam=(u,t)=>[...point(s*u,t,.017),.012];
    metal.tube(gold,[seam(1,.632),seam(.84,.767),seam(.66,.822),
      seam(.511,.789),seam(.34,.858),seam(.164,.873),seam(.001,.827)],4);
  }
}

function command(rig) {
  const {body,head,left,right,before}=rig;
  joint(left.hand,'socket_ability',0,.065,.186);
  before.push(({step,walk,draw,wind,strike,loose,skill,spell,surge,breath})=>{
    const march=skill==='relief_column'?spell:0;
    const stepHome=skill==='relay_step'?spell:0;
    const raise=spell-march-stepHome;
    const order=.22*march+.141*raise+.09*draw;
    body.rotation.y+=.193+.197*wind-.362*strike+.338*stepHome;
    body.rotation.x+=.044-.207*wind+.174*strike-.102*raise;
    body.position.y-=.039*wind+.104*stepHome;
    head.rotation.y-=.76*body.rotation.y;
    head.rotation.x-=.061+.096*raise-.068*strike;
    right.elbow.set(-1,-.51,-.29);
    reach(right.hand,-.546-.063*wind+.139*strike+.113*stepHome,
      1.108+.084*walk+.026*breath+.114*wind+.196*strike+.287*raise+.134*march,
      .277-.093*walk-.135*wind+.363*strike+.177*stepHome,
      .026+.112*walk-.342*wind+.968*strike+.33*march-.061*raise,
      -.271+.195*strike,.133+.095*walk+.104*wind-.068*strike+.201*raise);
    reach(left.hand,.449+.091*walk-.113*wind-.257*stepHome+.063*raise,
      1.152-.124*walk+.032*breath+order+.07*loose+.215*stepHome+.195*raise,
      .426+.061*step+.194*walk+.245*march-.09*strike+.113*surge,
      -.256-.86*raise-.23*wind-.28*walk-.224*stepHome,-.133-.124*march,-.179+.778*stepHome);
  });
}

export function marshal(foe) {
  const rig=figure('draco',foe,{hip:.901,span:.332,neck:.839,shoulder:.488,upper:.381,fore:.376,scale:1.073});
  const {paint,body,livery}=rig;
  boots(rig,{trousers:royal,upper:slate,toe:warmGold,cuff:gold,shin:linen,armor:true});
  sleeves(rig,{shirt:royal,bracer:warmGold,trim:sun,armor:true});
  gloves(rig,{palm:0x673e2d,fingers:0xd68a5b,open:[1]});
  tunic(rig,{shirt:0xd5b77d,hem:royal,sash:0x583336,edge:gold,plate:true});
  coatTails(rig,{hue:linen,trim:gold,width:.47,length:.712,lining:royal});
  cloak(rig,{fabric:livery.flag,border:gold,width:.591,length:1.233,split:.025,ornament:embroidery});
  tabard(rig,{panel:livery.lining,width:.157,length:.631,emblem:({metal})=>sunburst(metal,0,-.233,.098,.094)});
  spaulders(rig,{plate:warmGold,border:sun,liner:brass,width:1.051,point:.078,
    badge:({metal},s)=>{
      sunburst(metal,s*.021,-.018,.216,.125,{edge:brass});
    }});
  collar(rig,{edge:brass,center:sun,inlay:linen});
  for (const s of sides) {
    const plate = paint(body).metal;
    plate.tube(warmGold,[
      [s*.018,.081,.217,.019],[s*.166,.167,.177,.023],
      [s*.216,.294,.179,.034],[s*.206,.426,.213,.041],
    ],5);
    plate.tube(gold,[
      [s*.046,.17,.219,.009],[s*.133,.212,.198,.015],
      [s*.172,.249,.191,.014],[s*.168,.29,.209,.002],
    ],5);
  }
  gem(paint(body).light,livery.gem,0,.046,.273,.044,.052,.018);
  face(rig,{skin:0xc7875d,iris:0x735330,brow:white,square:.93,arch:.071,nose:1.28,age:1});
  mane(rig);
  diadem(rig);
  standard(rig);
  command(rig);
  return rig.finish();
}
