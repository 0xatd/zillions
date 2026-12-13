import { ease, figure, reach } from './rig.js';
import { joint, shade, sides, TAU, fabricJoint } from './sculpt.js';
import { loop } from './inlays.js';
import { brass, gold, sun, leather, ink, gem } from './tailor.js';
import { basalt, night, ash, scale, flare, fire, sunfire, spark } from './basalt.js';

const scaleRed=0xc03d21, orange=0xf67b29, chin=0xe6882d, wheat=0xffbb54;
const burnt=0x8e2c1c, brown=0x521f21, fang=0xffcd7e;

function muzzle({paint,head,before}) {
  const {cloth}=paint(head);
  cloth.stack(orange,[
    [-.211,.185,.201,.026,0,burnt],[-.147,.316,.267,.007,0,scaleRed],
    [-.046,.356,.292],[.057,.349,.316],[.189,.309,.264,0,0,scaleRed],
    [.278,.211,.223,0,0,basalt],[.317,.119,.15,-.071,0,night],
  ],14,{warp(p,a,i,j){
    p[3]=shade(p[3],.907+.24*Math.sin(a*3+i*.716));
  }});
  // A squared upper muzzle projects past the cheeks. Lift the corners of
  // the lip along the cheek line to carry a confident crooked expression.
  cloth.stack(orange,[
    [-.097,.208,.19,.339,0,brown],[-.069,.259,.239,.327,0,burnt],
    [-.014,.258,.252,.321],[.061,.233,.211,.321],[.101,.142,.174,.293,0,scaleRed],
  ],12,{warp(p,a,i){
    if(i<2)p[1]+=.064*Math.max(0,-Math.cos(a))**2;
    if(i===3)p[1]+=.023*Math.max(0,Math.cos(a));
  }});
  for(const s of sides){
    cloth.tube(scaleRed,[[s*.061,.047,.544,.023],[s*.107,.076,.507,.044],
      [s*.179,.068,.454,.041],[s*.219,.047,.379,.017]],7);
    cloth.tube(brown,[[s*.052,.051,.548,.011],[s*.096,.072,.551,.024],
      [s*.126,.084,.535,.017],[s*.138,.073,.51,.003]],6,{caps:false});
    cloth.tube(chin,[[s*.203,-.081,.399,.029],[s*.252,-.083,.294,.074],
      [s*.277,-.061,.153,.076],[s*.317,-.006,.066,.026]],6);
    cloth.tube(brown,[[0,-.071,.563,.01],[s*.121,-.076,.538,.009],
      [s*.23,-.079,.427,.017],[s*.258,-.073,.344,.019],
      [s*.316,-.037,.224,.016],[s*.341,.002,.147,.004]],4);
    for(const x of [.097,.172,.223]) {
      const z=.553-.154*(x/.237)**3;
      cloth.tube(fang,[[s*x,-.07,z,.018],[s*x,-.09,z,.017],
        [s*x,-.116-.024*Math.sin(x*18+s*.22),z-.008,.002]],5);
    }
  }
  // Lower jaw opens around the cheek hinges. The throat and tongue are
  // visible behind the teeth only during the breath and roar poses.
  const hinge=joint(head,'jaw',0,-.083,.103);
  const lower=paint(hinge);
  lower.cloth.stack(chin,[
    [-.188,.134,.142,.189,0,burnt],[-.137,.214,.198,.209],
    [-.066,.267,.243,.198,0,wheat],[-.018,.266,.239,.194,0,chin],
    [.011,.199,.208,.169,0,brown],
  ],12);
  lower.cloth.tube(0xad3731,[[0,-.011,.093,.108,.061,brown],[0,.019,.173,.144,.051],
    [0,.021,.294,.094,.026],[0,.019,.39,.063,.016,0xda5943]],6,{caps:false});
  for(const s of sides) {
    // A row of smaller overlapping scales curves around the jaw hinge.
    for(let i=0;i<6;i++){
      const angle=.129+i*.254, x=Math.sin(angle),z=Math.cos(angle);
      const d=.008*Math.sin(i*1.921+s);
      scale(lower.cloth,i%2?0xe08a35:chin,[s*x*.247,-.071+d,.2+z*.234],
        [s*x,-.257,z],.035,.03,.008,.232*i,5);
    }
  }
  // The visible throat recedes under the palate. The ember is nested
  // behind the tongue and the mouth socket follows the opening.
  const breath=joint(head,'throat',0,-.135,.239);
  const furnace=paint(breath).light;
  furnace.tube(fire,[[0,.044,0,.127,.079,scaleRed],[0,-.02,.059,.151,.097],
    [0,-.036,.142,.112,.059,sunfire],[0,-.026,.193,.033,.027,spark]],7,{caps:false});
  const jet=joint(head,'socket_ability',0,-.122,.59);
  before.push(({time,motion,wind,strike,hurt,down,skill,spell,surge})=>{
    const spit=skill==='cinder_fan'?spell:0;
    const roar=skill==='caldera'?spell:0;
    hinge.rotation.x=.012+.014*Math.sin(time*3.682)*motion+.671*spit+.443*roar+.203*surge
      +.074*wind+.112*strike+.28*hurt+.139*down;
    const beat=motion*Math.sin(time*24.87);
    breath.scale.setScalar(.002+(.984*spit+.824*roar+.106*wind)*(1+.053*beat));
    breath.rotation.x=.091*beat;
    jet.position.y=-.121-.082*spit-.046*roar;
  });
}

