import { figure, reach, ease } from './rig.js';
import { fabricJoint, joint, shade, sides, TAU } from './sculpt.js';
import { sleeves, gloves, boots, tunic, gem, steel, silver } from './tailor.js';
import { feather } from './feathers.js';
import { coatTails } from './regalia.js';
import { crystal } from './inlays.js';

const midnight=0x171526, plum=0x352546, onyx=0x0f1020, edge=0x65598d;
const rust=0x682c23, copper=0xd87433, gilt=0xffbd6b;
const quills=[
  [0x141224,0x212038,0x664683],[0x141429,0x221731,0x573670],
  [0x0e1424,0x181a32,0x475580],[0x141023,0x271632,0x442d63],
];
const amber=0xff9e2f, hot=0xffefa0, dusk=0xaf69ff;

// A continuous recurved ridge runs from the forehead to the beak.
// Polished edges frame a darker oxidised field and a deep slit for the eye.
function mask({head,paint,before}) {
  const {cloth,metal}=paint(head);
  cloth.stack(midnight,[
    [-.268,.099,.097,.053],[-.231,.153,.159,.033],[-.138,.204,.207,.013],
    [-.03,.246,.23],[.073,.264,.239],[.18,.251,.196],[.274,.151,.144],
  ],12,{caps:false});
  for(const s of sides) {
    const p=(x,y,z,color=rust)=>[s*x,y,z,color];
    const at=(x,y,z,r,color=copper)=>[s*x,y,z,r,r,color];
    // Taper the jaw under the cheek guard. A hint of skin and a short
    // crease are visible behind the lower edge, clearest in profile.
    cloth.patch(0x783c2c,[
      [p(.019,-.254,.142,onyx),p(.117,-.226,.131,0x522e2c),p(.149,-.184,.072,onyx)],
      [p(.021,-.173,.219,rust),p(.124,-.18,.192,0x894728),p(.177,-.116,.126,0x452223)],
      [p(.031,-.061,.243,onyx),p(.139,-.054,.212,rust),p(.184,-.042,.145,onyx)],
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
    // Engrave a pair of curling flourishes beneath each eye. The tiny
    // shadow edge keeps the gilt stroke visible in a bright light.
    const gild=rows=>metal.patch(gilt,rows.map(([x,y,z,w])=>[
      p(x,y-w,z,rust),p(x,y,z+.003,gilt),p(x,y+w,z,copper),
    ]),{flip:s<0});
    gild([[.032,-.213,.427,.002],[.052,-.149,.401,.007],[.083,-.105,.357,.006],
      [.098,-.08,.329,.004],[.102,-.052,.309,.006],[.089,-.058,.326,.005],
      [.086,-.069,.335,.004],[.094,-.071,.329,.002]]);
    gild([[.135,-.068,.283,.003],[.173,-.039,.248,.009],[.21,-.024,.202,.007],
      [.227,.012,.175,.005],[.207,.008,.198,.006],[.207,-.002,.203,.001]]);
    const eye=joint(head,s>0?'eye_l':'eye_r',s*.137,.037,.265,0,.583*s,.417*s);
    const gaze=paint(eye);
    const edge=(x,y,z,color)=>[s*x,y,z,color];
    gaze.cloth.facet(onyx,[edge(-.106,0,-.015),edge(-.037,-.042,-.002),
      edge(.044,-.041,-.008),edge(.162,.021,-.054),edge(.06,.043,-.014),
      edge(-.063,.033,-.003)],edge(0,0,.013));
    gaze.light.facet(amber,[edge(-.07,-.01,.018,rust),edge(.014,-.016,.024,amber),
      edge(.082,.002,.012,rust),edge(.016,.012,.026,hot),edge(-.026,.01,.021,hot)],
    edge(.008,0,.032,hot));
    before.push(({wind,strike,spell,hurt,down,sharp})=>{
      eye.scale.x=1+(sharp?.156:0);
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
    feather(cloth,quills[(i+4)%4],[i*.052,.047,.184-.031*f],
      [i*.132-.121,.456-.283*f-.077*Math.sin(i*3.84),-.712+.227*f],.091,[i*.28,1,0],1.219,-.341);
  }
  for(const s of sides)for(let i=0;i<8;i++){
    const t=i/7;
    feather(cloth,quills[(i+2)%4],[s*(.197+.037*t),.1-.36*t,.114-.048*t],
      [s*(.409+.041*Math.sin(t*3)),.144-.569*t+.083*Math.sin(i*3.861),-.511+.157*t],
      .108,[s,.93-t,.438],.644,s*.463);
    if(i<4)feather(cloth,quills[(i+1)%4],[s*.107,.04-.263*t,-.094],
      [s*(.3+.064*Math.sin(t*5)),.096-.612*t,-.611+.053*t],.141,
      [s,.671-t,-.614],.324,-s*.351);
  }
  for(const s of sides)for(let i=0;i<5;i++){
    feather(cloth,quills[(i+2)%4],[s*(.121+.034*i),.139-.079*i,.169-.026*i],
      [s*(.394+.031*i),.264-.156*i+.089*Math.cos(i*5),-.468+.058*i],
      .114,[s,.617-i*.257,.773],.607,s*.498);
  }
  for(let i=0;i<5;i++)feather(cloth,quills[(i+1)%4],[(i-2)*.074,.116,-.192],
    [(i-2)*.131,-.232+Math.sin(i*2)*.088,-.631],.117,[0,.28,-1],.846);
  // Narrow temple quills lift above the copper points. Interleave
  // the nape below them so the plume reads equally well from behind.
  for(const s of sides) {
    feather(cloth,quills[2],[s*.089,.066,.191],[s*.369,.305,-.313],.084,[s,.51,.581],.94,s*.13);
    feather(cloth,quills[1],[s*.106,.087,-.154],[s*.201,.133,-.704],.148,[s*.36,.86,-.511],.476,-s*.183);
    feather(cloth,quills[0],[s*.132,.013,-.29],[s*.169,-.334,-.574],.124,[s*.31,.18,-1],.753,s*.301);
  }
  feather(cloth,quills[2],[.083,.107,-.127],[-.086,.063,-.694],.176,[0,.735,-.917],.49,-.316);
  const tips=fabricJoint(crown,'crest_tips',0,.079,-.162);
  paint(crown).bend={child:tips,weight:(_,y,z)=>ease(.146,.649,-z+.083*y)};
  before.push(({time,motion,breath,step,walk,wind,strike,spell,surge,down,skill})=>{
    const furl=skill==='raven_step'?spell:0;
    const lift=motion*Math.cos(time*3.44);
    crown.rotation.set(.061-.114*step+.152*wind-.137*strike+.108*spell+.16*down,
      -.076*walk+.039*breath,-.061*walk-.079*surge);
    tips.rotation.set(.047*lift+.163*wind-.146*strike-.217*furl-.098*step,
      .076*lift+.263*walk-.251*surge,.133*walk-.146*surge);
    tips.scale.x=1+.198*spell+.117*wind-.261*furl;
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
    // Inner facing and beaded gold trim follow the raised collar.
    const lip=(u,v,d,c)=>[s*u,v,d,c];
    trim.metal.patch(rust,[
      [lip(.227,-.015,.178,onyx),lip(.281,.066,.134,plum),lip(.376,.106,.031,rust)],
      [lip(.213,.026,.211,rust),lip(.327,.192,.167,plum),lip(.407,.301,.043,plum)],
      [lip(.211,.036,.221,copper),lip(.327,.207,.171,copper),lip(.407,.314,.059,gilt)],
      [lip(.209,.057,.212,onyx),lip(.323,.219,.163,rust),lip(.403,.332,.051,onyx)],
    ],{flip:s<0});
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
    for(let i=0;i<7;i++) {
      const a=TAU*i/7, x=Math.sin(a),z=Math.cos(a);
      feather(shoulder.cloth,quills[i%4],[0,.082,0],
        [s*.194+x*.296,-.173+s*x*.162,z*.271-.089],.139,[x,.782,z],.74,s*.461);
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
  const train=fabricJoint(wings,'pinions',0,-.282,-.246);
  back.bend={child:train,weight:(_,y,z)=>ease(.247,.844,-y-.194*z)};
  before.push(q=>{
    const {time,motion,walk,step,wind,strike,spell,surge,down,skill}=q;
    const recall=skill==='wing_recall'?spell:0;
    const dart=skill==='raven_step'?spell:0;
    wings.rotation.set(.063+.218*step+.168*spell+.131*strike-.42*down,.093*walk-.103*wind,.079*walk);
    wings.scale.x=1+.36*spell+.183*surge+.157*recall;
    train.rotation.set(.216*step+.181*dart+.109*strike+.061*Math.sin(time*3.44)*motion,
      .252*walk-.431*recall,-.175*wind+.239*strike+.211*walk-.341*recall);
    train.scale.set(1+.151*surge,.976+.149*wind,1+.123*step);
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
    const {skill,step,spell,surge,breath,loose}=q;
    // His basic strike has a 140 ms windup. Start the cut
    // early enough to cross the target smoothly on the release tick.
    const swing=ease(.115,.991,q.charge);
    const wind=ease(0,.33,q.charge)*(1-swing)*q.weight;
    const strike=Math.max(q.hold,q.weight*swing);
    const dash=skill==='raven_step'?spell:0;
    const retreat=skill==='wing_recall'?spell:0;
    const turn=retreat*surge;
    const drop=spell-dash-retreat;
    const land=drop*ease(.116,.439,1-q.cast);
    const rise=drop-land;
    const steady=Math.max(wind,strike,spell);
    const walk=q.walk*(1-steady);
    const run=step*(1-steady);
    pelvis.position.y-=.052+.043*run+.048*wind+.131*dash+.09*turn-.191*rise+.154*land;
    body.position.copy(pelvis.position);
    body.rotation.x+=.098+.041*run+.107*wind+.189*strike+.329*dash+.203*land-.168*step*steady+.147*q.hurt*steady;
    body.rotation.y=body.rotation.y*(1-steady)-.244-.376*wind+.668*strike+.251*loose+
      .233*dash-.162*retreat-.58*turn+.29*land;
    body.rotation.z=body.rotation.z*(1-.647*steady)-.086*wind+.092*strike-.127*dash+.085*turn;
    head.rotation.y-=.813*body.rotation.y;
    head.rotation.x-=.147+.201*dash+.058*run-.094*step*steady+.089*land;
    right.foot.position.y+=.214*rise;
    left.foot.position.y+=.171*rise;
    left.elbow.set(.832,-.383,-.921);
    right.elbow.set(-.831,-.346,-.812);

    // Stab with the right, sweep wide on the dash, lead with the left on
    // recall. For the finisher keep the right blade below the returning
    // left one so their crescent edges clear as they cross.
    reach(right.hand,-.574-.071*walk-.103*wind+.44*strike+.118*loose-.016*dash-.067*turn+.201*land,
      .934-.058*walk+.026*breath+.229*wind+.269*strike-.093*loose-.043*dash+
        .114*retreat+.073*turn+.701*rise-.118*land,
      .377-.131*walk-.021*wind+.381*strike-.133*loose+.256*dash-.211*turn+.063*rise+.323*land,
      .878+.132*walk-.429*wind+.579*strike+.234*loose+.056*dash+.224*turn-.986*rise+.951*land,
      -.338-.16*wind+.405*strike+.597*loose-.231*dash-.618*turn+.112*rise+1.24*land,
      .693+.281*wind-.606*strike+.084*dash-.301*turn-.291*rise-.648*land);
    reach(left.hand,.463+.059*walk-.066*wind+.178*strike+.166*dash-.021*retreat-.231*turn+
        .134*rise-.104*land,
      1.096+.097*walk+.017*breath+.141*wind-.151*strike-.121*dash-.061*retreat+
        .548*rise+.034*land,
      .432+.117*walk+.118*wind-.341*strike-.113*dash+.134*retreat+.152*turn+.021*rise+.197*land,
      .291-.149*walk+.263*wind-1.286*strike+.246*dash+1.271*retreat-.551*rise+1.36*land,
      .336+.068*wind-.157*strike+.343*dash-.786*turn-.28*rise-1.453*land,
      -.517-.249*wind-.189*strike-.719*dash+.913*turn+.189*rise+.436*land);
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
