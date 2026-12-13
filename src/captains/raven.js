import { figure, reach, ease } from './rig.js';
import { fabricJoint, joint, shade, sides, TAU } from './sculpt.js';
import { sleeves, gloves, boots, tunic, gem, steel, silver } from './tailor.js';
import { feather } from './feathers.js';
import { coatTails } from './regalia.js';
import { crystal } from './inlays.js';

const midnight=0x171526, plum=0x352546, onyx=0x0f1020, edge=0x65598d;
const rust=0x682c23, copper=0xd87433, gilt=0xffbd6b;
const quills=[
  [0x181221,0x242038,0x745b9c],[0x151429,0x251d42,0x823f99],
  [0x14101d,0x23253c,0x50689a],[0x141023,0x261c36,0x4b3769],
];
const amber=0xff9e2f, hot=0xffefa0, dusk=0xaf69ff;

// A continuous recurved ridge runs from the forehead to the beak.
// Polished edges frame a darker oxidised field and a deep slit for the eye.
function mask({head,paint,before}) {
  const {cloth,metal}=paint(head);
  cloth.stack(midnight,[
    [-.268,.099,.097,.053],[-.231,.153,.159,.033],[-.138,.204,.207,.013],
    [-.03,.246,.23],[.073,.264,.239],[.18,.251,.196],[.274,.151,.144],
  ],12);
  for(const s of sides) {
    const p=(x,y,z,color=rust)=>[s*x,y,z,color];
    const at=(x,y,z,r,color=copper)=>[s*x,y,z,r,r,color];
    // Taper the jaw under the cheek guard. A hint of skin and a short
    // crease are visible behind the lower edge, clearest in profile.
    cloth.patch(0x783c2c,[
      [p(.019,-.254,.142),p(.117,-.226,.131),p(.149,-.184,.072)],
      [p(.021,-.173,.219),p(.124,-.18,.192),p(.177,-.116,.126)],
      [p(.031,-.061,.243),p(.139,-.054,.212),p(.184,-.042,.145)],
    ],{flip:s<0});
    cloth.tube(onyx,[at(.031,-.161,.235,.012,onyx),at(.081,-.166,.21,.009,onyx),
      at(.104,-.174,.197,.003,onyx)],4);
    const beak=(x,y,z,depth,w,c)=>[
      p(0,y,z,gilt),p(x*.23,y+w*.28,z-depth*.195,c),
      p(x*.78,y+w*.79,z-depth*.629,shade(c,.534)),p(x,y+w,z-depth,copper),
    ];
    metal.patch(copper,[
      beak(.007,-.363,.459,.004,.012,gilt),beak(.057,-.218,.453,.091,.034,rust),
      beak(.103,-.128,.425,.154,.085,rust),beak(.085,-.054,.381,.131,.073,copper),
      beak(.067,.028,.337,.081,.081,rust),beak(.109,.131,.291,.069,.069,copper),
      beak(.051,.226,.237,.031,.066,rust),beak(.004,.311,.208,.003,.009,gilt),
    ],{flat:true,flip:s<0});
    metal.facet(rust,[
      p(0,-.363,.459,onyx),p(.057,-.184,.362,rust),p(.103,-.052,.271,rust),
      p(.036,-.041,.212,onyx),p(0,-.176,.271,onyx),
    ],p(.033,-.184,.336,onyx));
    metal.tube(gilt,[at(.008,-.307,.45,.003),at(.052,-.198,.399,.009,gilt),
      at(.092,-.111,.346,.013),at(.14,-.064,.269,.021),at(.231,-.038,.147,.014),
      at(.297,.021,.087,.003,gilt)],5);
    metal.patch(copper,[
      [p(.083,-.117,.352),p(.156,-.101,.246),p(.249,-.048,.121),p(.312,-.013,.06,gilt)],
      [p(.083,-.039,.319,gilt),p(.173,-.024,.237,copper),p(.226,.003,.169,rust),p(.269,.054,.1,gilt)],
      [p(.053,.003,.312,copper),p(.126,.009,.264,midnight),p(.209,.061,.17,midnight),p(.298,.121,.083,copper)],
    ],{flip:s<0});
    const eye=joint(head,s>0?'eye_l':'eye_r',s*.137,.037,.265,0,.583*s,.417*s);
    const gaze=paint(eye);
    const edge=(x,y,z,color)=>[s*x,y,z,color];
    gaze.cloth.facet(onyx,[edge(-.106,0,-.015),edge(-.037,-.042,-.002),
      edge(.044,-.041,-.008),edge(.162,.021,-.054),edge(.06,.043,-.014),
      edge(-.063,.033,-.003)],edge(0,0,.013));
    gaze.light.facet(amber,[edge(-.07,-.01,.018,rust),edge(.014,-.016,.024,amber),
      edge(.082,.002,.012,rust),edge(.016,.012,.026,hot),edge(-.026,.01,.021,hot)],
    edge(.008,0,.032,hot));
    before.push(({wind,strike,spell,hurt,down})=>{
      eye.scale.y=(1+.198*wind+.367*spell-.247*strike-.257*hurt)*(1-down*.991);
    });
    const ridge=[
      [p(.037,.011,.328,gilt),p(.09,.056,.321,copper),p(.172,.086,.263,gilt),
        p(.241,.118,.167,copper),p(.327,.151,.075,gilt)],
      [p(.041,.043,.336,copper),p(.101,.088,.317,rust),p(.176,.115,.263,copper),
        p(.249,.154,.158,gilt),p(.296,.177,.084,rust)],
      [p(.101,.122,.301,rust),p(.124,.15,.297,onyx),p(.176,.188,.25,plum),
        p(.242,.201,.167,rust),p(.261,.248,.13,copper)],
      [p(.154,.224,.261,copper),p(.165,.246,.249,rust),p(.19,.26,.217,copper),
        p(.221,.268,.19,gilt),p(.247,.352,.138,gilt)],
      [p(.239,.331,.153,gilt),p(.239,.334,.152,gilt),p(.241,.341,.148,gilt),
        p(.245,.346,.143,gilt),p(.248,.355,.137,gilt)],
    ];
    metal.patch(copper,ridge,{flat:true,flip:s<0});
    metal.tube(copper,[
      at(.042,.061,.342,.007),at(.086,.157,.312,.013,gilt),at(.128,.211,.269,.013),
      at(.209,.281,.195,.012,gilt),at(.247,.351,.141,.002,gilt),
    ],5);
    metal.tube(gilt,[
      at(.072,.079,.333,.003),at(.143,.132,.292,.009,gilt),at(.179,.174,.256,.007),
      at(.154,.193,.269,.008),at(.14,.17,.286,.007,gilt),at(.149,.158,.287,.002,gilt),
    ],4);
    metal.tube(gilt,[at(.053,.051,.354,.004),at(.111,.131,.311,.007,gilt),
      at(.121,.176,.294,.007),at(.148,.193,.273,.008,gilt),
      at(.173,.181,.267,.006),at(.167,.166,.272,.004,gilt)],4);
    metal.tube(rust,[at(.128,-.072,.304,.003),at(.176,-.061,.253,.009),
      at(.207,-.041,.206,.013),at(.214,-.025,.191,.007),at(.208,-.018,.19,.003)],4);
    metal.tube(copper,[at(.202,.107,.238,.011),at(.232,.113,.209,.016,gilt),
      at(.245,.136,.185,.008),at(.236,.147,.196,.003)],4);
  }
  metal.tube(gilt,[[0,.261,.226,.006],[0,.12,.309,.02],[0,.027,.346,.016],
    [0,-.109,.429,.014],[0,-.227,.459,.011],[0,-.364,.459,.002]],5);
  gem(metal,rust,0,.133,.312,.054,.106,.027);
  crystal(paint(head).light,[amber,rust,hot],0,.129,.337,.019,.041,4);
}