function scales(rig) {
  const {head,paint,before}=rig;
  const {cloth,light}=paint(head);
  for(const s of sides){
    // Tiny vents and cheek ridges catch light around the darker brow.
    for(let i=0;i<3;i++){
      const x=.151+i*.042, y=.017-.011*i;
      const plate=(a,b,c)=>[s*a,b,cloth.depthAt(s*a,b)+.005,c];
      cloth.facet(burnt,[plate(x-.017,y,scaleRed),plate(x,y-.012,orange),
        plate(x+.011,y,burnt),plate(x,y+.009,wheat)],plate(x,y,brown));
    }
    const eye=joint(head,s>0?'eye_l':'eye_r',s*.229,.102,.297,-.059,.649*s,.16*s);
    const lens=paint(eye);
    lens.cloth.oval(night,0,.003,-.006,.119,.071,.033,8,4);
    lens.light.stack(sunfire,[[-.044,.044,.026,.018,0,fire],[-.021,.083,.033,.021],
      [.021,.081,.037,.019,0,spark],[.049,.046,.027,.012,0,orange]],8,{caps:false});
    lens.cloth.oval(ink,-s*.01,.002,.047,.016,.049,.018,6,3);
    lens.light.oval(spark,-.019,.018,.058,.014,.01,.006,5,3);
    lens.cloth.tube(brown,[[-s*.099,.009,.026,.009],[0,.041,.052,.016],
      [s*.067,.041,.041,.013],[s*.097,.033,.018,.004]],4);
    before.push(({time,reduced,hurt,down,spell,heat,wind})=>{
      const blink=Math.max(0,1-Math.abs((time+2.121)%4.5-.086)/.083);
      eye.scale.y=(1+.17*spell+.038*heat-.194*wind)*Math.max(.007,1-(reduced?0:blink)-.167*hurt-.979*down);
    });
    cloth.tube(basalt,[
      [s*.101,.118,.361,.024],[s*.171,.166,.328,.042],[s*.236,.211,.261,.061],
      [s*.316,.206,.118,.061],[s*.361,.203,-.056,.043],[s*.416,.234,-.124,.006],
    ],7,{warp(p,a,i,j){
      p[3]=j===0?scaleRed:j%2?night:ash;
    }});
    const ridge=(a,b,c,d,w)=>[s*a,b,c,d,w];
    cloth.tube(0xd05321,[
      ridge(.145,.063,.345,.017,.014),ridge(.191,.023,.317,.032,.036),
      ridge(.251,.047,.281,.027,.029),ridge(.308,.088,.244,.018,.031),
      ridge(.338,.114,.186,.009,.008),
    ],5,{caps:false});
    for(let i=0;i<3;i++){
      const x=.259+.03*i,y=.008-.029*i,z=.278-.049*i;
      scale(cloth,i===1?scaleRed:0xe36716,[s*x,y,z],[s*.746,.068,.779],.046,.049,.027,i*.23,5);
      scale(cloth,i?basalt:burnt,[s*(.321+.014*i),.011-i*.066,.109-.144*i],
        [s,.227,.139],.147,.119,.069,.341*i);
    }
    light.tube(fire,[[s*.119,.183,.281,.003],[s*.164,.199,.264,.013],
      [s*.202,.243,.199,.009],[s*.253,.235,.166,.012],[s*.303,.212,.119,.004]],4);
    light.tube(fire,[[s*.284,.111,.214,.002],[s*.329,.067,.15,.011],
      [s*.346,.044,.069,.009],[s*.383,.019,.021,.014],[s*.381,-.046,-.024,.004]],4);
    // Narrow tongues of orange show where two plates meet.
    light.tube(fire,[[s*.157,.179,.306,.003],[s*.203,.205,.29,.008],
      [s*.238,.226,.274,.006],[s*.281,.237,.191,.008],[s*.312,.225,.141,.002]],4,{caps:false});
    for(let i=0;i<4;i++) {
      const x=.136*i;
      const p=fabricJoint(head,'frill',s*(.22+.026*i),.187-.109*i,-.096-.029*i,-.86-.224*i,.32*s,-s*.486);
      flare(rig,p,.297+x*.123,.183);
      before.push(({heat,wind,spell,time,motion})=>{
        const hot=heat>i?1:0;
        p.scale.y=1+.219*hot+.136*spell+.049*wind+.029*Math.cos(time*3.91+i)*motion;
        p.rotation.x=-.83-.226*i+.184*spell+.1*hot;
      });
    }
  }
  for(let i=0;i<4;i++){
    scale(cloth,i===0?burnt:basalt,[0,.112+i*.064,.371-i*.121],[0,.396+i*.184,.927-i*.287],
      .091+.038*i,.119,.043+.006*i,.11);
  }
  for(let i=-1;i<=1;i++) {
    const crest=joint(head,'cinder_crest',i*.136,.257,-.068);
    flare(rig,crest,i?.329:.389,.186);
    paint(crest).light.tube(fire,[[0,.036,.141,.006],[.026,.124,.116,.014],
      [.019,.198,.049,.017],[.011,.289,-.034,.006]],4);
    before.push(({time,step,wind,strike,spell,surge,motion,heat})=>{
      crest.rotation.set(-.441-.167*step+.172*wind-.123*strike+.231*spell+.042*Math.cos(time*5.02+i)*motion,
        i*.061,-i*(.279+.14*surge));
      crest.scale.y=1+.166*spell+.143*surge+.041*heat;
    });
  }
}

