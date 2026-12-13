import { ease, figure, reach } from './rig.js';
import { fabricJoint, joint, mix, shade, sides, TAU } from './sculpt.js';
import { face, lock, shout } from './faces.js';
import { boots, gem, gloves, gold, slate, silver, ivory } from './tailor.js';
import { pelt, plait } from './mantles.js';
import { tabard } from './regalia.js';
import { brace } from './haft.js';

const skin=0xc77952, scar=0x803833, beard=0x962c12, mane=0x5f1a10, ginger=0xc24f1a;
const bronze=0xba6632, ash=0x75524a, soot=0x291f27, horn=0xc9a378, copper=0xe69343;
const garnet=0x962133, red=0xc93a2b, ember=0xff922c;

function beardAndMane(rig) {
  const {head,paint,before}=rig;
  head.scale.set(1.226,1.134,1.141);
  face(rig,{skin,iris:0x868d65,brow:mane,square:1.041,arch:.19,nose:1.26,
    bridge:1.216,age:.81,ears:false,lipWidth:1.192,mouth:0x642324,smile:-.007});
  shout(rig,'berserkers_call',{width:.097,depth:.243});
  const {cloth}=paint(head);
  const ridge=(x,y,d)=>[x,y,cloth.depthAt(x,y)+.001,d];
  for(let i=0;i<3;i++){
    const x=.019*i;
    cloth.tube(scar,[ridge(-.073-x,.14,.003),ridge(-.097-x,.095,.007),
      ridge(-.132-x,.063,.003)],4,{caps:false});
    cloth.tube(scar,[ridge(-.119-x,-.014,.005),ridge(-.137-x,-.049,.008),
      ridge(-.163-x,-.089,.002)],4,{caps:false});
  }
  cloth.stack(mane,[
    [-.218,.26,.177,-.119],[.011,.297,.237,-.061],[.183,.298,.251,-.026],
    [.261,.244,.21,-.038],[.312,.193,.145,-.038],
  ],11);
  const chin=fabricJoint(head,'lion_beard',0,-.182,.122);
  const tufts=paint(chin);
  tufts.cloth.stack(mane,[
    [-.307,.089,.083,.139],[-.189,.181,.136,.081],[-.081,.229,.128,.061],[-.014,.144,.092,.018],
  ],9);
  for(const s of sides) {
    lock(cloth,beard,[[s*.062,.23,.165,.073],[s*.164,.187,.15,.093],[s*.221,.114,.121,.077],
      [s*.273,.042,.066,.082],[s*.25,-.06,.124,.049],[s*.222,-.189,.191,.004]],{caps:false});
    lock(cloth,mane,[[s*.186,-.031,.114,.041],[s*.211,-.12,.15,.069],
      [s*.164,-.198,.183,.078],[s*.097,-.273,.213,.066],[s*.051,-.366,.169,.014]],{caps:false});
    lock(cloth,beard,[[s*.207,-.061,.151,.025],[s*.194,-.141,.218,.051],
      [s*.224,-.208,.191,.033],[s*.189,-.256,.196,.055],
      [s*.223,-.321,.186,.029],[s*.191,-.373,.241,.003]],{caps:false});
    lock(cloth,ginger,[[s*.026,-.101,.236,.026],[s*.092,-.116,.25,.037],
      [s*.151,-.147,.219,.041],[s*.201,-.213,.221,.034],[s*.211,-.251,.202,.003]],{caps:false});
    for(let i=0;i<3;i++){
      const x=.036+.055*i;
      lock(tufts.cloth,i%2?ginger:beard,[
        [x*s,-.041,.064,.041],[s*(x+.027),-.104,.167,.076],
        [x*s,-.166,.184,.072],[s*(x-.03),-.24,.21,.058],
        [x*s,-.262,.232,.027],[s*(x+.029),-.342+(i%2)*.042*s,.231,.004],
      ],{caps:false});
    }
    lock(cloth,ginger,[[s*.088,.209,.157,.016],
      [s*.153,.193,.208,.024],[s*.204,.101,.187,.018],[s*.235,.076,.183,.004]],{caps:false});
    lock(tufts.cloth,0xc46324,[[s*.007,-.067,.089,.008],[s*.084,-.083,.198,.04],
      [s*.147,-.115,.243,.04],[s*.13,-.169,.244,.024],
      [s*.173,-.247,.242,.027],[s*.161,-.287,.274,.004]],{caps:false});
    const braid=fabricJoint(chin,s>0?'braid_l':'braid_r',s*.092,-.201,.207);
    plait(rig,braid,{hue:beard,shadeColor:mane,trim:bronze,span:.22,width:.067,count:2,bend:.041});
    const hair=fabricJoint(head,s>0?'mane_l':'mane_r',s*.151,.137,-.139);
    const trailing=joint(hair,'mane_tip_'+(s<0?'r':'l'),0,-.238,0);
    paint(hair).bend={child:trailing,weight:(_,y)=>ease(.132,.541,-y)};
    for(let j=0;j<5;j++) {
      const a=j*.697, x=.217*Math.cos(a)*s, z=-.21*Math.sin(a);
      lock(paint(hair).cloth,j%2?mane:beard,[
        [x*.27,.119,z*.4,.111],[x*.61,.007,z*.72,.132],[x,-.141,z,.117],
        [x*.88,-.279,z-.088,.109],[x*1.17,-.38,z-.116,.084],
        [x*1.25,-.479,z-.083,.035],[x*.9,-.583+.037*Math.sin(j*5),z-.091,.004],
      ],{caps:false});
    }
    before.push(q=>{
      hair.rotation.set(.104+.493*q.step+.193*q.strike+.219*q.spell,
        q.wind*.234-q.strike*.254+.123*q.walk,s*(.073+.066*q.breath));
      trailing.rotation.set(.167*q.step-.347*q.wind+.401*q.strike,
        -.301*q.walk+.288*q.strike,s*(.134*q.breath+.285*q.spell)+.091*q.walk);
      braid.rotation.z=s*.176+.143*q.walk-.127*q.strike;
    });
  }
  lock(cloth,beard,[[-.226,.105,.188,.009],[-.116,.204,.185,.082],
    [-.028,.307,.164,.109],[.079,.337,.067,.09],[.117,.297,-.124,.083],
    [.053,.212,-.264,.004]],{caps:false});
  lock(cloth,ginger,[[-.283,.003,.19,.004],[-.192,.137,.218,.034],
    [-.079,.146,.211,.04],[-.041,.226,.224,.038],[.059,.301,.156,.052],
    [.147,.34,.111,.013]],{caps:false});
  lock(cloth,beard,[[.287,.057,.154,.005],[.181,.124,.173,.041],
    [.161,.194,.214,.045],[.099,.246,.167,.068],[.012,.289,.168,.021]],{caps:false});
  before.push(q=>{
    const call=q.skill==='berserkers_call'?q.spell:0;
    chin.position.y=-.182-.051*call;
    chin.position.z=.122-.017*call;
    chin.rotation.set(-.081+.063*q.breath-.081*q.strike-.128*q.spell+.142*call,
      .107*q.walk+.33*q.wind-.276*q.strike,.115*q.walk);
  });
}

