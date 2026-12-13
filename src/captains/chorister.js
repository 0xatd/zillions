import { fabricJoint, joint, shade, sides, TAU } from './sculpt.js';
import { ease, figure, reach } from './rig.js';
import { face } from './faces.js';
import { feather } from './feathers.js';
import { boots, gem, gloves, gold, brass, sun } from './tailor.js';
import { collar, sunburst, tabard, coatTails } from './regalia.js';
import { loop, star } from './inlays.js';

const skin=0x814228, dark=0x3c1c1e, cream=0xffe4b8, white=0xfff8df, shadeGold=0xd49844;
const pearl=0xcebcaa, alabaster=0xe9ded1, storm=0x37334d, slate=0x424159;
const primaries=[0x856765,alabaster,white], coverts=[0xaf8c67,cream,white], tips=[0xd38132,gold,sun];

function cantor(rig) {
  const {head,paint,before}=rig;
  const {cloth}=paint(head);
  face(rig,{skin,iris:0x754221,brow:0x2c181a,mouth:0x844b42,square:1.119,
    nose:1.09,bridge:1.37,arch:.109,lipWidth:1.137,fullness:1.497,age:0,smile:-.003,
    sclera:0xe9c39c,lash:1.069});
  // Trace the lower lid, furrowed brow and nape against the face.
  for(const s of sides) {
    const eye=head.getObjectByName(s>0?'eye_l':'eye_r');
    before.push(({wind,spell})=>{
      eye.scale.y*=.781-.098*wind+.049*spell;
    });
    const stroke=(x,y,w)=>[s*x,y,cloth.depthAt(s*x,y)+.003,w];
    cloth.tube(0x63312a,[stroke(.029,.117,.002),stroke(.013,.09,.004),
      stroke(.02,.059,.004)],4,{caps:false});
    cloth.tube(0x603127,[stroke(.083,-.02,.002),stroke(.144,-.016,.003),
      stroke(.192,.012,.002)],4,{caps:false});
    cloth.tube(0x703927,[stroke(.097,-.163,.001),stroke(.124,-.136,.003),
      stroke(.083,-.086,.003)],4,{caps:false});
    cloth.tube(0x2e1b18,[stroke(.021,-.093,.004),stroke(.041,-.087,.008),
      stroke(.063,-.084,.003)],4,{caps:false});
  }
  const beard=(h,turn,shadow)=>Array.from({length:13},(_,i)=>{
    const x=(i-6)*.028;
    const y=h+turn*Math.abs(x);
    return [x,y,cloth.depthAt(x,y)+.002,shade(skin,shadow+Math.abs(x)*.513+(i%2?.131:0))];
  });
  cloth.patch(dark,[beard(-.267,.324,.601),beard(-.25,.311,.512),beard(-.233,.289,.547),
    beard(-.208,.329,.646),beard(-.19,.31,.816)]);
  // Clipped curls follow the rounded planes of the temples and crown.
  const cap=[[-.107,.174,.124,-.09],[.048,.238,.164,-.072]];
  const dome=(t,a)=>[
    Math.sin(a)*.257*Math.cos(t),.124+.209*Math.sin(t)+.069*Math.cos(a)*Math.cos(t)+.032*Math.max(0,-Math.cos(a)),
    Math.cos(a)*.238*Math.cos(t)-.012-.029*Math.max(0,-Math.cos(a)),
  ];
  for(let j=0;j<7;j++){
    const t=1.544*j/6;
    cap.push([.124+.209*Math.sin(t),.257*Math.cos(t),.238*Math.cos(t),-.012,0,j<2?pearl:cream]);
  }
  cloth.stack(pearl,cap,13,{warp(p,a,i){
    const rear=Math.max(0,-Math.cos(a));
    p[1]+=(i<2?.063*Math.cos(a):.069*Math.cos(a)*Math.cos((i-2)*1.544/6))+.032*rear;
    p[2]-=.029*rear;
  }});
  for(let i=0;i<97;i++){
    const a=i*2.399963, t=Math.asin((i+.5)/97);
    const [x,y,z]=dome(t,a);
    const r=.047+.009*Math.sin(i*17);
    const point=(w,h,d,color)=>{
      const dx=r*(Math.cos(a)*w+Math.sin(a)*(d*Math.cos(t)-h*Math.sin(t)));
      const dz=r*(-Math.sin(a)*w+Math.cos(a)*(d*Math.cos(t)-h*Math.sin(t)));
      const dy=r*(h*Math.cos(t)+d*Math.sin(t))+.29*dz;
      return [x+dx,y+dy,z+dz,color];
    };
    const shell=Array.from({length:8},(_,j)=>{
      const b=j*TAU/8+a;
      const base=shade(i%3===0?cream:pearl,j%2?.802:1.124);
      return point(.96*Math.cos(b),.836*Math.sin(b),-.172,base);
    });
    cloth.facet(white,shell,point(.09,.029,.483,i%3?white:cream));
  }
  // One fine line of reflected light on the scar below his right eye.
  const scar=(x,y,w)=>[x,y,cloth.depthAt(x,y)+.002,w];
  cloth.tube(dark,[scar(-.077,.029,.002),scar(-.114,-.011,.005),
    scar(-.165,-.057,.004),scar(-.189,-.092,.001)],4);
  cloth.tube(0xb9754b,[scar(-.089,.012,.001),scar(-.112,-.021,.004),
    scar(-.166,-.063,.003),scar(-.179,-.092,.001)],4);
}