function trunk(rig) {
  const {paint,body,pelvis,livery,before}=rig;
  const {cloth,metal,light}=paint(body);
  cloth.stack(orange,[
    [-.061,.303,.251,0,0,burnt],[.083,.279,.217],[.216,.347,.23],
    [.386,.427,.271,.021],[.47,.436,.241],[.568,.282,.19],[.738,.217,.164,.071],
  ],12,{warp(p,a,i,j){
    if(j===0)p[3]=chin;
    if(Math.cos(a)<-.31)p[3]=scaleRed;
  }});
  const vent=joint(body,'heart_vent',0,.309,.301);
  joint(body,'socket_chest',0,.309,.389);
  const coal=paint(vent).light;
  for(const s of sides){
    coal.facet(fire,[[0,-.141,-.036],[s*.037,-.043,.021],[s*.118,.024,.008],
      [s*.067,.053,.019],[s*.083,.129,-.026],[0,.068,.024]],
      [s*.026,.013,.056,spark]);
  }
  before.push(({skill,heat,spell,surge,down,motion,time})=>{
    const ignite=skill==='kiln_heart'||skill==='caldera'?spell:0;
    const pulse=1+.058*Math.sin(time*4.611)*motion;
    vent.scale.setScalar(.001+(.137*heat+.91*ignite+.483*surge)*pulse*(1-down));
  });
  for(let i=0;i<5;i++) {
    const w=.182+.036*Math.sin(i/5*Math.PI),t=.103+i*.091;
    scale(cloth,i%2?chin:wheat,[0,t,.221+.057*Math.sin(i/5*Math.PI)],
      [0,-.03,1],w,.089,.042,0);
  }
  for(const s of sides) {
    cloth.tube(leather,[[s*.291,.079,.119,.067],[s*.253,.224,.203,.083],
      [s*.239,.39,.253,.089],[s*.348,.52,.126,.101],[s*.341,.519,-.11,.087],
      [s*.271,.283,-.186,.093],[s*.177,.089,-.183,.079]],6);
    metal.tube(brass,[[s*.295,.081,.149,.01],[s*.293,.231,.271,.018],
      [s*.291,.396,.317,.02],[s*.397,.539,.153,.021],[s*.377,.574,.03,.012]],5);
    loop(metal,gold,s*.233,.388,.343,.087,.087,.028,10,-.314*s);
  }
  for(const s of sides) {
    for(let i=0;i<4;i++){
      const x=.081+i*.016;
      scale(cloth,i%2?night:basalt,[s*x,.113+i*.116,-.192-i*.013],
        [s*.263,.023,-1],.136,.096,.094,i*.531);
      light.tube(fire,[[s*x*.067,.059+i*.113,-.213-i*.021,.006],
        [s*x,.117+i*.113,-.261-i*.021,.014],[s*(x+.131),.143+i*.112,-.21-i*.029,.003]],4);
    }
  }
  for(let i=0;i<3;i++) {
    const plate=fabricJoint(body,'back_spike',0,.224+.151*i,-.211,-.972);
    flare(rig,plate,.182+.041*i,.117);
  }
  paint(pelvis).cloth.stack(night,[[-.216,.378,.271],[-.14,.389,.268],
    [-.077,.344,.236],[.023,.291,.222]],10);
  cloth.stack(livery.flag,[[-.056,.344,.289,0,0,livery.lining],[-.021,.352,.298],
    [.079,.327,.267],[.109,.32,.259,0,0,gold]],12);
  gem(metal,brass,0,.043,.281,.137,.141,.072);
  gem(light,livery.gem,0,.042,.349,.083,.079,.028,5);
}

