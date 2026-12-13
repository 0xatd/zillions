import { fabricJoint, joint, shade, sides, TAU } from './sculpt.js';
import { figure, reach } from './rig.js';
import { face } from './faces.js';
import { feather } from './feathers.js';
import { boots, gem, gloves, gold, brass, sun } from './tailor.js';
import { collar, sunburst, tabard, coatTails } from './regalia.js';
import { loop, star } from './inlays.js';

const skin=0x814228, dark=0x3c1c1e, cream=0xffe4b8, white=0xfff8df, shadeGold=0xd49844;
const pearl=0xcebcaa, alabaster=0xe9ded1, storm=0x37334d, slate=0x424159;
const primaries=[0x856765,alabaster,white], coverts=[0xaf8c67,cream,white], tips=[0xd38132,gold,sun];

function cantor(rig) {
  const {head,paint}=rig;
  const {metal,cloth}=paint(head);
  face(rig,{skin,iris:0x965026,brow:0x301d21,mouth:0x673431,square:.964,
    nose:.921,bridge:1.345,arch:.147,lipWidth:1.148,fullness:1.37,age:0,smile:.001});
  // Clipped curls follow the rounded planes of the temples and crown.
  const beard=(h,turn,shadow)=>Array.from({length:9},(_,i)=>{
    const x=(i-4)*.031;
    const y=h+turn*Math.abs(x);
    return [x,y,cloth.depthAt(x,y)+.004,shade(skin,shadow+Math.abs(x)*1.56+(i%2?.046:0))];
  });
  cloth.patch(dark,[beard(-.247,.24,.611),beard(-.212,.274,.586),beard(-.19,.214,.764)]);
  const cap=[[-.107,.174,.124,-.09],[.048,.238,.164,-.072]];
  const dome=(t,a)=>[
    Math.sin(a)*.257*Math.cos(t),.124+.209*Math.sin(t)+.069*Math.cos(a)*Math.cos(t)+.032*Math.max(0,-Math.cos(a)),
    Math.cos(a)*.238*Math.cos(t)-.012-.029*Math.max(0,-Math.cos(a)),
  ];
  for(let j=0;j<7;j++){
    const t=1.544*j/6;
    cap.push([.124+.209*Math.sin(t),.257*Math.cos(t),.238*Math.cos(t),-.012,0,j<2?pearl:cream]);
  }
  cloth.stack(pearl,cap,14,{warp(p,a,i){
    const rear=Math.max(0,-Math.cos(a));
    p[1]+=(i<2?.063*Math.cos(a):.069*Math.cos(a)*Math.cos((i-2)*1.544/6))+.032*rear;
    p[2]-=.029*rear;
  }});
  for(let i=0;i<79;i++){
    const a=i*2.399963, t=Math.asin((i+.5)/79);
    const [x,y,z]=dome(t,a);
    const r=.052+.008*Math.sin(i*17);
    const point=(w,h,d,color)=>{
      const dx=r*(Math.cos(a)*w+Math.sin(a)*(d*Math.cos(t)-h*Math.sin(t)));
      const dz=r*(-Math.sin(a)*w+Math.cos(a)*(d*Math.cos(t)-h*Math.sin(t)));
      const dy=r*(h*Math.cos(t)+d*Math.sin(t))+.29*dz;
      return [x+dx,y+dy,z+dz,color];
    };
    const shell=Array.from({length:8},(_,j)=>{
      const b=j*TAU/8+a;
      return point(.96*Math.cos(b),.836*Math.sin(b),-.126,i%3===0?cream:pearl);
    });
    cloth.facet(white,shell,point(.036,.093,.499,white));
  }
  cloth.tube(dark,[[-.074,.033,.231,.002],[-.148,-.028,.207,.005],
    [-.177,-.09,.174,.003],[-.174,-.132,.152,.001]],4);
  metal.tube(gold,[[-.181,-.019,.184,.002],[-.198,-.04,.161,.009],
    [-.207,-.089,.141,.004]],4);
  cloth.tube(0x572b25,[[-.103,-.186,.166,.004],[0,-.192,.208,.008],
    [.101,-.186,.163,.003]],4);
}

