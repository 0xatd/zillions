import { figure, reach } from './rig.js';
import { fabricJoint, joint, shade, sides, TAU } from './sculpt.js';
import { face, lock } from './faces.js';
import { gem, gloves, gold } from './tailor.js';
import { leaf, flower, grove } from './botany.js';

const cedar=0x87452a, russet=0xab6042, heart=0x582d29, bark=0xd68342;
const moss=0x294335, chartreuse=0xabdf39;

// The knots on the larger branches are shared by antlers, shins and the
// budding wand. Alternating warm and cool planes carry a streak of grain.
function knot(layer,spine,n=6) {
  layer.tube(russet,spine,n,{warp(p,a,i,j){
    p[3]=shade(p[3],.944+.28*Math.sin(2.68*j+.35*i)+.147*Math.cos(a));
  }});
}

function crown(rig) {
  const {head,paint,before}=rig;
  for(const s of sides) {
    const horn=joint(head,s<0?'branch_r':'branch_l',s*.192,.079,-.043);
    const {cloth}=paint(horn);
    const bud=[];
    const point=(x,y,z,w,c)=>[s*x,y,z,w,w,c];
    knot(cloth,[
      point(0,0,0,.103,heart),point(.092,.098,.001,.099,cedar),
      point(.201,.143,.022,.093),point(.277,.241,.029,.077),
      point(.448,.286,-.022,.053,bark),point(.538,.391,-.028,.047),
      point(.694,.464,.013,.022),point(.749,.548,.048,.004,bark),
    ],7);
    knot(cloth,[
      point(.204,.137,.023,.073),point(.202,.256,-.043,.064),
      point(.112,.381,-.052,.046),point(.131,.536,-.01,.012,bark),
      point(.091,.597,.019,.003,bark),
    ],6);
    knot(cloth,[
      point(.223,.211,.031,.056),point(.322,.339,.116,.039),
      point(.352,.448,.19,.031),point(.464,.576,.246,.006,bark),
    ],6);
    knot(cloth,[
      point(.487,.337,-.024,.042),point(.553,.436,-.132,.029),
      point(.501,.558,-.178,.007,bark),
    ],5);
    knot(cloth,[
      point(.45,.292,-.008,.039),point(.644,.248,-.008,.028),point(.759,.262,-.039,.003,bark),
    ],5);
    for(const [x,y,z,r] of [[.135,.474,.019,.112],[.315,.323,.119,.075],[.397,.514,.225,.104],
      [.491,.543,-.15,.097],[.696,.462,.037,.115],[.652,.247,.013,.089],[.21,.156,.083,.084]]) {
      const bloom=flower(rig,horn,s*x,y,z,r*(s<0?.92:1.05),{pitch:-.47-y*.43,yaw:s*.311,turn:x*8*s});
      bud.push(bloom);
    }
    bud.push(flower(rig,horn,s*.547,.434,-.145,.121,{pitch:-.76,yaw:-s*2.73}));
    bud.push(flower(rig,horn,s*.269,.255,-.015,.098,{pitch:-.518,yaw:-s*3.14}));
    for(const [x,y,z,dx,dy,dz,w,c] of [
      [.211,.169,.036,.136,-.061,.124,.046,1],[.289,.324,.109,.107,-.086,.019,.05,2],
      [.315,.399,.159,-.109,.026,.052,.058,1],[.13,.457,.008,-.099,-.078,.039,.059,2],
      [.133,.427,-.032,.119,.116,-.091,.065,0],[.594,.436,.006,.016,.152,.009,.044,1],
      [.641,.437,.005,.146,-.051,-.034,.061,2],[.572,.261,.011,.027,-.154,.013,.057,1],
      [.476,.322,-.031,.041,.078,-.187,.073,2],[.692,.25,-.004,.121,-.108,.047,.062,2],
    ]) leaf(cloth,grove[c],[s*x,y,z],[s*(x+dx),y+dy,z+dz],w,[s*.46,.67,.87]);
    before.push(({time,step,walk,motion,spell,surge,down})=>{
      horn.rotation.set(-.048*walk-.024*step+.063*s*spell,
        s*(.063*Math.sin(time*1.71)*motion+.236*spell),s*(.106*walk-.113*surge+.289*down));
      for(let i=0;i<bud.length;i++){
        const open=1+.046*Math.sin(time*3.04+i*1.27)*motion+.431*spell+.137*surge;
        bud[i].scale.set(open,open,1.071-.736*spell);
      }
    });
  }
}