function crest({head,paint,before}) {
  const crown=fabricJoint(head,'raven_crest',0,.168,-.081);
  const {cloth}=paint(crown);
  cloth.stack(onyx,[[-.381,.174,.156,-.05],[-.201,.291,.232,-.062],
    [.013,.28,.264,-.062],[.129,.189,.238,-.041],[.167,.083,.131,-.074]],10);
  for(let i=-3;i<=3;i++){
    const f=Math.abs(i)/3;
    feather(cloth,quills[(i+4)%4],[i*.052,.041,.169-.031*f],
      [i*.139,.436-.267*f-.043*Math.sin(i*3.84),-.615+.132*f],.104,[i*.28,1,0],1.218,-.234);
  }
  for(const s of sides)for(let i=0;i<8;i++){
    const t=i/7;
    feather(cloth,quills[(i+2)%4],[s*(.197+.037*t),.1-.36*t,.114-.048*t],
      [s*(.478+.048*Math.sin(t*3)),.144-.571*t+.081*Math.sin(i*3.861),-.584+.227*t],
      .108,[s,.93-t,.438],.644,s*.463);
    if(i<6)feather(cloth,quills[(i+1)%4],[s*.107,.04-.263*t,-.094],
      [s*(.3+.064*Math.sin(t*5)),.096-.612*t,-.611+.053*t],.141,
      [s,.671-t,-.614],.324,-s*.351);
  }
  for(const s of sides)for(let i=0;i<5;i++){
    feather(cloth,quills[(i+2)%4],[s*(.121+.034*i),.139-.079*i,.169-.026*i],
      [s*(.435+.037*i),.219-.157*i+.054*Math.cos(i*5),-.431+.053*i],
      .114,[s,.617-i*.257,.773],.607,s*.498);
  }
  for(let i=0;i<5;i++)feather(cloth,quills[(i+1)%4],[(i-2)*.074,.116,-.192],
    [(i-2)*.131,-.232+Math.sin(i*2)*.088,-.631],.117,[0,.28,-1],.846);
  before.push(({breath,step,walk,wind,strike,spell,surge,down})=>{
    crown.rotation.set(.061-.151*step+.181*wind-.207*strike+.153*spell+.16*down,
      -.092*walk+.039*breath,-.062*walk-.079*surge);
    crown.scale.x=1+.139*spell+.046*wind;
  });
}

