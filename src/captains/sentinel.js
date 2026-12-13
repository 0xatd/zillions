import { figure, reach } from './rig.js';
import { fabricJoint, shade, sides } from './sculpt.js';
import { boots, cloak, gem, gloves, sleeves, tunic, gold, brass, sun, silver, slate, ink } from './tailor.js';
import { spaulders, collar, tabard } from './regalia.js';
import { courtBlade, leafShield, greaves, tassets } from './armory.js';

const pearl=0xabc5d9, metalBlue=0x6280a4, iron=0x374d71;
const teal=0x00899b, sea=0x0dd5ce, tide=0x124164;

function plumage({ head,paint,before }) {
  const plume=fabricJoint(head,'plume',0,.277,-.034);
  plume.scale.set(1.079,.93,.89);
  const {metal}=paint(head);
  metal.stack(gold,[
    [.226,.061,.09,-.048],[.293,.081,.117,-.046],[.329,.069,.096,-.042,0,sun],
  ],7);
  const crest=paint(plume).cloth;
  const spine=[
    [0,.04,0,.067,.064,tide],[0,.146,-.021,.114,.097,teal],
    [0,.233,-.116,.139,.128,teal],[0,.256,-.296,.153,.154,teal],
    [0,.159,-.451,.151,.144,tide],[0,.008,-.522,.129,.111,tide],
    [0,-.147,-.51,.095,.085,tide],[0,-.261,-.543,.058,.041,teal],
    [0,-.331,-.664,.004,.006,tide],
  ];
  crest.tube(teal,spine,8,{warp(p,a){p[3]=shade(p[3],1+.44*Math.cos(4*a));}});
  for(const s of sides) {
    crest.tube(teal,[
      [s*.033,.053,.02,.018,.033],[s*.078,.162,.041,.042,.059,sea],
      [s*.104,.296,-.059,.063,.058,teal],[s*.112,.348,-.244,.073,.067,teal],
      [s*.144,.293,-.418,.062,.056,teal],[s*.139,.129,-.566,.056,.065,teal],
      [s*.137,-.038,-.617,.039,.033,teal],[s*.056,-.121,-.697,.006,.004,tide],
    ],5);
    crest.tube(sea,[
      [s*.042,.082,.07,.014],[s*.091,.193,.088,.019],
      [s*.122,.316,-.029,.017],[s*.142,.384,-.189,.014],
      [s*.16,.369,-.352,.002],
    ],4);
    crest.tube(teal,[
      [s*.04,.072,.003,.017],[s*.144,.173,-.131,.036],
      [s*.167,.188,-.271,.044],[s*.16,.101,-.419,.039],
      [s*.144,-.131,-.491,.023],[s*.182,-.244,-.592,.004],
    ],5);
  }
  before.push(({walk,step,wind,strike,breath,motion,time,down})=>{
    plume.rotation.set(-.024*breath-.166*step+.119*wind-.168*strike+.066*walk+.59*down,
      .158*Math.sin(time*2.59)*motion+.36*walk-.135*strike,.025*breath-.089*walk);
  });
}