function features(rig) {
  const {head,paint,before}=rig;
  face(rig,{skin:0xc97b4b,iris:0xb2ea27,brow:0x5a3b22,mouth:0x9b4234,arch:.162,square:.061,
    lash:1.103,point:1.856,nose:.808,smile:-.006});
  const {cloth,metal}=paint(head);
  cloth.stack(moss,[
    [-.134,.204,.102,-.161],[-.03,.293,.223,-.083],[.171,.301,.253,-.046],
    [.253,.224,.211,-.028],[.311,.11,.133,-.047],
  ],12);
  for(const s of sides) {
    knot(cloth,[[s*.217,-.027,.132,.012],[s*.178,-.071,.174,.018],
      [s*.128,-.091,.211,.009],[s*.111,-.121,.207,.002]],4);
    knot(cloth,[[s*.174,-.074,.172,.01],[s*.168,-.111,.169,.008],
      [s*.185,-.151,.132,.001]],4);
    cloth.tube(0x67372a,[[s*.237,-.036,.058,.021],[s*.294,.011,.063,.024],[s*.364,.123,.034,.002]],5);
    gem(metal,gold,s*.252,-.064,.064,.024,.038,.023,5);
    for(let i=0;i<3;i++) {
      const x=s*(.063+.033*i);
      cloth.oval(0xf5c284,x,-.059+.013*Math.cos(i*4),.223-.015*i,.006,.006,.004,4,3);
    }
    lock(cloth,moss,[
      [s*.121,.285,.077,.075],[s*.195,.168,.134,.081],[s*.239,.089,.115,.066],
      [s*.218,.012,.127,.035],[s*.23,-.078,.121,.003],
    ]);
    leaf(cloth,grove[1],[s*.101,.245,.084],[s*.276,.095,.156],.072,[s*.43,.716,.731]);
    leaf(cloth,grove[2],[s*.133,.241,.08],[s*.319,.112,.051],.069,[s*.45,.6,.98]);
    leaf(cloth,grove[0],[s*.143,.196,.172],[s*.21,.027,.172],.042,[s*.61,.31,.73]);
  }
  lock(cloth,0x4d671f,[[-.072,.297,.053,.063],[.015,.294,.174,.061],
    [.062,.251,.231,.046],[.1,.212,.221,.032],[.116,.144,.218,.015],[.078,.103,.229,.002]]);
  lock(cloth,0x455327,[[.153,.246,.116,.073],[.04,.237,.221,.084],
    [-.061,.181,.241,.058],[-.115,.132,.221,.026],[-.141,.091,.202,.003]]);
  leaf(cloth,grove[1],[-.049,.259,.236],[.135,.158,.203],.062,[0,.817,.61]);
  leaf(cloth,grove[0],[.063,.264,.255],[-.056,.079,.247],.041,[0,.26,1]);
  leaf(cloth,grove[2],[.139,.244,.202],[-.123,.254,.218],.084,[0,.54,1]);
  for(let i=0;i<11;i++) {
    const a=i*.568;
    leaf(cloth,grove[i%3],[.067*Math.sin(a),.328,.072*Math.cos(a)-.03],
      [.321*Math.sin(a+.428),.192+.071*Math.cos(a),.293*Math.cos(a+.428)-.047],.084,[0,1,0]);
  }
  const tresses=fabricJoint(head,'willow_hair',0,.046,-.169);
  const curls=paint(tresses).cloth;
  for(let i=-3;i<=3;i++) {
    const x=i*.069;
    lock(curls,i%2 ? moss:0x416132,[
      [x,.121,-.008,.088],[x*1.17,.014,-.104,.102],
      [x*1.251,-.176,-.079,.084],[x*1.47,-.268,-.193,.063],
      [x*1.32,-.491+.047*Math.abs(i),-.193,.032],[x*1.62,-.539+.048*Math.abs(i),-.266,.003],
    ]);
    leaf(curls,grove[(i+7)%3],[x*1.25,.101,-.133],[x*1.094,-.243,-.207],.082,[x,.42,-1]);
  }
  flower(rig,tresses,-.179,-.086,-.193,.107,{yaw:2.809});
  flower(rig,tresses,.117,-.148,-.218,.089,{yaw:-2.88});
  flower(rig,head,.224,.154,.187,.074,{yaw:.648});
  before.push(({time,step,walk,wind,spell,motion})=>{
    tresses.rotation.set(.152+.366*step+.071*wind-.168*spell,
      .074*Math.cos(time*3.17)*motion,.163*walk+.047*Math.sin(time*2.2)*motion);
  });
}