function mantle(rig) {
  const {paint,body,before,pair,livery}=rig;
  tunic(rig,{shirt:midnight,hem:onyx,sash:livery.flag,edge:copper,width:.919,length:.149});
  const {cloth,metal}=paint(body);
  const collar=fabricJoint(body,'night_collar',0,.42,-.02);
  const trim=paint(collar);
  const edge=(a,i)=>.113*Math.sin(a)**2*i/4-.09*Math.cos(a);
  trim.cloth.stack(onyx,[
    [-.051,.337,.284],[.082,.341,.269],[.119,.319,.26],
    [.137,.321,.269,0,0,copper],[.209,.408,.282,0,0,plum],
  ],14,{arc:TAU-1.412,start:.706,warp(p,a,i){p[1]+=edge(a,i);}});
  trim.metal.tube(copper,Array.from({length:15},(_,i)=>{
    const a=.706+(TAU-1.412)*i/14;
    return [.408*Math.sin(a),.211+edge(a,4),.282*Math.cos(a),.015];
  }),5);
  for(const s of sides) {
    cloth.tube(0x5a2e30,[[s*.268,.48,.103,.067,.041],[s*.117,.367,.239,.066,.037],
      [-s*.089,.249,.199,.062,.026],[-s*.214,.121,.123,.044,.029]],6);
    metal.tube(copper,[[s*.283,.464,.114,.013],[s*.123,.311,.275,.012],
      [-s*.109,.195,.208,.013],[-s*.19,.131,.156,.013]],4);
    for(let i=0;i<4;i++) {
      const a=.852+i*.179;
      trim.metal.tube(i%2?rust:copper,[
        [s*.317*Math.sin(a),.079+edge(a,1),.274*Math.cos(a),.005],
        [s*.397*Math.sin(a),.174+edge(a,4),.276*Math.cos(a),.013],
        [s*.41*Math.sin(a+.114),.18+edge(a+.114,4),.29*Math.cos(a+.114),.005],
        [s*.408*Math.sin(a+.112),.145+edge(a+.112,4),.29*Math.cos(a+.112),.004],
      ],4);
    }
  }
  gem(metal,copper,0,.329,.282,.112,.134,.046);
  crystal(paint(body).light,[dusk,plum,0xffdafa],0,.334,.319,.044,.081);
  const wings=fabricJoint(body,'raven_mantle',0,.429,-.127);
  const back=paint(wings);
  for(const s of sides) {
    for(let i=0;i<6;i++){
      const f=i/5;
      feather(back.cloth,quills[i%4],[s*(.088+.238*f),.082,-.066],
        [s*(.111+.599*f),-1.046+.719*f,-.61+.086*f],
        .14,[s*f,.27,-1],.968,s*.231);
      feather(back.cloth,quills[(i+2)%4],[s*(.03+.18*f),.109,.01],
        [s*(.117+.652*f),-.526+.354*f,-.589+.113*f],.157,
        [s*f,.527,-1],.616,-s*.624);
    }
  }
  for(const {arm,s} of pair) {
    const cap=fabricJoint(arm,'down',.052*s,0,0);
    const shoulder=paint(cap);
    shoulder.cloth.stack(livery.flag,[[-.239,.141],[-.174,.143],[-.146,.142,undefined,0,0,copper]],8);
    for(let i=0;i<9;i++) {
      const a=TAU*i/9, x=Math.sin(a),z=Math.cos(a);
      feather(shoulder.cloth,quills[i%4],[0,.082,0],
        [s*.194+x*.296,-.173+s*x*.162,z*.271-.089],.114,[x,.782,z],.74,s*.461);
    }
    shoulder.metal.tube(copper,[[0,.121,.081,.012],[s*.167,.116,.082,.022],
      [s*.334,.077,.012,.011],[s*.44,.038,-.054,.003]],5);
  }
  for(const s of sides){
    const fin=(x,y,z,c)=>[s*x,y,z,c];
    back.metal.facet(copper,[
      fin(.006,-.411,-.629,gilt),fin(.107,-.49,-.58,copper),
      fin(.33,-.354,-.596,rust),fin(.107,-.589,-.581,gilt),
      fin(.031,-.719,-.574,rust),fin(0,-.761,-.634,copper),
    ],fin(.053,-.515,-.642,gilt));
  }
  crystal(back.light,[dusk,0x56397a,0xf8c9ff],0,-.497,-.659,.049,.109);
  before.push(({walk,step,wind,strike,spell,surge,down})=>{
    wings.rotation.set(.083+.347*step+.18*spell+.184*strike-.498*down,.104*walk-.138*wind,.116*walk);
    wings.scale.set(1+.411*spell+.137*surge,.953+.132*wind,1+.117*step);
  });
  for(const s of sides) {
    const hip=fabricJoint(rig.pelvis,'quill_tassets',s*.238,.013,.027);
    const trim=paint(hip);
    for(let i=0;i<4;i++){
      const a=i*.668;
      feather(trim.cloth,quills[i],[s*.01,-.001,Math.cos(a)*.077],
        [s*(.073+Math.sin(a)*.199),-.233-i*.032,Math.cos(a)*.262],.107,
        [s*Math.sin(a),.176,Math.cos(a)],.53);
    }
    trim.metal.tube(copper,[[s*.041,-.034,.091,.012],[s*.068,-.079,.189,.031],
      [s*.091,-.173,.21,.017],[s*.103,-.244,.221,.003]],4);
  }
  coatTails(rig,{hue:plum,lining:midnight,trim:0x785f87,width:.381,length:.397,gap:1.124,folds:4});
}