function horns({head,paint}){
  for(const s of sides){
    const pivot=joint(head,s>0?'horn_l':'horn_r',s*.229,.028,-.079,0,0,s*.123);
    const {cloth,metal}=paint(pivot);
    const section=(x,y,z,w,c=horn)=>[x*s,y,z,w,w*.931,c];
    const curve=[
      section(0,0,0,.141,ash),section(.167,.011,-.038,.126),section(.261,.079,-.028,.114),
      section(.324,.182,.017,.099,bronze),section(.322,.294,.076,.081,horn),
      section(.262,.396,.158,.061,ivory),section(.199,.44,.241,.034,ivory),
      section(.132,.476,.277,.004,ivory),
    ];
    const fluted=[];
    for(let i=0;i<curve.length;i++){
      const b=curve[i];
      if(i>=2&&i<=4){
        const a=curve[i-1];
        const ring=(t,scale,c)=>section(s*mix(a[0],b[0],t),mix(a[1],b[1],t),
          mix(a[2],b[2],t),mix(a[3],b[3],t)*scale,c);
        fluted.push(ring(.391,1.108,ivory),ring(.54,1.087,ash));
      }
      fluted.push(b);
    }
    cloth.tube(horn,fluted,8,{warp(p,a,i,j){
      p[3]=shade(p[3],j%2?.722:1.161);
    }});
    metal.tube(bronze,[section(.026,-.007,0,.137),section(.065,0,-.009,.162,bronze),
      section(.133,.008,-.026,.143,bronze),section(.156,.007,-.031,.136)],8,{caps:false});
  }
}

