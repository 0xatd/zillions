import { ease, figure, reach } from './rig.js';
import { joint, mix, shade, sides } from './sculpt.js';
import { gem } from './tailor.js';
import { leaf } from './botany.js';
import { crystal } from './inlays.js';
import { scale } from './basalt.js';
import { weatherStone } from './mineral.js';

const slate=0x54433b, granite=0x786254, ridge=0xac8465, deep=0x2e2525, crack=0x181a20;
const bronze=0xad7132, edge=0xebad47, patina=0x754126, sand=0xeeb468;
const cyan=0x30ffe0, aqua=0x199585, jade=[cyan,0x278875,0xbefff3], shine=0xe4ffda;
const ivy=0x637016, moss=0x96b42b, lime=0xb2d63c;

// Blocks have a broken bevel around each edge. Broad planar shading
// distinguishes old bronze facing from the darker granite underneath.
function block(layer,c,x,y,z,w,h,d,phase=0) {
  const b=.731;
  const ring=[[b,1],[1,b],[1,-b],[b,-1],[-b,-1],[-1,-b],[-1,b],[-b,1]];
  const slice=(r,v,hue)=>ring.map(([u,t],i)=>{
    const chip=Math.sin(i*4.177+phase)*.093;
    const f=r*(.96+chip*.518);
    return [x+w*u*f,y+h*(v+chip),z+d*t*f,shade(hue,.897+chip+Math.sin(i*3.814+phase)*.149)];
  });
  layer.patch(c,[slice(.846,-.996,shade(c,.61)),slice(1,-.742,c),
    slice(1,.701,c),slice(.86,.953,shade(c,1.231))],{closed:true,caps:true,flat:true});
}

// Little mats of chipped turf catch on shelves facing the sky. Vary
// the leaf heights by hand so the silhouette keeps its hard corners.
function tuft({cloth},x,y,z,r,tilt=0) {
  const base=[x,y,z];
  r*=1.241;
  scale(cloth,ivy,base,[0,1,.04],r,r*.86,r*.528,tilt);
  scale(cloth,moss,[x+r*.392,y+r*.31,z-r*.09],[.096,.96,.19],r*.751,r*.641,r*.319,tilt+.23,5);
  for(let i=0;i<5;i++) {
    const a=2.39996*i+tilt;
    const p=[x+Math.cos(a)*r*.871,y+r*(i%2?.729:1.137),z+Math.sin(a)*r*.944];
    leaf(cloth,[ivy,moss,lime][i%3],base,p,r*.263,[Math.cos(a),.31,Math.sin(a)]);
  }
}

