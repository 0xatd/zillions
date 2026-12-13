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
  block(cloth,granite,0,.177,-.009,.309,.166,.29,.17);
  block(cloth,slate,0,.389,-.009,.261,.082,.248,.39);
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
      [s*.003,-.001,.379],[s*.307,.078,.299],[s*.294,.217,.291],
      [s*.011,.173,.331],
    ];
    const cheek=[
      [s*.042,-.314,.347],[s*.198,-.289,.321],[s*.201,-.084,.313],
      [s*.302,-.049,.285],[s*.306,.002,.297],[s*.044,-.052,.357],
    ];
    metal.patch(patina,[brow,brow.map(([x,y,z])=>[x,y,z-.142])],{closed:true,flat:true});
    metal.facet(bronze,brow,[s*.169,.121,.351,edge]);
    metal.facet(bronze,cheek,[s*.146,-.135,.349,bronze]);
    metal.patch(edge,[brow.slice(0,2),[[s*.01,-.001,.338],[s*.301,.058,.281]]]);
    metal.patch(patina,[cheek,cheek.map(([x,y,z])=>[x,y,z-.107])],{closed:true,flat:true});
    const temple=[[s*.181,-.249,.186],[s*.211,-.1,.207],[s*.311,-.013,.166],
      [s*.312,.127,.198],[s*.259,.219,.182]];
    metal.patch(bronze,[temple,[
      [s*.198,-.289,.321],[s*.201,-.084,.313],[s*.302,-.049,.285],
      [s*.307,.078,.299],[s*.294,.217,.291],
    ]],{flat:true});
    metal.tube(ridge,[[s*.303,-.044,.285,.009],[s*.201,-.083,.315,.009],
      [s*.196,-.287,.319,.006]],4);
    metal.tube(bronze,[[s*.308,.01,.297,.014],[s*.306,.138,.302,.016],
      [s*.291,.217,.286,.019],[s*.219,.209,.302,.006]],5);
    metal.tube(edge,[[0,.002,.381,.009],[s*.068,.043,.372,.012],
      [s*.157,.069,.351,.009],[s*.306,.086,.299,.007]],4);
    metal.tube(edge,[[s*.042,-.311,.349,.007],[s*.044,-.056,.357,.011],
      [s*.301,-.002,.297,.007]],4);
    const slit=joint(head,s>0?'eye_l':'eye_r',s*.155,.012,.303,-.054,s*.211,s*.178);
    const eye=paint(slit);
    eye.light.facet(aqua,[[s*.111,.012,.013],[s*.045,-.022,.023],
      [-s*.015,-.026,.027],[-s*.096,-.014,.025],[-s*.036,.021,.023],
      [s*.017,.022,.021]],[s*.008,.002,.031,cyan]);
    eye.light.facet(shine,[[-s*.062,-.011,.033],[s*.006,.01,.036],
      [s*.072,.009,.027],[s*.008,-.011,.035]],[0,.001,.043]);
    before.push(q=>{
      slit.scale.y=Math.max(.031,1+.19*q.wind+.26*q.spell-.514*q.hurt-.98*q.down);
    });
    metal.tube(bronze,[[s*.244,.068,.271,.039],[s*.318,.126,.149,.061],[s*.31,.109,-.271,.034]],5);
    cloth.tube(crack,[[s*.114,.187,.267,.008],[s*.096,.291,.272,.008],
      [s*.097,.331,.247,.006],[s*.077,.349,.237,.006],
      [s*.074,.432,.225,.007],[s*.071,.458,.169,.003]],4);
    cloth.tube(crack,[[s*.291,.239,.02,.006],[s*.293,.28,.014,.009],
      [s*.241,.322,-.012,.009],[s*.252,.397,-.016,.008],
      [s*.231,.437,-.011,.004]],4);
  }
  gem(metal,edge,0,.182,.343,.121,.159,.056,4);
  const stone=joint(head,'brow_core',0,.181,.389);
  crystal(paint(stone).light,jade,0,0,0,.071,.116,4);
  before.push(q=>stone.scale.setScalar(1+.167*q.draw+(q.fault ? .224 : 0)+.106*q.surge-.697*q.down));
  // Carry both cracks across the pitched cap, leaving the middle
  // stone between the seams visible from the field camera.
  for(const s of sides){
    const h=.466+.002*s;
    cloth.tube(deep,[[s*.074,h-.002,.195,.006],[s*.054,h+.001,.071,.008],
      [s*.069,h+.002,-.036,.007],[s*.051,h,-.146,.008],
      [s*.059,h-.002,-.211,.006]],4,{caps:false});
    metal.tube(patina,[[s*.005,.152,-.286,.007],[s*.114,.057,-.339,.017],
      [s*.208,.15,-.308,.006]],4,{caps:false});
  }
  cloth.tube(crack,[[-.204,.32,.169,.006],[-.13,.332,.229,.009],
    [.051,.331,.224,.007],[.185,.322,.193,.006]],4);
  tuft(helm,-.233,.317,-.151,.063,2.4);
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
  const rear=joint(body,'rear_seal',0,.433,-.417);
  gem(paint(rear).light,aqua,0,0,0,.072,.121,.026,4);
  for(const s of sides) {
    const x=s*.092;
    paint(rear).light.facet(cyan,[[x,.016,0],[s*.141,.059,.003],[x,.092,0],
      [s*.067,.072,-.006]],[s*.106,.061,-.021,shine]);
  }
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
    const pulse=.056*Math.sin(q.time*9.7)*q.motion;
    rear.scale.setScalar((q.fault?1.33+pulse:1)+.117*q.wind+.207*q.spell-.786*q.down);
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
    // Three interlocking fingers slide out of the guard when a
    // projectile leaves. Their crystal plates stay on the moving links.
    const links=[];
    for(let i=0;i<3;i++){
      const digit=joint(fist,(s<0?'finger_r_':'finger_l_')+i,s*.15,.139*(i-1),.159);
      links.push(digit);
      const band=paint(digit);
      block(band.cloth,slate,-s*.15,0,0,.214,.074,.108,.773*i);
      block(band.metal,patina,-s*.053,0,.06,.096,.068,.065,.139*i);
      if(s<0) {
        const charge=joint(digit,i===1?'fault_charge':'charged_stone_'+i,-s*.15,0,.129);
        gem(paint(charge).light,cyan,0,0,0,.124,.046,.024,4);
        before.push(q=>charge.scale.setScalar(q.fault ? .97+.27*q.draw : .001));
        if(i===1)joint(digit,'socket_muzzle',-s*.15,0,.153);
      }
    }
    const thumb=joint(fist,s<0?'thumb_r':'thumb_l',-s*.168,.097,-.02);
    block(paint(thumb).cloth,ridge,0,-.017,.086,.092,.131,.119,.472*s);
    if(s<0)joint(hand,'ground_contact',0,-.202,0);
    before.push(q=>{
      const release=s<0?q.strike+.319*q.follow:q.skill==='aftershock'?q.surge:0;
      for(let i=0;i<3;i++){
        links[i].rotation.y=s*(.628+.083*Math.cos(i-1))*release;
        links[i].rotation.x=.176*(1-i)*release;
      }
      thumb.rotation.y=-s*.459*release;
    });
    before.push(q=>{
      fist.rotation.x=-.144*q.wind+.054*q.strike;
      shoulder.rotation.z=s*(.103+.144*q.walk+.211*q.wind+.113*q.strike);
    });
  }
}

