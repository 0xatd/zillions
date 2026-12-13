import { figure, reach } from './rig.js';
import { joint, shade, sides, TAU, fabricJoint } from './sculpt.js';
import { loop } from './inlays.js';
import { brass, gold, sun, leather, ink, gem } from './tailor.js';
import { basalt, night, ash, scale, flare, fire, sunfire, spark } from './basalt.js';

const scaleRed=0xbf3722, orange=0xf56723, chin=0xf1933a, wheat=0xffb958;
const burnt=0x8e2c1c, brown=0x521f21, fang=0xffcd7e;

function muzzle({paint,head,before}) {
  const {cloth,light}=paint(head);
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
    cloth.tube(scaleRed,[[s*.061,.047,.544,.029],[s*.107,.082,.507,.052],
      [s*.179,.076,.454,.044],[s*.219,.047,.379,.019]],6);
    cloth.tube(brown,[[s*.052,.051,.548,.014],[s*.096,.078,.551,.029],
      [s*.126,.091,.535,.014],[s*.133,.081,.51,.004]],5);
    cloth.tube(chin,[[s*.203,-.081,.399,.029],[s*.252,-.083,.294,.074],
      [s*.277,-.061,.153,.076],[s*.317,-.006,.066,.026]],6);
    cloth.tube(brown,[[0,-.071,.563,.01],[s*.121,-.076,.538,.009],
      [s*.23,-.079,.427,.017],[s*.258,-.073,.344,.019],
      [s*.316,-.037,.224,.016],[s*.341,.002,.147,.004]],4);
    for(const x of [.097,.172,.223]) {
      const z=.553-.154*(x/.237)**3;
      cloth.tube(fang,[[s*x,-.07,z,.018],[s*x,-.09,z,.017],
        [s*x,-.126,z-.008,.002]],5);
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
  lower.cloth.oval(0xb93a36,0,.011,.216,.146,.042,.193,7,3);
  const breath=joint(head,'throat',0,-.117,.311);
  light.oval(fire,0,-.088,.261,.108,.036,.086,6,3);
  paint(breath).light.oval(sunfire,0,0,0,.164,.105,.144,7,4);
  joint(head,'socket_ability',0,-.122,.59);
  before.push(({time,motion,wind,strike,hurt,down,skill,spell,surge})=>{
    const spit=skill==='cinder_fan'?spell:0;
    const roar=skill==='caldera'?spell:0;
    hinge.rotation.x=.012+.014*Math.sin(time*3.682)*motion+.671*spit+.443*roar+.203*surge
      +.074*wind+.112*strike+.28*hurt+.139*down;
    breath.scale.setScalar(.002+.809*spit+.771*roar+.104*wind);
  });
}

function scales(rig) {
  const {head,paint,before}=rig;
  const {cloth,light}=paint(head);
  for(const s of sides){
    // Tiny vents and cheek ridges catch light around the darker brow.
    for(let i=0;i<3;i++){
      const x=s*(.165+i*.034);
      const z=.473-i*.054;
      cloth.oval(burnt,x,.023-i*.006,z,.019,.011,.019,5,3);
    }
    const eye=joint(head,s>0?'eye_l':'eye_r',s*.237,.099,.278,-.097,.683*s,.181*s);
    const lens=paint(eye);
    lens.cloth.oval(night,0,.003,-.006,.119,.071,.033,8,4);
    lens.light.oval(sunfire,0,.003,.018,.084,.051,.037,8,4);
    lens.cloth.oval(ink,-s*.008,.002,.046,.014,.048,.016,6,3);
    lens.light.oval(spark,-.019,.018,.058,.014,.01,.006,5,3);
    lens.cloth.tube(brown,[[-s*.099,.009,.026,.009],[0,.041,.052,.016],
      [s*.067,.041,.041,.013],[s*.097,.033,.018,.004]],4);
    before.push(({time,reduced,hurt,down,spell})=>{
      const blink=Math.max(0,1-Math.abs((time+2.121)%4.5-.086)/.083);
      eye.scale.y=(1+.19*spell)*Math.max(.007,1-(reduced?0:blink)-.167*hurt-.979*down);
    });
    cloth.tube(basalt,[
      [s*.101,.121,.361,.026],[s*.171,.151,.328,.046],[s*.236,.203,.261,.068],
      [s*.316,.201,.118,.064],[s*.361,.199,-.056,.047],[s*.424,.239,-.124,.007],
    ],7,{warp(p,a,i,j){
      p[3]=j===0?scaleRed:j%2?night:ash;
    }});
    for(let i=0;i<3;i++){
      scale(cloth,i?basalt:burnt,[s*(.321+.014*i),.019-i*.066,.109-.144*i],
        [s,.227,.139],.147,.119,.069,.341*i);
    }
    light.tube(fire,[[s*.119,.183,.281,.003],[s*.164,.199,.264,.013],
      [s*.202,.243,.199,.009],[s*.253,.235,.166,.012],[s*.303,.212,.119,.004]],4);
    light.tube(fire,[[s*.284,.111,.214,.002],[s*.329,.067,.15,.011],
      [s*.346,.044,.069,.009],[s*.383,.019,.021,.014],[s*.381,-.046,-.024,.004]],4);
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
  const {paint,body,pelvis,livery}=rig;
  const {cloth,metal,light}=paint(body);
  cloth.stack(orange,[
    [-.061,.303,.251,0,0,burnt],[.083,.279,.217],[.216,.347,.23],
    [.386,.427,.271,.021],[.47,.436,.241],[.568,.282,.19],[.738,.217,.164,.071],
  ],12,{warp(p,a,i,j){
    if(j===0)p[3]=chin;
    if(Math.cos(a)<-.31)p[3]=scaleRed;
  }});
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
  after.push(({time,step,walk,wind,strike,spell,surge,motion,down})=>{
    const base=parts[0];
    base.position.set(0,-.017,-.173).applyQuaternion(pelvis.quaternion).add(pelvis.position);
    for(let i=0;i<parts.length;i++){
      const wave=Math.sin(time*3.947-i*.78)*motion;
      const flick=.153*wave-.139*walk+.104*wind-.216*strike;
      parts[i].rotation.set(
        (i===0?-.553+.172*step+.126*spell:.174+.044*wave+.024*surge)*(1-down),
        (i===0?.216+.113*spell:.126)+flick+.147*down,
        .094*wave+.071*step);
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
    upper.light.oval(fire,s*.039,-.02,0,.241,.198,.223,8,4);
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
    const {cloth,light}=paint(grip);
    cloth.stack(orange,[[-.144,.064,.094,.047],[-.094,.147,.141,.031],
      [.051,.173,.168,.048],[.141,.107,.119,.037]],8);
    for(let i=-1;i<=1;i++){
      const x=i*.101;
      cloth.tube(scaleRed,[[x*.67,.051,-.016,.069],[x,.086,.112,.093],
        [x*1.13,.061,.207,.07],[x*1.19,.011,.241,.044]],6);
      cloth.tube(basalt,[[x*.849,.097,.096,.06],[x*1.073,.126,.191,.073],
        [x*1.113,.073,.309,.054],[x*1.209,-.024,.354,.031],
        [x*1.241,-.117,.356,.002]],6);
      light.tube(fire,[[x*.91,.151,.109,.006],[x*1.069,.189,.201,.012],
        [x*1.16,.118,.337,.002]],4);
    }
    cloth.tube(orange,[[-s*.093,.011,-.047,.073],[-s*.148,-.089,.08,.084],
      [-s*.131,-.119,.153,.057],[-s*.088,-.096,.177,.034]],6);
    if(s<0)joint(grip,'socket_muzzle',0,.014,.357);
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

function rage({body,head,pelvis,before,left,right}) {
  before.push(({step,walk,wind,strike,loose,skill,spell,surge,breath})=>{
    const spit=skill==='cinder_fan'?spell:0;
    const heal=skill==='kiln_heart'?spell:0;
    const lava=spell-spit-heal;
    const lunge=strike+.51*spit;
    const tuck=heal*(1-surge);
    const rise=lava+.471*heal;
    body.position.y-=.067*wind+.109*lunge-.113*rise;
    pelvis.position.y=body.position.y;
    body.position.z+=.145*lunge;
    body.rotation.set(body.rotation.x+.134-.16*wind+.207*lunge-.212*rise,
      body.rotation.y-.163-.961*wind+1.148*strike+.262*loose,body.rotation.z+.181*wind-.137*strike);
    head.rotation.y-=.776*body.rotation.y;
    head.rotation.x-=.158+.103*step-.094*wind+.046*spit+.29*rise;
    right.elbow.set(-.926,-.761+.647*wind,-.641);
    left.elbow.set(.967,-.874,-.433);
    reach(right.hand,-.657-.103*walk-.136*wind+.517*strike+.228*loose+.417*tuck-.153*lava,
      .884-.139*walk+.038*breath+.413*wind+.231*strike+.407*rise-.186*spit+.247*tuck,
      .419-.171*walk-.732*wind+.731*strike-.154*loose+.03*heal-.241*rise,
      .319-.327*wind-.426*strike-.231*rise+.217*walk,-.046+.339*strike+.831*tuck-.762*lava,
      .096+.317*wind-.358*strike-.188*loose);
    reach(left.hand,.548+.089*walk-.331*wind+.214*strike-.267*tuck+.234*lava,
      1.041+.167*walk+.071*wind-.247*strike+.237*rise-.217*spit+.249*tuck,
      .513+.166*walk+.214*wind-.672*strike-.242*rise-.104*spit,
      .119-.134*walk-.136*wind+.167*loose-.217*rise,-.214-.376*wind+.76*strike-.532*tuck+.977*lava,
      -.107-.151*wind+.294*strike+.14*lava);
  });
}

export function salamander(foe) {
  const rig=figure('kesh',foe,{hip:.829,span:.409,stance:.211,shoulder:.478,neck:.796,
    thigh:.356,shin:.367,ankle:.152,upper:.406,fore:.39,step:.411,scale:1.109});
  muzzle(rig);
  scales(rig);
  trunk(rig);
  tail(rig);
  legs(rig);
  claws(rig);
  rage(rig);
  return rig.finish();
}