function visor(rig) {
  const {paint,head,before}=rig;
  const helm=paint(head);
  const {metal,cloth}=helm;
  block(cloth,crack,0,-.013,.017,.279,.254,.274,.71);
  block(cloth,granite,0,.201,-.009,.309,.172,.29,.17);
  block(metal,patina,0,.304,-.029,.247,.117,.249,.39);
  block(cloth,slate,0,-.072,-.212,.283,.234,.132,.496);
  metal.tube(patina,[[-.207,.017,-.33,.023],[0,-.101,-.359,.038],[.212,.016,-.334,.026]],5);
  metal.tube(sand,[[-.2,.048,-.318,.009],[0,-.059,-.349,.016],[.207,.048,-.319,.009]],4);
  metal.tube(deep,[[.018,.123,.309,.014],[-.066,.249,.283,.013],
    [-.034,.372,.212,.011],[-.013,.402,.12,.007]],4);
  for(const s of sides) {
    block(cloth,slate,s*.274,-.102,-.049,.097,.224,.249,.361*s);
    block(metal,bronze,s*.321,.042,-.116,.083,.156,.109,.841*s);
    // Each half of the mask turns inward, framing a narrow black
    // channel. The deep return at the temple makes the slit visible in profile.
    const brow=[
      [s*.007,.021,.361],[s*.293,.072,.298],[s*.254,.231,.263],
      [s*.027,.183,.331],
    ];
    const cheek=[
      [s*.024,-.297,.347],[s*.199,-.234,.304],[s*.273,-.049,.282],
      [s*.033,-.061,.343],
    ];
    metal.patch(patina,[brow,brow.map(([x,y,z])=>[x,y,z-.142])],{closed:true,flat:true});
    metal.facet(bronze,brow,[s*.169,.121,.353,edge]);
    metal.facet(bronze,cheek,[s*.151,-.143,.362,ridge]);
    metal.patch(edge,[brow.slice(0,2),[[s*.01,.009,.332],[s*.276,.046,.271]]]);
    metal.patch(patina,[cheek,cheek.map(([x,y,z])=>[x,y,z-.107])],{closed:true,flat:true});
    const temple=[[s*.247,-.245,.132],[s*.311,-.013,.166],[s*.312,.127,.198],[s*.259,.219,.182]];
    metal.patch(bronze,[temple,[
      [s*.199,-.234,.304],[s*.273,-.049,.282],[s*.293,.072,.298],[s*.254,.231,.263],
    ]],{flat:true});
    metal.tube(ridge,[[s*.209,-.213,.289,.022],[s*.239,-.011,.293,.012],
      [s*.284,.07,.286,.014]],4);
    metal.tube(bronze,[[s*.281,.014,.231,.016],[s*.274,.243,.24,.028],
      [s*.227,.33,.209,.022],[s*.217,.372,.088,.012]],5);
    metal.tube(edge,[[s*.018,.033,.36,.012],[s*.161,.061,.337,.014],[s*.292,.089,.294,.009]],4);
    metal.tube(edge,[[s*.039,-.277,.35,.009],[s*.041,-.077,.348,.013],
      [s*.236,-.05,.283,.012]],4);
    const slit=joint(head,s>0?'eye_l':'eye_r',s*.141,-.005,.302,-.054,s*.197,s*.123);
    const eye=paint(slit);
    eye.light.facet(aqua,[[s*.121,.033,-.021],[s*.072,-.015,.011],[-s*.078,-.036,.023],
      [-s*.031,.031,.018]],[s*.011,-.006,.035,cyan]);
    eye.light.facet(shine,[[-s*.067,-.019,.034],[s*.081,.024,.026],
      [s*.053,-.009,.027]],[0,.008,.043]);
    before.push(q=>{
      slit.scale.y=Math.max(.031,1+.19*q.wind+.26*q.spell-.514*q.hurt-.98*q.down);
    });
    metal.tube(bronze,[[s*.244,.068,.271,.039],[s*.318,.126,.149,.061],[s*.31,.109,-.271,.034]],5);
    cloth.tube(crack,[[s*.213,.194,.259,.009],[s*.193,.262,.274,.011],
      [s*.109,.301,.252,.006]],4);
  }
  gem(metal,edge,0,.182,.343,.121,.159,.056,4);
  const stone=joint(head,'brow_core',0,.181,.389);
  crystal(paint(stone).light,jade,0,0,0,.071,.116,4);
  before.push(q=>stone.scale.setScalar(1+.167*q.draw+(q.fault ? .224 : 0)+.106*q.surge-.697*q.down));
  tuft(helm,-.139,.399,-.023,.106);
  tuft(helm,-.222,.341,.11,.062,2.4);
}