function wings(rig) {
  const {body,paint,before}=rig;
  const hinges=[];
  for(const s of sides) {
    const root=fabricJoint(body,s>0?'wing_l':'wing_r',s*.187,.492,-.146);
    const back=joint(root,s>0?'primaries_l':'primaries_r',s*.286,.059,-.177);
    const tip=joint(back,s>0?'flight_l':'flight_r',s*.157,.019,-.103);
    hinges.push({root,back,tip,s});
    const mantle=paint(root);
    const pinion=paint(back);
    pinion.bend={child:tip,weight:(x,y,z)=>ease(.183,.809,Math.hypot(x,y,z))};
    mantle.cloth.tube(pearl,[
      [0,0,0,.123,.12],[s*.142,-.029,-.056,.128,.137],
      [s*.287,.038,-.151,.116,.102],[s*.374,.149,-.194,.069,.078],
    ],7);
    for(let i=0;i<5;i++){
      const u=i/4;
      feather(mantle.cloth,primaries,[s*.031,.047,-.078],
        [s*(.261+.147*u),-.268+.526*u,-.289],.081,[0,.121,-1],.48,s*.247);
    }
    // Curved primary vanes overlap in a shallow fan. The joint at the
    // carpal bend can fold them well behind him without hiding his head.
    for(let i=0;i<8;i++) {
      const u=i/7;
      feather(pinion.cloth,primaries,[s*(.114-u*.108),.151-.307*u,-.06*u],
        [s*(.501+.085*Math.sin(u*4.123)-.363*u),.718-1.481*u,-.127-.289*u],
        .136-.024*u,[s*.154,.169,1],.361,-.239*s);
    }
    for(let i=0;i<6;i++) {
      const u=i/5;
      feather(pinion.cloth,coverts,[0,.017-.196*u,.011],
        [s*(.223+.243*Math.sin(u*2.691)-.25*u),.513-1.088*u,-.018-.133*u],
        .119,[s*.084,.182,1],.517,-.196*s);
      feather(pinion.cloth,primaries,[0,.047-.141*u,-.092],
        [s*(.242+.24*Math.sin(u*2.728)-.229*u),.511-1.133*u,-.231-.172*u],
        .113,[-s*.161,.119,-1],.331,.218*s);
    }
    feather(pinion.metal,tips,[s*.012,.093,.079],[s*.282,.626,-.094],
      .044,[0,.214,1],.242,-.131*s);
    for(let i=0;i<4;i++) {
      const u=i/3;
      feather(mantle.cloth,coverts,[s*.079,-.024,.023],
        [s*(.374+.075*u),.309-.587*u,-.098],.102,[s*.341,.131,1],.406,-.239*s);
    }
  }
  before.push(q=>{
    const {time,motion,walk,step,wind,strike,breath,skill,spell,surge,down}=q;
    const praise=skill==='choir'?spell:0;
    const open=wind*.24+strike*.267+spell*.372+praise*.586+surge*.219;
    const run=step*(1-.81*spell);
    // Open just before the shoulders reach the ground. The upper
    // primaries spread behind the head and cushion the forearms.
    const settle=ease(.392,.809,down);
    const returnBeat=ease(.51,.29,q.cast)*ease(0,.312,q.cast)*(skill==='choir'?1:0)*motion;
    for(const {s,root,back,tip} of hinges){
      const flutter=Math.cos(time*2.681+.127*s)*motion*(1-down);
      const beat=Math.sin(q.phase*TAU-.65)*run;
      const tipBeat=Math.sin(q.phase*TAU-1.68)*run;
      root.rotation.set(-.068-.318*run-.064*flutter+.294*open+.067*settle+.136*beat,
        s*(.077+.24*run-.316*open-.436*settle+.198*returnBeat)+.049*walk,
        s*(-.174-.111*wind+.24*open-.091*breath+.318*settle-.176*returnBeat));
      back.rotation.set(-.064*breath-.184*run+.169*open+.092*walk*s-.132*returnBeat,
        s*(.282+.363*run-.436*open+.042*flutter-.471*settle+.191*returnBeat),
        s*(.042+.134*run+.113*flutter-.112*open+.063*settle));
      // The ends of the primaries crest after the carpal joint.
      tip.rotation.set(.27*tipBeat+.167*returnBeat-.108*wind+.081*breath,
        s*(.197*tipBeat+.182*strike-.186*open+.183*flutter)+.441*q.bank,
        s*(.184*open-.187*returnBeat+.134*tipBeat));
    }
  });
}