function harness(rig) {
  const {body,paint,pair,build,livery,before}=rig;
  boots(rig,{trousers:soot,upper:ash,shin:slate,toe:ash,cuff:bronze,width:1.215});
  gloves(rig,{palm:soot,fingers:ash,cuff:copper,width:1.176,
    release:(q,s)=>s>0&&q.skill==='battle_hunger'?q.spell:0});
  const {cloth,metal}=paint(body);
  cloth.stack(garnet,[
    [-.216,.454,.311],[-.186,.468,.34,0,0,bronze],[-.093,.381,.248],
    [.08,.301,.221],[.216,.36,.259,.016],[.38,.412,.278,.013],
    [.463,.419,.241],[.564,.352,.197],[.658,.201,.139,0,0,skin],
  ],12);
  cloth.stack(soot,[[-.077,.384,.286],[-.023,.371,.284],[.072,.341,.259]],12);
  tabard(rig,{panel:livery.flag,edge:bronze,width:.185,length:.573});
  gem(metal,bronze,0,.009,.287,.097,.113,.044);
  pelt(rig,{hue:0xaa7747,shadeColor:0x6b3d27,width:.578,depth:.347,rise:.124,pieces:16});
  for(const {arm,s,fore} of pair) {
    cloth.tube(soot,[[s*.317,.431,.138,.074],[s*.17,.294,.258,.067],
      [-s*.091,.17,.25,.059],[-s*.271,.021,.187,.063]],6);
    paint(arm).cloth.stack(skin,[
      [-build.upper-.066,.099],[-.298,.146],[-.196,.177],[-.101,.164],[.022,.192],[.137,.104],
    ],8);
    const wrappings=paint(fore);
    wrappings.cloth.stack(ash,[
      [-build.fore-.011,.109],[-.311,.137,undefined,0,0,bronze],[-.249,.14],
      [-.104,.163],[-.072,.172,undefined,0,0,copper],[.039,.123],
    ],8);
    for(let i=0;i<3;i++){
      const tally=joint(fore,(s<0?'victory_r_':'victory_l_')+(i+1),s*.109,-.117-.074*i,.099);
      gem(paint(tally).light,ember,0,0,0,.024,.039,.021,4);
      before.push(q=>tally.scale.setScalar(q.victories>i?1:.001));
    }
  }
  gem(metal,gold,0,.234,.329,.086,.093,.034);
}

function headsman({right,left,paint}) {
  const axe=joint(right.hand,'weapon');
  const {metal,cloth}=paint(axe);
  cloth.stack(soot,[[-.534,.044],[-.476,.071],[-.183,.062],[.143,.062],[.711,.053],[1.112,.069]],7);
  for(const h of [-.479,.186,.67,1.104])metal.stack(bronze,[[h-.037,.081],[h,.098],[h+.034,.081]],6,{caps:false});
  for(const s of sides) {
    for(const t of sides) {
      const point=(x,y,z,c)=>[s*x,y,t*z,c];
      const ridge=(x,y,w,dx,d)=>[
        point(x-dx,y-d,.019,soot),point(x,y,w,garnet),point(x+dx*.639,y+d*.723,.046,ash),
        point(x+dx,y+d,.002,silver),
      ];
      metal.patch(slate,[
        ridge(.471,.486,.007,.003,.001),ridge(.351,.613,.051,.129,-.073),
        ridge(.292,.788,.067,.187,-.032),ridge(.283,.93,.077,.196,.022),
        ridge(.277,1.111,.076,.211,.05),ridge(.374,1.238,.05,.127,.069),
        ridge(.481,1.359,.005,.008,.008),
      ],{flat:true,flip:s*t>0});
      metal.tube(bronze,[[s*.023,.871,t*.019,.092],
        [s*.184,.912,t*.019,.11],[s*.268,.939,t*.023,.078]],5);
      const path=[[s*.329,.711,t*.073,.009],[s*.259,.834,t*.084,.018],
        [s*.221,.927,t*.083,.021],[s*.311,1.091,t*.083,.014],[s*.374,1.172,t*.057,.006]];
      metal.tube(copper,path,4);
      gem(metal,bronze,s*.217,.924,t*.087,.062,.111,.038,4);
    }
  }
  gem(metal,bronze,0,.922,0,.177,.252,.164);
  gem(metal,soot,0,.922,.117,.109,.157,.09);
  gem(paint(axe).light,ember,0,.922,.193,.064,.092,.054,5);
  joint(axe,'socket_muzzle',0,1.235,.071);
  joint(left.hand,'socket_ability',0,.086,.132);
  right.rest={x:-1.572,y:.916,z:.026,width:.896,height:.228,depth:-.416};
}