function tail(rig) {
  const {pelvis,node,paint,after}=rig;
  const parts=[];
  let parent=node, size=.211;
  for(let i=0;i<5;i++){
    const bone=fabricJoint(parent,'tail_'+i,0,0,i?-.286:0);
    const {cloth,light}=paint(bone);
    const next=.211-.038*(i+1);
    cloth.tube(scaleRed,[[0,0,.059,size],[0,0,-.098,size+.017],
      [0,0,-.296,next+.011]],8,{warp(p,a,i,j){
      p[3]=j%8===0?basalt:j>2&&j<6?chin:orange;
    }});
    const barb=joint(bone,'tail_barb',0,size*.824,-.161,-1.14);
    flare(rig,barb,size+.066,.096);
    if(i<4) {
      for(const s of sides) {
        scale(cloth,basalt,[size*.693*s,size*.236,-.09],[s,.66,0],.196,.115,.069,.07);
        light.tube(fire,[[s*size,.019,-.089,.009],[s*next,.021,-.211,.018],
          [s*next,.016,-.268,.002]],4);
      }
    } else {
      const tip=joint(bone,'tail_ember',0,0,-.246,-1.317);
      flare(rig,tip,.236,.083);
    }
    parts.push(bone);
    size=next;
    parent=bone;
  }
  after.push(q=>{
    const {time,step,phase,wind,strike,spell,surge,motion,down}=q;
    const base=parts[0];
    base.position.set(0,-.017,-.173).applyQuaternion(pelvis.quaternion).add(pelvis.position);
    // The tail counters the shoulders. Carry the turn from the hips to
    // the ember over successive joints instead of turning it as a rod.
    for(let i=0;i<parts.length;i++){
      const wave=Math.sin(time*3.947-i*.78)*motion;
      const delay=i*.051;
      const recoil=ease(.024,.91-delay,q.recovery);
      const swing=ease(.257+delay,.948+.23*delay,q.charge);
      const load=q.charge?Math.max(strike*.48,swing*q.weight):q.weight*recoil;
      const trail=step*Math.sin(TAU*phase-.464*i);
      const roar=q.skill==='caldera'?spell:0;
      const flick=.143*wave-.109*trail+.097*wind-.242*load+.088*roar;
      parts[i].rotation.set(
        (i===0?-.548+.169*step+.107*spell:.159+.048*wave+.041*surge+.066*roar)*(1-down),
        (i===0?.209+.144*spell:.118)+flick+.143*down,
        .106*wave+.067*step-.063*load);
    }
  });
}