function greatHelm(rig) {
  const { paint,head,livery }=rig;
  const {cloth,metal,light}=paint(head);
  cloth.stack(ink,[
    [-.28,.157,.188,.012],[-.177,.233,.217,.017],
    [.062,.263,.278,.008],[.124,.254,.241,.009],
  ],10);
  const warp=(p,a,i)=>{
    const bridge=Math.max(0,Math.cos(a))**9;
    p[1]+=.011-.068*bridge*(i<4?1:.48);
    p[2]+=.028*bridge;
  };
  metal.stack(metalBlue,[
    [.054,.302,.324,0,0,iron],[.071,.307,.332,0,0,brass],
    [.095,.313,.334,0,0,sun],[.116,.303,.33,0,0,gold],
    [.149,.29,.304,0,0,pearl],[.218,.247,.249,-.019,0,metalBlue],
    [.261,.163,.183,-.047,0,pearl],[.274,.085,.094,-.068,0,iron],
  ],12,{flat:true,warp});
  metal.stack(iron,[
    [-.263,.231,.208,-.021,0,brass],[-.237,.272,.234,-.012,0,gold],
    [-.169,.287,.261,-.012,0,iron],[.014,.297,.281,-.01,0,metalBlue],
    [.117,.291,.283,0,0,pearl],
  ],10,{start:1.209,arc:Math.PI*2-2.418,caps:false,flat:true});
  // Paired folded faceplates taper into a low central keel. Leave an
  // open V at the eye line between the brow plate and the cheek guards.
  for(const s of sides) {
    const face=(x,y,z,c)=>[s*x,y,z,c];
    const course=(a,b,c,d,tint)=>[face(...a,tint),face(...b,tint),face(...c,tint),face(...d,tint)];
    metal.patch(pearl,[
      course([0,-.318,.289],[.129,-.259,.236],[.244,-.227,.148],[.281,-.218,.02],brass),
      course([0,-.291,.312],[.129,-.231,.264],[.242,-.202,.162],[.292,-.199,.023],gold),
      course([0,-.242,.315],[.123,-.208,.272],[.236,-.176,.176],[.293,-.162,.027],metalBlue),
      course([0,-.077,.336],[.128,-.021,.296],[.252,.011,.184],[.301,.015,.029],pearl),
      course([0,-.068,.331],[.134,-.013,.291],[.246,.022,.189],[.297,.026,.03],0xd5b074),
    ],{flat:true});
    cloth.patch(ink,[
      [face(0,-.089,.305),face(.135,-.031,.278),face(.256,.006,.175),face(.286,.004,.022)],
      [face(0,.018,.323),face(.134,.079,.284),face(.252,.113,.167),face(.288,.116,.027)],
    ]);
    light.tube(livery.gem,[
      [s*.029,-.027,.317,.012],[s*.096,.011,.306,.018],
      [s*.168,.034,.264,.014],[s*.219,.042,.217,.002],
    ],4);
    metal.tube(gold,[
      [s*.04,-.272,.299,.012],[s*.139,-.219,.264,.016],
      [s*.194,-.179,.227,.009],[s*.2,-.138,.218,.005],
    ],4);
    metal.tube(gold,[
      [s*.251,.1,.144,.022],[s*.23,.192,.144,.019],
      [s*.191,.273,.111,.029],[s*.167,.359,.083,.006,.007,sun],
    ],5);
    gem(metal,gold,s*.301,-.006,.012,.029,.103,.067);
    for(let i=0;i<3;i++) {
      const x=.059+i*.032,z=.33-i*.012;
      cloth.tube(iron,[
        [s*x,-.116+i*.011,z,.004],[s*(x+.006),-.15+i*.013,z-.004,.008],
        [s*(x+.011),-.199+i*.022,z-.014,.005],
      ],4);
    }
  }
  metal.tube(gold,[
    [0,-.312,.293,.026,.017,brass],[0,-.243,.318,.021,.018],
    [0,-.072,.341,.025,.021],[0,-.013,.36,.029,.023,sun],[0,.051,.361,.032,.026],
    [0,.129,.316,.021,.019],[0,.202,.258,.018,.016],
    [0,.242,.181,.022,.021],[0,.284,.035,.035,.025],
  ],5);
  gem(metal,gold,0,.132,.319,.043,.073,.032);
  plumage(rig);
}

function mantle(rig) {
  const {paint,body,livery}=rig;
  const {cloth,metal}=paint(body);
  const embroidery=({metal},p)=>{
    for(const s of sides) {
      const at=(u,t,w)=>[...p(u*s,t,.009),w];
      metal.tube(gold,[at(.421,.406,.012),at(.527,.514,.023),at(.449,.651,.021),
        at(.292,.726,.022),at(0,.827,.014)],5);
      for(let i=0;i<3;i++){
        const t=.68-.091*i;
        metal.tube(gold,[at(.01,t,.008),at(.166,t-.082,.045),at(.31,t-.093,.004)],4);
      }
    }
    metal.tube(sun,[[...p(0,.83,.029),.011],[...p(0,.637,.043),.024],[...p(0,.32,.033),.005]],4);
  };
  cloak(rig,{fabric:livery.flag,border:gold,width:.59,length:1.171,split:.018,ornament:embroidery});
  cloth.stack(livery.flag,[
    [.392,.339,.232,.01,0,livery.lining],[.471,.406,.302,.01,0,gold],
    [.509,.433,.299,.008],[.556,.428,.286,-.023],
    [.605,.356,.264,-.021,0,livery.lining],
  ],12,{warp(p,a,i){p[1]-=.077*Math.cos(a)+.031*Math.sin(a*2);}});
  for(const s of sides) {
    metal.tube(gold,[
      [s*.019,.097,.213,.011],[s*.091,.149,.221,.014],
      [s*.169,.201,.194,.018],[s*.25,.296,.169,.023],[s*.241,.398,.199,.039],
    ],5);
  }
  gem(metal,gold,-.083,.402,.307,.087,.122,.053);
  gem(paint(body).light,livery.gem,-.083,.401,.346,.042,.064,.037);
}