function hew(rig){
  const {body,pelvis,head,right,left,before,after}=rig;
  const support=brace(rig,.311);
  before.push(q=>{
    const {wind,strike,loose,spell,cast,skill,step,walk,breath}=q;
    const roar=skill==='berserkers_call'?spell:0;
    const hex=skill==='battle_hunger'?spell:0;
    const helix=skill==='counter_helix'?spell:0;
    const execute=skill==='culling_blade';
    const finish=execute ? ease(.743,.447,cast)*ease(.023,.393,cast) : 0;
    const heft=wind+(execute ? spell*(1-finish)*ease(.406,.597,cast) : 0);
    const chop=Math.max(strike,finish);
    const free=roar+hex, arc=4*heft*chop;
    const lock=1-Math.max(spell,wind+strike);
    body.rotation.y=body.rotation.y*(.19+.81*lock)+.117-.467*heft+.371*chop+.233*loose-.487*hex;
    body.rotation.x=body.rotation.x*(.2+.8*lock)+.072-.234*heft+.108*chop+.053*loose-.159*roar;
    body.rotation.z*=.211+.512*lock;
    body.position.y+=.083*heft-.096*chop-.041*loose+.051*roar-.081*helix;
    pelvis.position.y=body.position.y+.056*chop+.071*loose;
    head.rotation.y-=.798*body.rotation.y;
    head.rotation.x-=.13-.135*heft-.127*chop+.127*roar;
    right.elbow.set(-.943,-.583+.321*heft,-.434);
    left.elbow.set(.632,-.644+.137*heft,.737-1.4*free);
    reach(right.hand,
      -.232-.139*heft+.139*chop+.037*walk*lock-.361*free-.114*helix,
      1.019+.024*breath+.59*heft-.04*chop-.028*loose-.026*walk*lock+.307*roar,
      .666-.189*heft+.226*chop+.154*loose-.246*free+.057*step*lock+.118*arc,
      .741-1.135*heft+.991*chop+.042*loose+.387*helix-.653*roar,
      -.179+.032*heft+.218*chop+.181*loose-.178*helix-.245*hex,
      .841-.267*heft-.776*chop-.141*loose-.423*roar-.343*helix);
    right.hand.rotateY(.913-.312*heft+.541*chop+.726*loose-.517*roar);
    reach(left.hand,.749-.383*hex-.135*roar,1.173+.353*roar+.144*hex,.433+.325*hex,
      -.777*roar-.117*hex,.098-.289*hex,.397*hex);
    support(free);
  });
  // Let a knockout interrupt the rotation at any angle. The feet and
  // hands must settle on the same side of the turn as the shoulders.
  const pivot=joint(rig.node,'helix');
  for(const part of rig.node.children.slice()) {
    if(part.isGroup && part!==pivot) pivot.add(part);
  }
  let lastTurn=0;
  after.push(q=>{
    if (q.fromLastPose && q.down) {
      pivot.rotation.y=lastTurn+.25*Math.sin(lastTurn*.5)*ease(0,.31,q.down);
    } else {
      lastTurn=q.skill==='counter_helix' && q.cast && !q.reduced ? TAU*ease(.983,.067,q.cast) : 0;
      pivot.rotation.y=lastTurn;
    }
  });
}

export function highlander(foe){
  const rig=figure('axe',foe,{hip:.831,shoulder:.486,span:.389,neck:.793,
    upper:.417,fore:.406,thigh:.384,shin:.381,ankle:.124,step:.374,stance:.174,scale:1.086,seat:.464});
  rig.before.push(q=>{
    const cut=ease(.419,.993,q.charge);
    q.wind=ease(0,.481,q.charge)*(1-cut)*q.weight;
    q.strike=Math.max(q.hold,cut*q.weight);
  });
  beardAndMane(rig);
  horns(rig);
  harness(rig);
  headsman(rig);
  hew(rig);
  return rig.finish();
}