function citadel(rig) {
  const {paint,body,pelvis,before,livery}=rig;
  const chest=paint(body);
  const {metal,cloth,light}=chest;
  block(cloth,granite,0,.053,-.013,.39,.239,.307,.129);
  block(cloth,slate,0,.374,-.019,.554,.283,.381,.8);
  block(metal,patina,0,.571,-.036,.403,.116,.331,.91);
  block(cloth,crack,0,.633,.031,.21,.163,.16,.3);
  block(paint(pelvis).cloth,slate,0,-.079,-.051,.397,.173,.29,.465);
  const sidesOfChest=[];
  for(const s of sides){
    const slab=joint(body,s>0?'rib_l':'rib_r',s*.243,.386,.171,0,.123*s,.376*s);
    sidesOfChest.push({s,slab});
    const vest=paint(slab);
    block(vest.metal,bronze,0,0,.109,.281,.113,.122,s*.26);
    block(vest.metal,edge,0,.101,.104,.282,.024,.131,s*.26);
    block(vest.cloth,granite,.012,-.174,.056,.209,.073,.096,s*.57);
    block(metal,livery.flag,s*.234,.412,-.347,.096,.167,.054,.617*s);
    metal.tube(patina,[[s*.113,.633,.137,.061],[s*.263,.606,.265,.074],
      [s*.347,.566,.209,.067],[s*.486,.478,.106,.04]],6);
    metal.tube(edge,[[s*.286,.569,.297,.021],[s*.407,.514,.261,.019],
      [s*.477,.424,.224,.007]],4);
    metal.tube(edge,[[s*.036,.111,-.354,.024],[s*.126,.201,-.371,.014],[s*.149,.343,-.365,.011]],4);
    cloth.tube(crack,[[s*.062,.026,-.31,.003],[s*.146,.045,-.312,.011],
      [s*.177,-.006,-.298,.012],[s*.213,-.05,-.284,.005]],4);
    metal.tube(edge,[[s*.05,.022,.296,.027],[s*.227,.054,.292,.036],[s*.386,.128,.231,.024]],5);
    metal.tube(patina,[[s*.027,.126,-.334,.049],[s*.252,.161,-.373,.067],[s*.452,.337,-.231,.058]],5);
    light.tube(aqua,[[s*.129,.274,.364,.02],[s*.233,.279,.337,.029],[s*.361,.323,.318,.014]],4);
    gem(metal,edge,s*.239,.428,-.414,.049,.079,.037,4);
    metal.tube(edge,[[s*.027,.478,-.399,.017],[s*.114,.619,-.324,.018],
      [s*.277,.622,-.258,.018]],5);
    metal.tube(bronze,[[s*.266,.156,-.394,.023],[s*.212,.255,-.412,.021],
      [s*.249,.309,-.408,.019]],4);
  }
  gem(metal,edge,0,.436,-.371,.111,.156,.047,4);
  gem(light,aqua,0,.433,-.417,.072,.121,.026,4);
  gem(metal,patina,0,.356,.379,.191,.238,.078,4);
  const clasp=paint(pelvis);
  block(clasp.metal,patina,0,-.121,.213,.209,.141,.111,.315);
  for(const s of sides){
    block(clasp.metal,bronze,s*.21,-.103,-.318,.123,.046,.051,s*.219);
    gem(clasp.metal,edge,s*.217,-.089,-.37,.056,.06,.029,4);
  }
  gem(clasp.metal,edge,0,-.112,.326,.106,.121,.034,4);
  gem(clasp.light,livery.flag,0,-.103,.355,.079,.093,.014,4);
  gem(metal,edge,0,.356,.401,.152,.203,.084,4);
  const heart=joint(body,'heartstone',0,.361,.458);
  crystal(paint(heart).light,jade,0,0,0,.103,.157,4);
  joint(body,'socket_ability',0,.334,.52);
  before.push(q=>{
    const split=.081*q.wind+.064*q.draw+.091*q.spell;
    for(const {s,slab} of sidesOfChest)slab.position.x=s*(.243+split);
    heart.scale.setScalar(1+.091*q.breath+.406*q.wind+.326*q.spell-.721*q.down);
  });
  tuft(chest,-.316,.626,-.19,.173);
  tuft(chest,.344,.637,-.261,.111,1.836);
}