function brace({body,head,pelvis,left,right,before}) {
  before.push(({step,walk,wind,strike,loose,spell,skill,breath,hurt,surge})=>{
    const rush=skill==='bastion'?spell:0, guard=spell-rush;
    const push=.89*rush+.62*guard;
    const draw=wind*(1-spell);
    const impact=strike*(1-spell);
    pelvis.position.y-=.051*draw+.118*guard+.135*rush;
    body.position.copy(pelvis.position);
    body.position.z+=.091*impact+.063*rush;
    body.rotation.y+=-.236-.484*draw+.872*impact-.114*guard;
    body.rotation.x+=.049+.13*step-.187*draw+.157*impact+.236*rush+.056*guard;
    body.rotation.z+=.076*draw-.157*impact-.056*step;
    head.rotation.y-=.779*body.rotation.y;
    head.rotation.x-=.128+.187*rush+.081*guard+.106*step;
    // Shift the shield outside the blade's arc on the follow-through.
    left.elbow.set(.87,-.74,-.14);
    reach(left.hand,
      .497+.081*walk+.209*impact-.361*push,
      1.067-.074*walk+.023*breath+.043*draw-.043*impact+.119*guard-.084*rush,
      .49-.061*walk+.084*draw-.231*impact+.256*push+.092*surge,
      -.103+.122*walk+.298*rush-.092*guard+.238*impact,.323+.559*impact-.389*push,.079*walk-.103*guard);
    right.elbow.set(-.933,-.783+.57*draw,-.42);
    reach(right.hand,
      -.566-.087*walk-.122*draw+.36*impact+.178*loose-.058*guard,
      1.013+.068*walk+.022*breath+.466*draw+.107*impact+.331*guard-.069*rush-.037*hurt,
      .427+.064*walk-.294*draw+.402*impact-.127*guard-.297*rush,
      .217+.194*walk-.793*draw+1.265*impact+.52*rush-.303*guard,
      -.223-.109*draw+.271*impact+.231*guard,.454+.081*draw-.74*impact-.114*guard+.367*rush);
  });
}

export function sentinel(foe) {
  const rig=figure('turtle',foe,{hip:.844,shoulder:.502,span:.352,neck:.797,stance:.184,
    upper:.382,fore:.376,thigh:.381,shin:.391,ankle:.132,scale:1.073,step:.423});
  boots(rig,{trousers:iron,upper:slate,toe:metalBlue,cuff:gold,shin:metalBlue,width:1.17,armor:true});
  greaves(rig,pearl,gold,iron);
  sleeves(rig,{shirt:iron,bracer:metalBlue,trim:gold,width:1.104,armor:true});
  gloves(rig,{palm:iron,fingers:pearl,width:1.09,armored:true});
  tunic(rig,{shirt:metalBlue,hem:iron,sash:0x513446,edge:gold,plate:true,width:1.108,length:.16});
  tassets(rig,metalBlue,gold);
  tabard(rig,{panel:rig.livery.lining,edge:gold,width:.132,length:.449});
  collar(rig,{edge:gold,center:pearl,inlay:slate,width:.388});
  spaulders(rig,{plate:pearl,border:gold,point:.046,layers:2,width:1.157});
  mantle(rig);
  greatHelm(rig);
  courtBlade(rig,{length:.814,edge:silver,steel:metalBlue});
  leafShield(rig);
  brace(rig);
  return rig.finish();
}