function legs({paint,pair,build}) {
  for(const {s,thigh,shin,foot} of pair) {
    const upper=paint(thigh),lower=paint(shin),toes=paint(foot);
    upper.cloth.stack(orange,[[-build.thigh-.06,.082],[-build.thigh+.031,.147],
      [-.176,.176],[.037,.154]],8);
    upper.cloth.stack(night,[[-.237,.173],[-.174,.187,undefined,0,0,leather],[-.042,.161]],8);
    lower.cloth.stack(scaleRed,[
      [-build.shin-.021,.083,.106],[-.277,.117,.118,-.033],
      [-.149,.131,.145,-.048],[-.036,.142,.151],[.05,.084],
    ],8,{warp(p,a){if(Math.cos(a)>.2)p[3]=orange;}});
    scale(lower.cloth,basalt,[s*.041,-.044,.131],[s*.387,.16,1],.156,.157,.068);
    scale(lower.cloth,night,[s*.122,-.153,-.056],[s,.068,.047],.138,.116,.09);
    lower.metal.stack(brass,[[-.323,.131,.144,-.041],[-.296,.147,.154,-.027,0,gold],
      [-.251,.145,.157,-.03]],8);
    toes.cloth.stack(scaleRed,[[-build.ankle,.091,.121,.061],[-.071,.141,.163,.062],
      [-.009,.121,.121],[.043,.084,.11]],7);
    for(let j=-1;j<=1;j++){
      const x=j*.102;
      toes.cloth.tube(orange,[[x*.431,-.052,.029,.076],[x,-.071,.154,.069],
        [x*1.21,-.096,.197,.059],[x*1.31,-.103,.257,.033]],5);
      toes.cloth.tube(night,[[x*1.166,-.069,.184,.043],[x*1.38,-.084,.259,.043],
        [x*1.647,-.138,.339-.027*Math.abs(j),.006]],5);
    }
  }
}