function wings(rig) {
  const {body,paint,before}=rig;
  const hinges=[];
  for(const s of sides) {
    const root=fabricJoint(body,s>0?'wing_l':'wing_r',s*.187,.492,-.146);
    const back=joint(root,s>0?'primaries_l':'primaries_r',s*.286,.059,-.177);
    hinges.push({root,back,s});
    const mantle=paint(root);
    const pinion=paint(back);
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
    const open=wind*.246+strike*.289+spell*.332+praise*.619+surge*.244;
    for(const {s,root,back} of hinges){
      const flutter=Math.cos(time*2.681+.127*s)*motion;
      root.rotation.set(-.068-.367*step-.064*flutter+.294*open+.66*down,
        s*(.077+.24*step-.34*open+.15*down)+.049*walk,
        s*(-.174-.111*wind+.202*open-.091*breath+.724*down));
      back.rotation.set(-.064*breath-.212*step+.176*open+.092*walk*s,
        s*(.282+.363*step-.436*open+.042*flutter+.213*down),
        s*(.042+.134*step+.113*flutter-.112*open+.213*down));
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
    metal.tube(gold,[[s*.164,.475,.22,.014],[s*.117,.277,.261,.018],
      [s*.089,.216,.214,.012],[s*.13,.036,.201,.024]],4);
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
  left.rest={x:-1.531,y:-.437,z:.097,width:.931,height:.224,depth:-.451};
}

function benediction({body,pelvis,head,right,left,before}) {
  before.push(q=>{
    const {walk,step,breath,wind,strike,loose,skill,spell}=q;
    const call=skill==='summon'?spell:0;
    const mend=skill==='mending_pulse'?spell:0;
    const ward=skill==='still_ward'?spell:0;
    const choir=skill==='choir'?spell:0;
    const spread=mend+choir;
    const high=choir+call;
    body.position.y+=.094*high-.082*ward+.037*wind-.054*strike;
    pelvis.position.y=body.position.y;
    body.rotation.y+=.149-.438*wind+.467*strike-.226*ward;
    body.rotation.x+=.014-.171*high+.11*strike+.119*ward-.163*wind;
    head.rotation.x-=.109+.062*high-.179*ward;
    head.rotation.y-=.82*body.rotation.y;
    right.elbow.set(-.62,-.84+.45*wind,-.427);
    left.elbow.set(.613,-.89+.367*high,-.287);
    reach(right.hand,
      -.499+.317*wind+.303*strike+.124*loose-.277*spread+.112*call+.041*walk,
      1.007+.024*breath+.379*wind+.397*strike+.139*mend+.183*call+.704*choir-.083*ward+.111*walk,
      .394-.018*wind+.496*strike-.19*loose+.151*call-.074*spread-.171*walk,
      -.358-.171*wind-1.017*strike-.486*high+.246*step+1.137*ward,
      -.574+.78*wind+.811*strike-.163*spread+.12*walk,
      -.126+2.877*strike-.617*high);
    reach(left.hand,
      .617+.138*wind+.027*strike+.149*spread-.276*ward+.093*walk,
      1.023+.018*breath-.061*strike+.607*high+.216*mend+.019*ward-.108*walk,
      .255+.108*wind-.259*strike-.21*choir+.272*ward+.094*walk,
      .061-.439*wind+.416*ward-.264*high-.141*step+.156*walk,
      .162-.274*high+.153*walk,
      -.537+.246*strike-.181*mend+.066*choir+.078*walk);
  });
}

export function chorister(foe) {
  const rig=figure('aaron',foe,{hip:.944,neck:.855,shoulder:.506,span:.318,
    upper:.386,fore:.381,ankle:.121,thigh:.44,shin:.44,scale:1.064});
  cantor(rig);
  wings(rig);
  vestments(rig);
  benediction(rig);
  sceptre(rig);
  return rig.finish();
}
