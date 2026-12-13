import { fabricJoint, joint, mix, shade, sides, TAU } from './sculpt.js';
import { ease, figure, reach } from './rig.js';
import { face, lock as strand } from './faces.js';
import { gem, boots, gloves, sleeves, cloak, tunic, gold, brass, sun, slate } from './tailor.js';
import { coatTails, collar, spaulders, sunburst, tabard } from './regalia.js';

const linen=0xd4c7ae, ash=0x8b7c75, white=0xeadcc2, laurel=0x13725e;
const royal=0x234053, topaz=0x78ffdd, warmGold=0xd99532;

const curl=(layer,tone,spine,options)=>strand(layer,tone,spine,{caps:false,...options});

function mane(rig) {
  const {head,paint,before}=rig;
  const hair=paint(head).cloth;
  hair.stack(linen,[
    [-.343,.327,.161,-.133,0,ash],[-.213,.296,.214,-.107],[-.028,.281,.208,-.094],
    [.118,.28,.232,-.052],[.222,.249,.25,-.026],[.282,.203,.181],[.319,.133,.091],
  ],11);
  for (let i=-2;i<=2;i++) {
    const x=i*.063;
    curl(hair,i%2?linen:white,[
      [x,.225,.197,.051],[x*1.106,.287,.126,.063],
      [x,.312,-.01,.057],[x*.845,.281,-.162,.049],[x*.95,.207,-.264,.008],
    ]);
  }
  const wind=fabricJoint(head,'mane',0,.048,-.216);
  const locks=paint(wind).cloth;
  for(let i=-3;i<=3;i++) {
    const x=i*.071;
    const wave=Math.sin(4.01*i+.4), w=i%2?1:-1;
    curl(locks,i%2?linen:white,[
      [x*.75,.139,.061,.052],[x*.841,.031,-.052,.084],
      [x*1.198+.021*w,-.091,-.126,.088],[x*1.351+.026*wave,-.197,-.158,.074],
      [x*1.192-.017*w,-.299+.037*wave,-.139,.091],
      [x*1.312-.022*wave,-.433+.043*wave,-.183,.055],
      [x*1.416+.03*w,-.499+.049*wave,-.207,.021],
      [x*1.482+.049*w,-.469+.041*wave,-.229,.003],
    ]);
  }
  for(const s of sides) {
    curl(hair,white,[
      [s*.199,.142,.036,.084],[s*.256,.068,.041,.065],
      [s*.265,-.082,.064,.083],[s*.334,-.142,.038,.049],[s*.369,-.129,.016,.008],
    ]);
    curl(hair,linen,[
      [s*.228,.043,.075,.044],[s*.255,-.091,.112,.055],
      [s*.241,-.222,.135,.064],[s*.289,-.325,.136,.039],[s*.361,-.323,.162,.005],
    ]);
    curl(hair,0xf9e6be,[
      [s*.211,.071,.121,.039],[s*.259,-.011,.089,.044],[s*.304,-.063,.064,.038],
      [s*.334,-.059,.033,.029],[s*.363,-.018,.042,.013],[s*.341,.005,.046,.003],
    ]);
    curl(locks,linen,[
      [s*.172,.057,.194,.054],[s*.274,-.114,.183,.065],[s*.307,-.191,.162,.055],
      [s*.351,-.183,.139,.044],[s*.403,-.25,.164,.037],[s*.383,-.314,.222,.017],
      [s*.36,-.293,.234,.002],
    ]);
    curl(locks,white,[
      [s*.218,-.115,.073,.052],[s*.334,-.17,.004,.079],[s*.372,-.232,.018,.047],
      [s*.429,-.248,-.039,.024],[s*.431,-.198,-.077,.003],
    ]);
  }
  const beard=joint(head,'beard',0,-.147,.174);
  const curls=paint(beard).cloth;
  curls.stack(ash,[
    [-.426,.052,.064,.126,0,ash],[-.341,.132,.104,.098],[-.198,.211,.144,.066],
    [-.103,.241,.131,.003,0,linen],[-.032,.209,.068,-.045],
  ],9,{warp(p,a,i){ p[1]+=.025*Math.sin(a)**2*i; p[3]=shade(p[3],1+.194*Math.cos(a*4)); }});
  for(const s of sides) {
    curl(curls,white,[
      [s*.215,.063,-.071,.036],[s*.211,-.017,.011,.061],
      [s*.173,-.097,.099,.068],[s*.196,-.159,.103,.054],[s*.135,-.228,.123,.009],
    ]);
    curl(curls,linen,[
      [s*.11,-.061,.041,.052],[s*.127,-.155,.128,.061],[s*.099,-.235,.151,.063],
      [s*.131,-.31,.153,.048],[s*.094,-.371,.174,.021],[s*.073,-.385,.188,.003],
    ]);
    // Swept moustache meets the beard at the cheek instead of crossing the lips.
    curl(curls,0xc0ab90,[
      [s*.006,.026,.062,.021],[s*.047,.026,.074,.03],
      [s*.098,.006,.083,.037],[s*.144,-.019,.067,.029],[s*.19,.012,.055,.006],
    ],{axis:[0,1,0]});
    curl(curls,linen,[
      [s*.058,.028,.079,.023],[s*.127,.002,.083,.027],[s*.179,-.004,.076,.019],
      [s*.216,.029,.031,.002],
    ]);
    curl(curls,0xc4ae90,[
      [s*.147,-.062,.136,.027],[s*.163,-.134,.163,.029],
      [s*.136,-.192,.186,.032],[s*.096,-.22,.208,.021],
      [s*.058,-.271,.21,.008],[s*.073,-.296,.229,.002],
    ]);
  }
  curl(curls,white,[[0,-.059,.068,.061],[.016,-.154,.153,.083],
    [-.023,-.28,.178,.079],[.029,-.342,.189,.068],[.038,-.413,.172,.047],
    [-.018,-.477,.204,.032],[.008,-.512,.243,.004]]);
  curl(curls,0xffefca,[[.009,-.084,.104,.027],[.023,-.152,.218,.028],
    [-.02,-.201,.237,.024],[-.044,-.28,.252,.017],[.003,-.375,.249,.002]]);
  const tip=joint(beard,'beard_tip',0,-.163,.117);
  paint(beard).bend={child:tip,weight:(_,y)=>ease(.103,.452,-y)};
  before.push(q=>{
    tip.rotation.x=-.069*q.breath+.189*q.wind-.174*q.strike-.233*q.surge;
    tip.rotation.z=.127*q.walk+.108*q.hurt-.086*q.surge;
  });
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
    const reach=i%2?.467:.549;
    const height= .321 + (i%2?0:.096) + .048*z;
    metal.tube(gold,[
      [x*.276,.128,z*.262,.049,.045,brass],
      [x*.298,.21,z*.285,.061,.053,gold],
      [x*(reach-.067),height-.056,z*(reach-.084),.021,.023,sun],
      [x*reach,height,z*(reach-.023),.002,.003,sun],
    ],4,{flat:true,axis:[z,0,-x],caps:false});
  }
  gem(metal,gold,0,.182,.311,.104,.153,.076);
  gem(light,topaz,0,.177,.38,.051,.082,.012);
}