function vestments(rig) {
  const {build,paint,body,pair,livery}=rig;
  const {cloth,metal,light}=paint(body);
  boots(rig,{upper:storm,trousers:slate,shin:alabaster,toe:pearl,cuff:gold,armor:true,width:.95});
  cloth.stack(alabaster,[
    [-.139,.311,.267],[-.024,.278,.219],[.143,.227,.189,0,0,pearl],
    [.289,.304,.243,.008],[.417,.341,.236],[.524,.308,.195],[.663,.164,.134,.002,0,skin],
  ],12,{warp(p,a,i,j){if(i<5)p[3]=shade(p[3],j%3===1?.818:1);}});
  cloth.stack(livery.flag,[
    [-.044,.291,.246],[-.022,.308,.247],[.069,.288,.221],[.098,.266,.211,0,0,shadeGold],
  ],12,{warp(p,a){p[1]-=.051*Math.sin(a-.7);}});
  const tail=coatTails(rig,{hue:white,trim:shadeGold,lining:storm,length:.682,width:.523,folds:6});
  const brocade=paint(tail);
  const emblem=(x,y)=>[x,y,brocade.cloth.depthAt(x,y,false)-.019];
  for(const s of sides) {
    const pts=[[0,-.476],[.062,-.333],[.029,-.228],[.166,-.356],[.202,-.231],
      [.238,-.376],[.214,-.433],[.141,-.393],[0,-.556]];
    brocade.metal.facet(gold,pts.map(([x,y])=>emblem(x*s,y)),emblem(.079*s,-.422));
  }
  tabard(rig,{panel:livery.lining,edge:gold,width:.159,length:.685,emblem:({metal,cloth})=>{
    star(metal,gold,0,-.341,cloth.depthAt(0,-.341)+.008,.089,.125);
  }});
  collar(rig,{edge:gold,center:cream,width:.362,low:.337,height:.663,inlay:storm});
  for(const s of sides) {
    for(let i=0;i<5;i++) {
      const u=i/4;
      feather(cloth,coverts,[s*.061,.363,.226],
        [s*(.464-.021*u),.659-.392*u,.028+.154*u],.069,
        [s*.187,.027,1],.931,-s*.082);
    }
    const embroidery=(x,y,w)=>[s*x,y,cloth.depthAt(s*x,y)+.006,w];
    metal.tube(gold,[embroidery(.164,.475,.014),embroidery(.117,.277,.017),
      embroidery(.089,.216,.012),embroidery(.109,.136,.015),embroidery(.13,.039,.018)],4);
  }
  for(const s of sides) {
    metal.tube(shadeGold,[[0,.26,-.236,.022],[s*.113,.204,-.213,.024],
      [s*.213,.161,-.104,.015]],4);
    gem(metal,gold,s*.158,.277,-.212,.047,.073,.03,4);
  }
  sunburst(metal,0,.435,.276,.189,{edge:brass,rays:.413,core:gold});
  gem(light,sun,0,.434,.325,.047,.051,.031);
  gem(metal,shadeGold,0,.059,.248,.071,.084,.029);
  star(metal,sun,0,.065,.271,.039,.066);
  for(const {arm,fore,s} of pair) {
    paint(arm).cloth.stack(cream,[
      [-build.upper-.058,.092],[-.298,.109],[-.174,.141],[-.128,.164,undefined,0,0,shadeGold],
      [-.089,.17],[.026,.168],[.109,.093],
    ],8);
    paint(fore).metal.stack(pearl,[
      [-build.fore-.017,.076],[-build.fore+.034,.119,undefined,0,0,gold],
      [-.209,.137,undefined,0,0,alabaster],[-.098,.146],[-.059,.148,undefined,0,0,shadeGold],
      [-.022,.109],[.062,.081],
    ],8);
    const shield=paint(fore).metal;
    shield.tube(gold,[[s*.095,-build.fore+.033,.061,.011],[s*.131,-.189,.05,.015],
      [s*.106,-.097,.094,.012]],4);
    gem(shield,shadeGold,s*.113,-.184,.079,.036,.063,.032,4);
    for(let i=0;i<4;i++){
      feather(paint(arm).cloth,coverts,[0,.063,.043],[s*(.142+.051*i),-.146+.054*i,.064-.028*i],
        .073,[s*.62,.091,1],.425,-.249*s);
    }
  }
  gloves(rig,{palm:skin,fingers:skin,cuff:gold,open:[-1]});
}