function talons(rig) {
  const {paint,pair,before}=rig;
  for(const {s,hand,shin} of pair){
    const boot=paint(shin);
    const at=(x,y,z,r)=>[s*x,y,z,r];
    boot.metal.tube(copper,[at(.009,-.348,.119,.002),at(.046,-.217,.128,.014),
      at(.084,-.132,.114,.022),at(.112,-.074,.094,.019),at(.141,.036,.082,.003)],5);
    gem(boot.metal,rust,s*.031,-.164,.131,.069,.137,.036,5);
    gem(boot.metal,copper,s*.031,-.139,.159,.042,.107,.021,5);
    feather(boot.cloth,quills[0],[s*.083,-.273,.008],[s*.198,.026,-.061],.091,[s,.41,.51],.643);
    const grip=joint(hand,s<0?'weapon':'recall_blade');
    const {cloth,metal}=paint(grip);
    cloth.stack(midnight,[[-.207,.051],[-.139,.047],[.129,.049],[.188,.041]],6);
    gem(metal,copper,0,-.196,0,.067,.095,.064,5);
    gem(metal,rust,0,.171,0,.143,.088,.076,5);
    const jewel=joint(grip,'quill_jewel',0,.172,.061);
    crystal(paint(jewel).light,[dusk,0x493567,0xfff9ff],0,0,0,.044,.081,4);
    const cut=joint(grip,'sharp_quill');
    // The earned strike shows on the blade until a hit consumes it.
    for(const v of sides) {
      paint(cut).light.patch(dusk,[
        [[.008*s,.29,.052*v],[.036*s,.299,.059*v,0xffe0ff]],
        [[.081*s,.443,.051*v],[.122*s,.452,.058*v]],
        [[.09*s,.638,.049*v],[.131*s,.643,.039*v,0xffedfc]],
        [[.033*s,.796,.021*v],[.061*s,.803,.026*v]],
        [[-.064*s,.929,.004*v],[-.058*s,.922,.004*v,0xfff9f8]],
      ]);
    }
    before.push(({sharp,wind,down})=>{
      jewel.scale.setScalar(sharp ? 1.694+.263*wind : 1);
      cut.scale.setScalar(sharp ? 1-down : .001);
    });
    for(const v of sides) {
      metal.tube(copper,[[0,.142,0,.043],[v*.163,.137,0,.054],
        [v*.239,.224,0,.024],[v*.254,.327,0,.004]],5);
      const chord=(t,x,w,d,c)=>[-1,-.667,-.108,.661,1].map((u,j)=>[
        s*(x+w*u),t,v*d*(1-Math.abs(u)),
        [silver,steel,c,rust,gilt][j],
      ]);
      metal.patch(copper,[
        chord(.176,0,.069,.046,copper),chord(.261,.029,.109,.058,gilt),
        chord(.416,.091,.117,.052,edge),chord(.641,.119,.101,.042,plum),
        chord(.78,.069,.074,.027,steel),chord(.932,-.066,.003,.001,silver),
      ],{flat:true,flip:s*v<0});
    }
    joint(grip,s<0?'socket_muzzle':'socket_ability',-.044*s,.891,0);
  }
}