function claws(rig) {
  const {pair,paint,before,build,livery}=rig;
  for(const {arm,fore,hand,s} of pair) {
    const upper=paint(arm),lower=paint(fore);
    upper.cloth.stack(scaleRed,[[-build.upper-.041,.109],[-.321,.144],
      [-.212,.191,undefined,0,0,orange],[-.11,.19],[.029,.174],[.102,.107]],9);
    upper.cloth.stack(livery.flag,[[-.277,.177],[-.242,.197],[-.187,.197,undefined,0,0,brass]],8);
    upper.light.oval(fire,s*.039,-.02,0,.241,.198,.223,7,3);
    for(let i=0;i<3;i++) {
      const a=(.34+.79*i)*s;
      const line=(t,r,w)=>[(.039*s)+Math.sin(a+t*.486)*r,t,Math.cos(a+t*.486)*r,w];
      upper.light.tube(fire,[line(.131,.162,.003),line(.061,.261,.016),
        line(-.028,.278,.011),line(-.119,.194,.003)],4);
    }
    for(let i=0;i<8;i++){
      const a=TAU*i/8,x=Math.sin(a),z=Math.cos(a);
      scale(upper.cloth,i%2?night:basalt,[s*.039+.191*x,-.032,.174*z],[x,.483,z],.126,.166,.121,i*.31);
    }
    scale(upper.cloth,night,[s*.036,.141,0],[s*.24,1,0],.213,.22,.108);
    lower.cloth.stack(basalt,[[-build.fore-.061,.118],[-.293,.167],
      [-.17,.198,undefined,0,0,orange],[-.026,.158],[.038,.091]],8);
    lower.metal.stack(leather,[[-build.fore,.137],[-.326,.176,undefined,0,0,brass],[-.27,.173]],8);
    for(let i=0;i<6;i++){
      const a=TAU*i/6,x=Math.sin(a),z=Math.cos(a);
      scale(lower.cloth,i%2?basalt:night,[x*.151,-.177,.151*z],[x,.123,z],.123,.154,.094,i*.33);
    }
    const grip=s<0?joint(hand,'weapon'):joint(hand,'claws_l');
    const {cloth}=paint(grip);
    cloth.stack(orange,[[-.144,.064,.094,.047],[-.094,.147,.141,.031],
      [.051,.173,.168,.048],[.141,.107,.119,.037]],8);
    for(let i=-1;i<=1;i++){
      const x=i*.101;
      const claw=joint(grip,'talon_'+(i+1),x,.058,.036);
      const finger=paint(claw);
      finger.cloth.tube(scaleRed,[[-x*.33,-.007,-.052,.069],[0,.028,.076,.093],
        [x*.13,.003,.171,.07],[x*.19,-.047,.205,.044]],6,{caps:false});
      finger.cloth.tube(basalt,[[-x*.151,.039,.06,.06],[x*.073,.068,.155,.073],
        [x*.113,.015,.273,.054],[x*.209,-.082,.318,.031],
        [x*.241,-.175,.32,.002]],6,{caps:false});
      finger.light.tube(fire,[[-x*.09,.093,.073,.006],[x*.069,.131,.165,.012],
        [x*.16,.06,.301,.002]],4,{caps:false});
      if(s<0 && !i)joint(claw,'socket_muzzle',0,-.044,.321);
      before.push(q=>{
        const hit=s<0?q.strike:0;
        const fan=.416*hit+.621*q.spell-.181*q.wind;
        claw.rotation.set(.128*q.wind-.257*hit-.233*q.surge+.071*i*q.walk+.143*q.down,
          i*(.054+.34*fan),-s*.119*hit);
      });
    }
    cloth.tube(orange,[[-s*.093,.011,-.047,.073],[-s*.148,-.089,.08,.084],
      [-s*.131,-.119,.153,.057],[-s*.088,-.096,.177,.034]],6);
    // Two cracks on each gauntlet kindle in sequence as Heat builds.
    for(let i=0;i<2;i++){
      const band=joint(grip,'ember_'+(i*2+(s<0?1:2)),(i-.5)*.131,.154,.062);
      const threshold=i*2+(s<0?1:2);
      gem(paint(band).light,spark,0,0,0,.043,.038,.096,4);
      const coal=joint(arm,'heat_'+threshold,s*.134,.195,(i-.5)*.21);
      gem(paint(coal).light,sunfire,0,0,0,.064,.093,.053,4);
      before.push(({heat,wind,spell,time,motion,down})=>{
        const hot=heat>=threshold?1:.011;
        coal.scale.setScalar((hot+.173*spell)*(1-down));
        band.scale.setScalar((hot+.33*wind+.43*spell)*(1+.112*Math.cos(time*5.71)*motion)*(1-down));
      });
    }
  }
}