function standard({right,paint,before,livery}) {
  right.rest={x:-1.585,y:.346,z:0,height:.193};
  const staff=joint(right.hand,'weapon');
  staff.scale.y=1.014;
  joint(staff,'ferrule',0,-1.019,0);
  const {cloth,metal,light}=paint(staff);
  cloth.stack(0x532633,[
    [-.992,.038],[-.901,.051,undefined,0,0,brass],[-.811,.044],
    [.771,.052],[.861,.061,undefined,0,0,warmGold],[.99,.047],
  ],7);
  for(const y of [-.975,-.168,.157,.368,.924]){
    metal.stack(gold,[[y-.044,.038],[y-.017,.073],[y+.023,.071,undefined,0,0,sun],[y+.048,.04]],6,{caps:false});
  }
  metal.stack(gold,[[.922,.072],[1.011,.15],[1.063,.122,undefined,0,0,sun],[1.096,.079]],8);
  gem(light,topaz,0,1.194,0,.104,.18,.104);
  for(const s of sides) {
    metal.tube(gold,[[0,1.019,0,.05],[s*.117,1.086,0,.041],
      [s*.166,1.211,0,.028],[s*.143,1.293,0,.005,.006,sun]],5);
  }
  const clothHinge=joint(staff,'royal_standard',-.027,.891,0);
  const banner=paint(clothHinge);
  const edge=joint(clothHinge,'fly',-.231,-.216,0);
  banner.bend={child:edge,weight:x=>ease(.138,.655,-x)};
  const panel=(x,t,d=0,c=livery.flag)=>[
    -.659*x, -.467*t + x*.083 + Math.sin(6.6*x)*.037 - .053*x*t,
    .047*Math.sin(8*x+.74*t)*Math.min(1,4*x) - x*.119 + d, c,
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
  before.push(({time,walk,step,wind,strike,follow,spell,surge,motion,down})=>{
    const air=(1-down)*motion;
    clothHinge.rotation.y=(.068*Math.sin(time*4)*air-.46*step-.22*wind-.21*strike)*(1-down);
    // The fly reacts after the hoist. Carry a delayed wave through both
    // the silk and the goldwork, then let it flatten as he falls.
    edge.rotation.set(.063*walk+.051*Math.sin(5*time)*air-.46*strike-.182*follow,
      .203*Math.sin(4*time-.91)*air-.239*step+.173*wind-.36*follow,
      .157*Math.sin(3.3*time-1.32)*air-.204*walk-.211*surge-.124*spell);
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
  const {body,pelvis,head,left,right,before}=rig;
  joint(left.hand,'socket_ability',0,.065,.186);
  before.push(q=>{
    const {step,walk,draw,hold,follow,loose,skill,spell,surge,breath}=q;
    const march=skill==='relief_column'?spell:0;
    const home=skill==='relay_step'?spell:0;
    const raise=spell-march-home;
    // Lead with the elbow before presenting the pennant at full length.
    const castOut=ease(.414,.988,q.charge);
    const strike=Math.max(castOut*draw,hold);
    const wind=q.wind*(1-castOut);
    const stride=walk*(1-Math.max(wind,strike,spell));
    const plant=raise*ease(.11,.46,1-q.cast);
    const order=.235*march+.169*raise+.077*wind;
    body.rotation.y+=.193+.197*wind-.362*strike+.146*home-.498*march;
    body.rotation.x+=.044-.151*wind+.174*strike-.123*raise+.093*plant;
    body.position.y-=.053*wind+.096*home+.049*plant+.032*follow;
    pelvis.position.y=body.position.y;
    head.rotation.y-=.81*body.rotation.y;
    head.rotation.x-=.091+.096*raise-.068*strike-.121*home;
    right.elbow.set(-.811,-.696,-.688);
    // Keep the brass foot planted until the arm lifts the standard.
    // Brace against the pole through the first knee bend, then tilt it
    // clear of the ground.
    const brace=.109*ease(.061,.304,q.down)*ease(.487,.31,q.down);
    const carry=mix(1.034,1.165,step)+.085*stride+brace;
    const lift=.162*wind+.261*strike+.326*(raise-plant)+.156*march+.086*home;
    reach(right.hand,-.546-.063*wind+.139*strike+.151*home,
      carry+lift,.277-.093*stride-(.092-.054*step)*wind+.319*strike+.186*home,
      .026+.112*stride-.342*wind+.922*strike+.184*follow+.361*march-.061*(raise-plant),
      -.271+.195*strike,.133+.095*stride+.104*wind-.068*strike+.104*(raise-plant)-.241*home);
    left.elbow.set(.626,-.884+.577*march,-.36-.211*home);
    reach(left.hand,.449+.081*stride-.113*wind-.123*home+.127*raise+.075*march,
      1.152-.112*stride+.032*breath+order+.07*loose-.088*home+.212*raise-.047*march,
      .413+.032*step+.141*stride+.157*march-.09*strike+.085*surge,
      -.256-1.12*raise-.23*wind-.28*stride-.388*home+.411*march,
      -.133+.119*march-.376*home,-.179+.778*home-1.687*march);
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
  face(rig,{skin:0xc7875d,iris:0x527681,brow:white,square:.93,arch:.058,nose:1.34,age:1,lash:1.032,smile:.01});
  mane(rig);
  diadem(rig);
  standard(rig);
  command(rig);
  return rig.finish();
}