function foundations({pair,paint,build}){
  for(const {s,thigh,shin,foot} of pair) {
    const top=paint(thigh), lower=paint(shin), base=paint(foot);
    block(top.cloth,granite,0,-.121,-.013,.202,.231,.201,.642*s);
    block(lower.cloth,slate,0,-.144,-.018,.21,.236,.212,.453*s);
    block(lower.metal,bronze,0,-.062,.148,.189,.161,.106,.622*s);
    block(lower.cloth,deep,0,-.239,0,.219,.049,.224,s*.76);
    block(lower.metal,patina,0,-.081,-.182,.167,.056,.064,s*.118);
    gem(lower.light,aqua,0,-.087,-.233,.067,.058,.022,4);
    block(base.cloth,slate,0,-.021,.067,.231,.147,.328,s*.565);
    block(base.metal,patina,0,.052,.211,.228,.071,.163,.572*s);
    for(let i=-1;i<=1;i++){
      block(base.cloth,granite,i*.147,-.068,.287,.083,.116,.137,i*.861*s);
    }
    // The underside of each chipped block still bears weight on the ground.
    for(const layer of [base.metal,base.cloth]){
      for(let i=1;i<layer.points.length;i+=3) {
        if(layer.points[i]<-.144)layer.points[i]=-build.ankle;
      }
    }
    gem(lower.light,aqua,0,-.021,.254,.066,.084,.018,4);
    lower.metal.tube(edge,[[-.139,.002,.245,.013],[0,.086,.246,.021],
      [.14,.011,.25,.017]],4);
    base.metal.tube(bronze,[[-.171,.071,.356,.027],[0,.121,.364,.032],[.167,.09,.377,.019]],4);
  }
}

function pylons(rig){
  const {pair,paint,before}=rig;
  for(const {arm,fore,hand,s} of pair){
    const upper=paint(arm), lower=paint(fore);
    block(upper.cloth,deep,0,-.214,0,.182,.282,.192,s*.48);
    block(upper.metal,bronze,0,-.326,0,.192,.051,.206,s*.491);
    const shoulder=joint(arm,s>0?'battlement_l':'battlement_r',s*.046,.019,-.017,.082,.15*s,.103*s);
    const pauldron=paint(shoulder);
    block(pauldron.cloth,granite,0,0,0,.291,.244,.296,.853*s);
    block(pauldron.metal,bronze,s*.041,.073,0,.311,.093,.32,.372*s);
    block(pauldron.metal,patina,s*.032,.191,0,.246,.088,.237,.167*s);
    block(pauldron.cloth,slate,s*.105,.263,-.012,.138,.103,.157,.148*s);
    tuft(pauldron,-s*.058,.278,.065,.136);
    tuft(pauldron,-s*.064,.22,-.184,.141);
    gem(pauldron.metal,edge,s*.012,.053,.319,.102,.103,.046,4);
    gem(pauldron.light,cyan,s*.019,.054,.349,.057,.063,.029,4);
    block(pauldron.cloth,ridge,s*.23,-.092,-.091,.097,.081,.109,s*.183);
    tuft(pauldron,s*.166,.202,.179,.117,2.036);
    tuft(pauldron,s*.196,.358,-.021,.089,1.39);
    block(lower.cloth,slate,0,-.161,0,.221,.218,.237,s*.126);
    block(lower.metal,patina,0,-.091,0,.247,.091,.264,s*.625);
    block(lower.metal,bronze,0,-.328,0,.242,.049,.244,s*.814);
    lower.metal.tube(edge,[[s*.214,-.042,.109,.017],[s*.238,-.19,.036,.024],
      [s*.209,-.27,-.129,.015]],5);
    scale(lower.metal,patina,[s*.213,-.169,.014],[s,0,0],.156,.189,.056,s*.082);
    scale(lower.light,aqua,[s*.261,-.169,.014],[s,0,0],.075,.107,.016,s*.082,4);
    const fist=joint(hand,s<0?'weapon':'knuckle_l');
    const knuckle=paint(fist);
    block(knuckle.cloth,granite,0,0,-.037,.228,.204,.216,.631*s);
    block(knuckle.metal,bronze,s*.146,.022,.013,.114,.195,.198,s*.818);
    for(let i=0;i<3;i++){
      block(knuckle.cloth,slate,0,.139*(i-1),.159,.214,.074,.108,.773*i);
      block(knuckle.metal,patina,s*.097,.139*(i-1),.219,.096,.068,.065,.139*i);
    }
    block(knuckle.cloth,ridge,-s*.171,.08,.066,.092,.131,.119,.472*s);
    if(s<0) {
      joint(hand,'socket_muzzle',0,0,.303);
      joint(hand,'ground_contact',0,-.202,0);
      const charge=joint(fist,'fault_charge',0,0,.216);
      const cracks=paint(charge).light;
      for(let i=-1;i<=1;i++)gem(cracks,cyan,.013,.137*i,.071,.124,.046,.024,4);
      before.push(q=>charge.scale.setScalar(q.fault ? .97+.27*q.draw : .001));
    }
    before.push(q=>{
      fist.rotation.x=-.144*q.wind+.054*q.strike;
      shoulder.rotation.z=s*(.103+.144*q.walk+.211*q.wind+.113*q.strike);
    });
  }
}