function pounce(q) {
  // Start opening the hip well before the claws arrive. This gives the
  // 180 ms windup time for a lateral sweep and a separate forward jab.
  const swing=ease(.293,.968,q.charge);
  q.wind=ease(0,.32,q.charge)*(1-swing)*q.weight;
  q.strike=Math.max(q.hold,swing*q.weight);
}

function rage({body,head,pelvis,before,left,right}) {
  before.push(q=>{
    const {step,wind,strike,loose,skill,spell,surge,breath}=q;
    const spit=skill==='cinder_fan'?spell:0;
    const heal=skill==='kiln_heart'?spell:0;
    const lava=spell-spit-heal;
    const tuck=heal*(1-surge);
    const open=heal*surge;
    const steady=Math.max(wind,strike,spell);
    const walk=q.walk*(1-steady);
    const rise=.046*lava+.039*open;
    const curl=.069*wind+.111*strike+.107*spit+.054*tuck;
    body.position.y+=rise-curl;
    pelvis.position.y=body.position.y;
    body.position.x*=1-.718*steady;
    body.position.z+=.144*strike+.072*spit;
    body.rotation.set(body.rotation.x*(1-.81*steady)+.138-.116*wind+.192*strike+
      .167*spit-.206*lava-.121*open+.076*tuck,
      body.rotation.y*(1-steady)-.163-.528*wind+.783*strike+.138*loose+.141*heal,
      body.rotation.z*(1-.714*steady)+.091*wind-.093*strike);
    head.rotation.y-=.79*body.rotation.y;
    head.rotation.x-=.162+.103*step-.043*wind+.068*spit+.231*lava+.166*open;
    right.elbow.set(-.939,-.381,-.601);
    left.elbow.set(.903,-.511,-.773);
    // Kiln Heart draws the fists inward and pushes out from the chest.
    // Caldera spreads all six claws above the lava ring.
    reach(right.hand,-.641-.087*walk-.159*wind+.451*strike+.091*loose+.361*tuck-.113*open-.184*lava,
      .881-.113*walk+.032*breath+.327*wind+.253*strike-.139*loose+
        .402*lava-.146*spit+.176*tuck+.237*open,
      .424-.123*walk-.267*wind+.676*strike-.118*loose+.128*tuck-.083*open-.214*lava,
      .311-.356*wind-.423*strike+.298*loose-.422*lava+.221*walk-.238*tuck+.121*spit,
      -.047+.161*strike+.422*loose+.597*tuck-.444*open-.714*lava,
      .096+.317*wind-.358*strike-.188*loose-.41*lava);
    reach(left.hand,.576+.076*walk-.241*wind+.184*strike-.299*tuck+.137*open+.247*lava,
      1.028+.119*walk+.091*wind-.214*strike+.231*lava-.189*spit+.064*tuck+.128*open,
      .478+.112*walk+.191*wind-.421*strike-.241*lava-.091*spit+.089*tuck-.077*open,
      .119-.134*walk-.136*wind+.167*loose-.331*lava+.162*spit,
      -.214-.339*wind+.76*strike-.477*tuck+.638*open+.977*lava,
      -.107-.151*wind+.294*strike+.474*lava);
  });
}

export function salamander(foe) {
  const rig=figure('kesh',foe,{hip:.829,span:.409,stance:.211,shoulder:.478,neck:.796,
    thigh:.356,shin:.367,ankle:.152,upper:.406,fore:.39,step:.411,scale:1.109});
  rig.before.push(pounce);
  muzzle(rig);
  scales(rig);
  trunk(rig);
  tail(rig);
  legs(rig);
  claws(rig);
  rage(rig);
  return rig.finish();
}