function roots(rig) {
  const {paint,pair,build}=rig;
  const {thigh:t,shin:l,ankle:h}=build;
  for(const {s,thigh,shin,foot} of pair) {
    const a=paint(thigh),b=paint(shin),c=paint(foot);
    knot(a.cloth,[[0,.034,0,.111],[s*.006,-.137,.026,.122],[0,-.25,-.012,.104],
      [-s*.016,-t+.04,.017,.076],[0,-t-.064,.017,.064]],8);
    knot(b.cloth,[[0,.071,0,.065],[0,.016,.008,.089],
      [s*.023,-l*.28,-.033,.113],[s*.017,-l*.59,-.049,.093],
      [0,-l+.056,-.019,.066],[0,-l-.051,.017,.07]],7);
    knot(b.cloth,[[s*.031,-l+.021,.044,.021],[s*.087,-l*.65,.019,.032],
      [s*.099,-l*.32,-.057,.029],[s*.139,-.043,-.094,.004]],5);
    leaf(b.cloth,grove[1],[s*.082,-l*.4,-.063],[s*.211,-.051,-.146],.05,[s*.9,.23,.48]);
    leaf(b.cloth,grove[0],[s*.092,-l*.28,-.046],[s*.134,-.014,.028],.026,[s*.9,.121,.688]);
    c.cloth.stack(cedar,[[-h,.066,.144,.024],[-h+.046,.091,.139,.032],[-.021,.092,.102,.012],[.044,.054,.066]],7);
    for(let i=-1;i<=1;i++) {
      knot(c.cloth,[
        [i*.039,-.016,.012,.041],[i*.064,-.066,.114,.049],
        [i*.094,-h+.031,.159,.034],[i*.129,-h+.018,.262-.041*Math.abs(i),.008],
      ],5);
    }
    knot(c.cloth,[[0,.004,-.041,.058],[s*.059,-.074,-.086,.039],[s*.041,-h+.013,-.183,.01]],5);
  }
}