function sceptre(rig) {
  const {paint,left,right,before}=rig;
  const staff=joint(left.hand,'weapon');
  const {metal}=paint(staff);
  metal.stack(cream,[
    [-.646,.012],[-.569,.083,undefined,0,0,gold],[-.497,.053],[-.292,.039],
    [-.208,.067,undefined,0,0,gold],[-.149,.05],[.118,.049],[.18,.087,undefined,0,0,gold],
    [.272,.064],[.421,.049],[.558,.109,undefined,0,0,gold],[.643,.069],
  ],7);
  const wheel=joint(staff,'dawn_wheel',0,.763,0);
  const crown=paint(wheel);
  loop(crown.metal,gold,0,0,0,.213,.213,.023,12);
  for(const s of sides) {
    sunburst(crown.metal,0,0,s*.042,.331,{edge:gold,core:sun,rays:.357});
    gem(crown.light,white,0,0,.11*s,.098,.107,.074,5);
  }
  for(let i=0;i<4;i++){
    const angle=TAU*(i+.5)/4;
    const x=.218*Math.cos(angle),y=.218*Math.sin(angle);
    gem(crown.metal,gold,x,y,0,.061,.073,.063,5);
  }
  joint(staff,'socket_ability',0,.765,.137);
  const palm=joint(right.hand,'palm_light',-.031,.113,.159);
  const {light}=paint(palm);
  gem(light,0xffe2a2,0,0,0,.091,.119,.076,5);
  star(light,sun,0,0,.067,.171,.224);
  joint(palm,'socket_muzzle');
  const halo=fabricJoint(rig.head,'luminous_halo',0,.132,-.233);
  loop(paint(halo).light,sun,0,0,0,.392,.389,.021,20);
  before.push(q=>{
    const {time,motion,spell,surge,wind,strike,skill}=q;
    const choir=skill==='choir'?spell:0;
    wheel.rotation.z=.32*Math.sin(time*1.17)*motion+1.43*spell;
    wheel.scale.setScalar(1+.097*wind+.3*spell+.147*surge);
    palm.scale.setScalar(.001+wind*1.16+.509*strike+.7*spell);
    palm.quaternion.copy(right.hand.quaternion).invert();
    halo.scale.setScalar(.001+choir*1.191);
  });
  right.rest={x:-.693,y:-.931,z:-.272,width:.881,height:.201,depth:-.172};
  left.rest={x:-1.531,y:-.417,z:.097,width:.948,height:.224,depth:-.215};
}