function rumble({body,pelvis,head,pair,before}) {
  before.push(q=>{
    const {wind,strike,skill,spell,cast,breath,follow}=q;
    const leap=skill==='stonebound';
    const quake=skill==='hammer'?spell:0;
    const sweep=skill==='aftershock'?spell:0;
    const answer=sweep*ease(.826,.484,cast)*ease(.136,.407,cast);
    const hammer=quake*ease(.828,.591,cast)*ease(.213,.423,cast);
    const settle=leap?ease(.931,.707,cast)*ease(.118,.635,cast):0;
    const smash=Math.max(settle,hammer);
    const climb=(1-smash)*quake;
    const tuck=leap?ease(1,.956,cast)*ease(.672,.923,cast)*q.motion:0;
    const hop=.273*tuck;
    const brace=Math.max(wind+strike,spell,settle);
    const walk=q.walk*(1-brace),step=q.step*(1-brace);
    body.position.y+=.063*wind+.064*climb-.312*smash-.057*strike-.052*follow+.749*hop;
    pelvis.position.y+=.051*wind+.043*climb-.137*smash-.057*strike+.764*hop;
    body.rotation.y=body.rotation.y*(1-.84*brace)+.137*(1-smash)-.549*wind+.412*strike-.581*answer;
    body.rotation.x=body.rotation.x*(1-.75*brace)+.126-.16*wind+.104*strike+.364*smash-.088*climb;
    body.rotation.z*=.547-.433*brace;
    head.rotation.y-=.787*body.rotation.y;
    head.rotation.x-=.126-.14*wind+.31*smash;
    for(const {hand,s,elbow,foot} of pair){
      // Lead with one knee. Turn the toes back to level before both
      // fists make contact so the full weight lands on the soles.
      foot.position.y+=hop*(1+.153*s);
      foot.position.z+=s*.092*tuck;
      foot.rotation.x+=tuck*(.082-.202*s);
      elbow.set(s*.812,-.394,-.978);
      const shot=s<0?strike:answer;
      const pull=s<0?wind:0;
      const arm=s<0?0:sweep;
      const counter=s<0?answer:strike;
      const extension=s<0?follow:0;
      reach(hand,
        s*(.779+.042*breath+.042*walk-.342*shot+.106*pull+.054*climb-.108*smash),
        mix(.811+.059*walk*s+.497*pull+.413*shot+.664*climb+.234*(arm-answer)+.143*counter-.19*extension,.251,smash)+.833*hop,
        .413-.102*walk*s-.229*pull+.591*shot+.146*smash-.044*step-.173*counter+.041*extension,
        mix(.31+.156*walk*s-.432*pull-.288*shot-.32*climb,-.041,smash),
        s*(.251+.253*pull-.324*shot+.176*climb),s*(.109+.113*pull+.198*climb-.197*shot));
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
  rig.before.push(q=>{
    const release=ease(.282,.983,q.charge);
    q.wind=ease(0,.438,q.charge)*(1-release)*q.weight;
    q.strike=Math.max(q.hold,release*q.weight);
  });
  visor(rig);
  citadel(rig);
  foundations(rig);
  pylons(rig);
  rumble(rig);
  return weatherStone(rig.finish());
}