function raiment(rig) {
  const {paint,body,pelvis,livery,before,pair,build}=rig;
  const chest=paint(body);
  chest.cloth.stack(cedar,[
    [-.081,.239,.175],[.038,.207,.158],[.186,.194,.154],[.328,.246,.197,.021],
    [.421,.273,.186,.008],[.488,.294,.153],[.553,.14,.11],[.656,.091,.096],
  ],12,{warp(p,a,i){ p[3]=i>5?russet:shade(cedar,1+.41*Math.sin(a*5+i*.87)); }});
  for(const s of sides) {
    for(let i=0;i<5;i++){
      const x=i*.044*s,y=.232+i*.031;
      leaf(chest.cloth,i%2?bark:0xb96127,[x*.42,y,.179-.006*i],
        [s*(.194+i*.024),.481+.028*i,.129-i*.039],.084,[s*.49,.079,.87],.27);
    }
    for(let i=0;i<4;i++){
      const x=s*(.027+i*.077);
      leaf(chest.metal,[0xb36221,0xffb745,0xc66023,0xef9b23][i],[x*.689,.273+i*.03,.179-i*.027],
        [x*1.498,.432+i*.06,.244-i*.072],.094,[s*.63,.48,.96],.544);
    }
    knot(chest.cloth,[[s*.071,.511,.129,.037],[s*.123,.401,.204,.023],
      [s*.079,.283,.211,.021],[0,.146,.157,.013]],5);
  }
  chest.cloth.stack(livery.flag,[[.023,.226,.179],[.046,.239,.196],[.13,.218,.19],
    [.149,.218,.184,0,0,gold]],10,{warp(p,a){p[1]+=.038*Math.sin(a-.17);}});
  gem(chest.metal,gold,0,.063,.194,.068,.114,.038);
  gem(chest.light,livery.gem,0,.065,.222,.037,.068,.023);
  const skirt=fabricJoint(pelvis,'leaf_skirt',0,.067,0);
  const train=paint(skirt).cloth;
  train.stack(moss,[[-.36,.384,.321,-.05],[-.147,.331,.261,-.016],[-.019,.223,.176]],12,
    {warp(p,a,i){ if(!i)p[1]+=.079*Math.cos(a)-.044*Math.cos(4*a); }});
  for(let i=0;i<19;i++){
    const a=i/19*TAU,x=Math.sin(a),z=Math.cos(a);
    const t=.406-.117*z+.061*Math.sin(5*a);
    leaf(train,grove[(i+1)%4],[x*.227,0,z*.183],
      [Math.sin(a+.341)*.472,-t,Math.cos(a+.341)*.449-.114],.121,[x,.13,z],.44);
    if(i%2)leaf(train,grove[i%3],[x*.212,0,z*.193],
      [Math.sin(a-.233)*.404,-.226,Math.cos(a-.233)*.344],.095,[x,.18,z],.35);
  }
  before.push(({walk,step,spell,breath})=>{
    skirt.rotation.set(.114*step+.021*breath,-.146*walk+.08*spell,-.059*walk);
    skirt.scale.x=1+.198*spell;
    skirt.scale.z=1+.223*spell;
  });
  for(const {arm,fore,s} of pair){
    const upper=paint(arm),lower=paint(fore);
    const u=build.upper,l=build.fore;
    knot(upper.cloth,[[0,.063,0,.09],[0,-.073,0,.104],[s*.016,-u*.66,0,.069],[0,-u-.061,0,.067]],7);
    upper.cloth.stack(livery.flag,[[-.172,.101],[-.147,.116],[-.076,.13]],8);
    for(let i=0;i<8;i++){
      const a=TAU*i/8,x=Math.sin(a),z=Math.cos(a);
      leaf(upper.cloth,[0x945228,0xdc8231,0xffc15b][i%3],[0,.069,0],
        [s*.093+x*.241,-.141+.151*x*s,z*.206],.108,[x,.873,z],.514);
    }
    flower(rig,arm,s*.095,.062,.051,.097,{pitch:-.897,yaw:s*.746});
    knot(lower.cloth,[[0,.051,0,.061],[0,-.064,.015,.094],[-s*.012,-.188,-.012,.073],[0,-l-.027,0,.057]],7);
    knot(lower.cloth,[[s*.028,-l,.052,.014],[s*.087,-.223,0,.033],[s*.115,-.114,-.014,.026],
      [s*.164,-.023,-.042,.005]],5);
    leaf(lower.cloth,grove[1],[s*.076,-.212,.039],[s*.132,-.064,.098],.042);
  }
  gloves(rig,{palm:cedar,fingers:russet,cuff:gold,width:.877,open:[1]});
}