function benediction({body,pelvis,head,right,left,before}) {
  before.push(q=>{
    const {breath,wind,strike,loose,skill,spell,surge}=q;
    const call=skill==='summon'?spell:0;
    const mend=skill==='mending_pulse'?spell:0;
    const ward=skill==='still_ward'?spell:0;
    const choir=skill==='choir'?spell:0;
    const spread=mend+choir;
    const high=choir+call;
    const lift=high*surge, send=ward*surge, open=mend*surge;
    const still=1-Math.max(wind+strike,spell);
    const walk=q.walk*still,step=q.step*still;
    body.position.y+=.061*high+.041*lift-.077*ward+.031*wind-.054*strike-.059*mend;
    pelvis.position.y=body.position.y;
    body.rotation.y+=.149-.379*wind+.403*strike-.291*ward-.102*send;
    body.rotation.x+=.014-.106*high+.116*strike+.119*ward-.105*wind;
    body.rotation.z*=.27+.389*still;
    head.rotation.x-=.129+.097*lift-.184*ward-.18*high*(1-surge)-.118*mend;
    head.rotation.y-=.82*body.rotation.y;
    right.elbow.set(-.762,-.721,-.764);
    left.elbow.set(.613,-.791,-.627);
    reach(right.hand,
      -.524+.191*wind+.319*strike+.051*loose-.225*spread+.093*call+.041*walk-.088*open,
      1.011+.024*breath+.337*wind+.382*strike+.173*mend+.371*call+.492*choir+.275*lift-.049*ward+.073*walk,
      .394+.031*wind+.441*strike-.111*loose+.031*call-.094*spread-.116*walk+.089*send,
      -.358-.261*wind-.793*strike-.456*high+.246*step+.877*ward+.171*send,
      -.574+.656*wind+.666*strike-.163*spread+.12*walk,
      -.126+.511*wind+2.781*strike-.466*high-.447*open);
    reach(left.hand,
      .617+.073*wind+.027*strike+.094*spread-.167*ward-.045*send+.063*walk,
      1.043+.018*breath-.031*strike+.425*high+.186*lift+.211*mend+.116*ward-.081*walk,
      .246+.067*wind-.16*strike-.169*choir+.178*ward+.102*send+.074*walk,
      .061-.298*wind+.25*ward+.431*send-.193*high-.126*step+.135*walk,
      .162-.192*high+.153*walk-.281*send,
      -.537+.246*strike-.092*mend+.133*open+.11*choir+.078*walk);
  });
}

export function chorister(foe) {
  const rig=figure('aaron',foe,{hip:.944,neck:.887,shoulder:.506,span:.318,
    upper:.386,fore:.381,ankle:.121,thigh:.44,shin:.44,scale:1.064});
  rig.before.push(q=>{
    const cast=ease(.287,.982,q.charge);
    q.wind=ease(0,.402,q.charge)*(1-cast)*q.weight;
    q.strike=Math.max(q.hold,cast*q.weight);
  });
  cantor(rig);
  wings(rig);
  vestments(rig);
  benediction(rig);
  sceptre(rig);
  return rig.finish();
}