function rumble({body,pelvis,head,pair,before}) {
  before.push(q=>{
    const {wind,strike,loose,skill,spell,cast,surge,walk,step,breath}=q;
    const leap=skill==='stonebound';
    const settle=leap?ease(.968,.681,cast)*ease(.091,.67,cast):0;
    const sweep=skill==='aftershock'?spell:0;
    const quake=skill==='hammer'?spell:0;
    const smash=Math.max(settle,surge*quake);
    const climb=(1-smash)*(quake+.174*sweep);
    const hop=leap ? .269*ease(.612,.957,cast) : 0;
    const load=.287*smash+.078*strike;
    body.position.y+=.113*wind+.107*climb-load+hop;
    pelvis.position.y+=.081*wind+.064*climb-.102*smash-.057*strike+hop;
    body.rotation.y+=.137-.761*wind+.469*strike-.447*sweep;
    body.rotation.x+=.126-.19*wind+.126*strike+.36*smash-.119*climb;
    head.rotation.y-=.787*body.rotation.y;
    head.rotation.x-=.126-.17*wind+.32*smash;
    for(const {hand,s,elbow,foot} of pair){
      foot.position.y+=hop;
      elbow.set(s*.817,-.619+.531*wind,-.379);
      const shot=s<0?strike:sweep*surge;
      const pull=s<0?wind:0;
      reach(hand,
        s*(.736+.078*breath+.024*walk-.53*shot+.233*pull-.059*smash),
        mix(.799+.075*walk*s+.643*pull+.537*shot+.931*climb+.282*sweep,.251,smash)+hop,
        .386-.161*walk*s-.328*pull+.621*shot+.201*smash-.061*step-.126*loose,
        mix(.31+.18*walk*s-.432*pull-.288*shot,-.041,smash),
        s*(.251+.253*pull-.418*shot+.176*climb),s*(.109+.113*pull+.236*climb-.197*shot));
    }
  });
  for(const limb of pair) {
    limb.rest={height:.293,width:1.123,depth:-.522,x:0,y:limb.s*.651,z:0};
  }
}

export function colossus(foe){
  const rig=figure('scott',foe,{hip:.853,neck:.941,shoulder:.539,span:.591,
    stance:.245,ankle:.166,step:.363,thigh:.356,shin:.373,upper:.454,fore:.456,
    seat:.476,scale:1.087});
  visor(rig);
  citadel(rig);
  foundations(rig);
  pylons(rig);
  rumble(rig);
  return weatherStone(rig.finish());
}