function branch(rig) {
  const {paint,right,left,before}=rig;
  const switchwood=joint(right.hand,'weapon');
  const {cloth}=paint(switchwood);
  knot(cloth,[
    [.08,-.512,-.044,.014],[.074,-.34,-.024,.036],[-.008,-.136,0,.044],
    [0,.111,0,.051],[-.073,.246,.054,.069],[-.036,.349,.036,.061],
    [.124,.539,.088,.047],[.077,.747,.113,.011],
  ],6);
  knot(cloth,[[-.036,.349,.036,.048],[-.173,.478,.069,.036],
    [-.168,.616,.108,.026],[-.11,.702,.139,.004]],5);
  knot(cloth,[[.041,.444,.069,.044],[.191,.431,.078,.026],[.243,.482,.083,.002]],5);
  for(const [x,y,z,s,i] of [
    [-.053,.185,.021,-1,1],[.028,.407,.052,1,0],[-.115,.422,.058,-1,2],
    [.153,.435,.079,1,1],[.11,.606,.092,1,0],[-.177,.528,.09,-1,1],
  ]) leaf(cloth,grove[i],[x,y,z],[x+s*.149,y+.117,z+.085],.071,[0,.4,1]);
  const seed=joint(switchwood,'thorn',-.044,.608,.119);
  gem(paint(seed).light,chartreuse,0,0,0,.109,.169,.092);
  flower(rig,switchwood,-.113,.42,.127,.098);
  joint(switchwood,'socket_muzzle',-.044,.671,.139);
  const heart=flower(rig,left.hand,0,.124,.119,.127,{pitch:-.829});
  joint(heart,'socket_ability',0,0,.043);
  before.push(({draw,wind,strike,spell,time,motion,down})=>{
    seed.scale.setScalar((1+.53*wind-.71*strike+.061*Math.cos(time*3.79)*motion)*(1-.93*down));
    seed.rotation.y=time*.871*motion+draw*1.01;
    heart.scale.setScalar(.871+.101*Math.sin(time*2.14)*motion+.891*spell);
  });
}

function flourish({body,head,left,right,before}) {
  before.push(q=>{
    const {step,walk,breath,wind,strike,spell,surge,skill,loose}=q;
    const bloom=skill==='wild_bloom'?spell:0;
    const grove=skill==='heartwood'?spell:0;
    const seed=spell-grove-bloom;
    const spread=bloom+.61*grove;
    const thrust=strike+.711*seed;
    body.rotation.y+=.197-.618*wind+.39*thrust-.154*spread;
    body.rotation.x+=.053-.181*wind+.224*thrust-.176*spread;
    body.position.y+=.083*wind-.092*seed+.046*grove;
    head.rotation.y-=.76*body.rotation.y;
    head.rotation.x-=.091+.046*step+.156*grove;
    reach(right.hand,-.467-.028*walk-.156*wind+.27*thrust-.228*spread,
      1.078+.124*walk+.031*breath+.237*wind+.131*strike+.352*spread-.143*seed,
      .321+.099*walk+.014*step+.369*thrust-.129*wind,
      .234+.174*walk-.48*wind+1.012*thrust+.19*loose,
      .067-.208*wind+.101*thrust,.351-.473*thrust+.462*bloom-.243*grove);
    reach(left.hand,.421+.049*walk-.15*thrust+.287*spread-.127*wind,
      1.136-.111*walk+.043*breath+.351*spread+.167*surge,
      .412-.151*walk+.127*wind-.11*loose,
      -.067-.169*walk-.347*wind-.492*spread-.361*seed,-.312+.28*bloom,.231*thrust);
  });
}

export function dryad(foe) {
  const rig=figure('rowan',foe,{hip:.956,span:.288,neck:.781,shoulder:.466,
    thigh:.453,shin:.462,stance:.141,ankle:.126,upper:.359,fore:.358,scale:1.039});
  features(rig);
  crown(rig);
  roots(rig);
  raiment(rig);
  branch(rig);
  flourish(rig);
  return rig.finish();
}