function dance({body,head,pelvis,left,right,before}) {
  before.push(q=>{
    const {skill,step,walk,wind,strike,loose,spell,surge,breath}=q;
    const cut=skill==='raven_step'?spell:0;
    const retreat=skill==='wing_recall'?spell:0;
    const drop=spell-cut-retreat;
    const poise=drop*ease(.57,.74,q.cast);
    const land=drop*ease(.74,.49,q.cast);
    const draw=wind+.69*poise;
    const thrust=strike+.451*cut+land;
    const flourish=retreat*surge;
    pelvis.position.y-=.052+.056*step+.083*wind+.126*cut+.127*flourish-.178*poise+.114*land;
    body.position.copy(pelvis.position);
    body.rotation.x+=.106+.059*step+.069*draw+.185*thrust+.161*cut;
    body.rotation.y+=-.367-.71*draw+.92*thrust+.441*loose-1.081*flourish;
    body.rotation.z+=-.127*draw+.159*thrust+.171*cut;
    head.rotation.y-=.819*body.rotation.y;
    head.rotation.x-=.158+.156*cut+.063*step;
    left.elbow.set(.881,-.581,-.51);
    right.elbow.set(-.849,-.613,-.616);
    reach(right.hand,-.521-.091*walk-.114*draw+.398*thrust-.093*land+.264*loose-.149*retreat,
      .969-.089*walk+.026*breath+.442*draw+.204*thrust+.223*cut+.233*flourish+.367*poise-.186*land,
      .357-.161*walk-.553*draw+.414*thrust-.069*loose+.21*cut-.408*flourish,
      .917+.138*walk-1.246*draw+.695*thrust+.217*cut+.137*retreat+.088*land,
      -.369+.273*draw+.489*thrust+.706*loose-.53*retreat+.416*land,.687-.267*draw-.604*thrust-.601*cut-.138*land);
    reach(left.hand,.438+.076*walk-.243*draw+.201*thrust-.217*flourish+.191*poise-.312*land,
      1.114+.139*walk+.017*breath+.119*draw-.151*thrust+.478*poise+.127*retreat+.211*land,
      .412+.163*walk+.219*draw-.446*thrust-.355*cut+.34*flourish+.587*land,
      .294-.149*walk+.613*draw-.916*thrust-.58*cut+.978*retreat+2.246*land-.861*poise,
      .337-.837*draw+.194*thrust+.163*poise-.569*flourish-1.034*land,
      -.461+.166*draw-.469*thrust-.696*cut+.936*flourish+1.134*land);
  });
}

export function raven(foe) {
  const rig=figure('corvin',foe,{hip:.892,span:.302,shoulder:.487,neck:.821,
    upper:.364,fore:.378,thigh:.42,shin:.421,ankle:.122,stance:.191,step:.494,scale:1.097});
  mask(rig);
  crest(rig);
  boots(rig,{trousers:onyx,upper:midnight,toe:plum,shin:midnight,cuff:copper,width:1.044});
  sleeves(rig,{shirt:midnight,bracer:plum,trim:copper,width:.984});
  gloves(rig,{palm:onyx,fingers:0x432b3a,cuff:copper,width:.933});
  mantle(rig);
  talons(rig);
  dance(rig);
  return rig.finish();
}
