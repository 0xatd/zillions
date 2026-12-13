import { fabricJoint, joint, mix, sides, shade } from './sculpt.js';
import { ease, figure, reach } from './rig.js';
import { face, lock as hair } from './faces.js';
import { boots, gem, gloves, sleeves, tunic, brass } from './tailor.js';
import { tabard } from './regalia.js';
import { pelt } from './mantles.js';
import { longbow, quiver } from './archers.js';

const oak=0x714633, buckskin=0xb27648, elk=0xbe9e77, tawny=0x4f3131, chamois=0xeec275;
const sea=0x225870, sapphire=0x263a54, dark=0x121b32, tide=0x459fa3;
const pine=0x12383e, cyan=0x1dedda, wave=0x83ffe7, moss=0x388179;

// Roots run into the crown and the tips taper to a point.
const lock=(layer,tint,points)=>hair(layer,tint,points,{caps:false});

function hunter(rig) {
  const {head,paint,before}=rig;
  face(rig,{skin:0xc98561,iris:cyan,arch:.197,brow:dark,square:.811,glow:true,
    ears:false,lipWidth:1.037,nose:1.127,age:.499,lash:.908,smile:-.006});
  const {cloth}=paint(head);
  cloth.stack(dark,[
    [-.222,.176,.089,-.118],[-.096,.247,.148,-.109],[.064,.294,.213,-.071],
    [.196,.271,.241,-.027],[.284,.211,.206,-.014],[.341,.109,.115,-.096],
  ],12);
  for(const s of sides) {
    // Paint follows the ridge of the cheek down to the jaw.
    cloth.patch(moss,[
      [[s*.117,-.148,.184],[s*.123,-.142,.187]],
      [[s*.129,-.071,.201],[s*.153,-.083,.193]],
      [[s*.104,-.044,.219],[s*.147,-.035,.201]],
      [[s*.21,-.01,.147],[s*.193,.008,.164]],
    ]);
    cloth.tube(tide,[[s*.036,.058,.245,.003],[s*.047,.119,.227,.014],
      [s*.043,.171,.211,.004]],4);
    lock(cloth,sapphire,[[s*.102,.108,.196,.036,.017],[s*.177,.22,.248,.037,.019],
      [s*.18,.314,.147,.018,.016],[s*.127,.344,.074,.005,.004]]);
    // Alternating locks are swept back in opposite arcs to expose his brow.
    lock(cloth,sapphire,[[s*.044,.162,.19,.054,.039],[s*.103,.239,.206,.079,.061],
      [s*.162,.302,.098,.104,.086],[s*.18,.284,-.137,.115,.089],
      [s*.126,.166,-.307,.066,.053],[s*.067,.101,-.364,.005,.005]]);
    lock(cloth,dark,[[s*.036,.278,.08,.087,.109],[s*.144,.242,.131,.103,.106],
      [s*.23,.143,.151,.059,.066],[s*.257,.037,.138,.053,.054],[s*.219,-.071,.168,.041,.044],
      [s*.179,-.168,.206,.006,.006]]);
    lock(cloth,sapphire,[[s*.156,.183,.121,.089,.073],[s*.229,.121,.114,.083,.05],
      [s*.299,.144,.068,.071,.044],[s*.385,.163,-.056,.027,.048],[s*.467,.149,-.121,.003,.005]]);
    lock(cloth,sea,[[s*.098,.21,.19,.026,.019],[s*.164,.144,.238,.036,.021],
      [s*.173,.099,.223,.022,.023],[s*.122,.067,.219,.004,.003]]);
    // A dark S-shaped forelock catches the painted blue edge light.
    lock(cloth,dark,[[s*.031,.264,.176,.057],[s*.09,.223,.216,.056],
      [s*.121,.156,.244,.037],[s*.101,.071,.253,.014],[s*.121,.029,.226,.003]]);
    lock(cloth,sea,[[s*.016,.256,.212,.01],[s*.097,.261,.243,.018],
      [s*.139,.186,.263,.007],[s*.108,.115,.259,.002]]);
    lock(cloth,sea,[[s*.131,.273,.124,.009],[s*.207,.227,.179,.023],
      [s*.281,.172,.154,.014],[s*.392,.194,.009,.003]]);
    const tail=fabricJoint(head,s>0?'locks_l':'locks_r',s*.184,.1,-.121);
    const mane=paint(tail);
    for(let j=0;j<4;j++) {
      const k=j/3,t=.23*Math.PI+j*.811;
      const x=Math.sin(t)*.131,z=Math.cos(t)*.194-.052;
      const dy=(j%2)*.095+.027*j;
      lock(mane.cloth,j%2?sapphire:dark,[
        [s*(x-.057),.108,z,.09,.071],[s*(x+.014),-.089,z-.023,.112,.103],
        [s*(x-.012),-.216-dy,z-.08,.08,.086],
        [s*(x+.067),-.309-dy,z-.071,.069,.064],
        [s*(x+.089),-.402-dy,z,.037,.056],
        [s*(x+.019),-.493-dy,z+.019*k,.005,.005],
      ]);
    }
    lock(mane.cloth,sea,[
      [s*.03,.091,-.072,.016],[s*.064,-.074,-.275,.027],
      [s*.054,-.19,-.343,.009],[s*.034,-.272,-.343,.004],
    ]);
    lock(mane.cloth,sea,[
      [s*.093,.044,.028,.013],[s*.184,-.116,.006,.023],
      [s*.183,-.221,-.051,.016],[s*.233,-.367,-.012,.009],[s*.207,-.472,.091,.002],
    ]);
    lock(mane.cloth,sapphire,[
      [-s*.063,.121,-.081,.057],[-s*.117,-.067,-.19,.087],[-s*.174,-.202,-.234,.081],
      [-s*.118,-.316,-.261,.064],[-s*.096,-.457,-.223,.033],[-s*.136,-.531,-.207,.004],
    ]);
    before.push(q=>{
      const {time,motion,walk,step,wind,surge,down,breath}=q;
      tail.rotation.x=(.16+.061*breath+.568*step+.081*s*walk+.198*surge)*(1-down)-.28*down;
      tail.rotation.y=.119*Math.sin(time*2.81+s)*motion+.293*walk-.135*wind;
    });
  }
  lock(cloth,sapphire,[[0,.173,.193,.038,.034],[-.038,.247,.224,.062,.039],
    [-.029,.339,.098,.071,.07],[.044,.355,-.086,.084,.051],[.045,.302,-.274,.024,.038],
    [-.051,.247,-.345,.005,.007]]);
}

function antlers({head,paint,before}) {
  for(const s of sides){
    const antler=joint(head,s>0?'antler_l':'antler_r',s*.212,.129,-.066);
    const {metal}=paint(antler);
    metal.tube(buckskin,[
      [0,0,0,.082,.081,oak],[s*.113,.055,.037,.071,.079],
      [s*.224,.112,.086,.06,.061,chamois],[s*.369,.139,.041,.05,.047],
      [s*.457,.179,.001,.042,.048,moss],
    ],6);
    metal.tube(elk,[[s*.157,.079,.064,.056],[s*.16,.153,.085,.039],
      [s*.142,.214,.051,.029],[s*.094,.264,.037,.003]],6);
    const flame=joint(antler,s>0?'stag_light_l':'stag_light_r',s*.376,.141,.039);
    const {light}=paint(flame);
    const tine=nodes=>light.tube(cyan,nodes.map(([x,y,z,w,c])=>[s*x,y,z,w,w*.864,c]),5,
      {warp(p,a,i,j){p[3]=shade(p[3],j%3?.87:1.28);}});
    tine([[-.043,-.011,.01,.045,moss],[.087,.042,-.045,.057],[.17,.138,-.061,.042],
      [.207,.283,-.131,.024,wave],[.194,.36,-.098,.003,wave]]);
    tine([[.049,.021,-.031,.031],[.064,.131,.022,.032],[.047,.191,.052,.022,wave],
      [-.019,.269,.127,.003,wave]]);
    tine([[.091,.052,-.04,.032],[.157,.08,-.162,.026],[.198,.115,-.199,.018,wave],
      [.218,.217,-.231,.003,wave]]);
    before.push(q=>{
      const tension=Math.max(q.draw,q.hold);
      const curl=.041*Math.sin(3.8*q.time+s)*q.motion;
      flame.rotation.x=curl-.163*q.step-.112*q.loose;
      flame.rotation.z=s*(.079*tension-.144*q.surge)+curl;
      flame.scale.setScalar(1+.19*tension+.157*q.spell+.331*q.surge+.034*q.breath-.857*q.down);
    });
  }
}

function ward(q) {
  return q.skill==='phase_brake'||q.skill==='compression_well';
}

function leathers(rig) {
  const {body,paint,livery}=rig;
  boots(rig,{trousers:pine,upper:oak,toe:tawny,shin:oak,cuff:elk});
  tunic(rig,{shirt:oak,hem:pine,sash:tawny,edge:chamois,width:1.04});
  sleeves(rig,{shirt:tawny,bracer:pine,trim:elk,width:1.087});
  gloves(rig,{palm:oak,fingers:buckskin,cuff:chamois,width:1.038,
    release:(q,s)=>s<0?Math.max(q.loose,ward(q)?q.spell:q.spell*ease(.59,.37,q.cast)):0,
  });
  pelt(rig,{hue:elk,shadeColor:oak,width:.467,depth:.281,pieces:17,rise:.08});
  const {cloth,metal,light}=paint(body);
  for(const s of sides){
    cloth.tube(tawny,[[s*.318,.447,.143,.051,.042],[s*.177,.354,.249,.048,.029],
      [s*.102,.271,.257,.053,.026],[s*.2,.169,.183,.05,.023],[s*.231,.069,.102,.056,.035]],5);
    metal.tube(chamois,[[s*.341,.435,.173,.013],[s*.211,.36,.263,.017],
      [s*.126,.252,.269,.016],[s*.28,.103,.126,.012]],4);
  }
  gem(metal,brass,0,.306,.264,.125,.153,.072);
  gem(metal,chamois,0,.306,.31,.082,.136,.054);
  gem(light,livery.gem,0,.306,.347,.043,.093,.031);
  tabard(rig,{panel:livery.flag,edge:elk,width:.159,length:.596,emblem:({metal})=>{
    for(const s of sides) metal.tube(chamois,[[0,-.456,.161,.014],[s*.068,-.338,.143,.011],
      [s*.042,-.192,.108,.014],[s*.093,-.141,.076,.007]],4);
  }});
  for(const {s,arm} of rig.pair) {
    const {metal}=paint(arm);
    metal.stack(pine,[
      [-.211,.117],[-.167,.149],[-.13,.161,undefined,0,0,chamois],[-.052,.172],[.072,.143],
    ],8,{warp(p,a){p[1]-=Math.max(0,s*Math.sin(a))*.067;}});
    gem(metal,elk,s*.161,-.161,0,.03,.098,.067,5);
  }
}

function branch({metal,light},s) {
  for(const t of sides){
    metal.tube(chamois,[[t*.04,s*.281,.074,.024],[t*.092,s*.382,.089,.048],
      [t*.104,s*.493,.087,.03],[t*.073,s*.619,.013,.009]],5);
  }
  light.tube(cyan,[[0,s*.365,.091,.032],[0,s*.541,.139,.048],
    [0,s*.671,.092,.027],[0,s*.763,.006,.004]],5);
  metal.tube(tide,[[0,s*.639,-.062,.029],[0,s*.731,-.198,.037],
    [0,s*.829,-.289,.026],[0,s*.927,-.245,.009]],6);
}

function stalk(rig) {
  const {head,body,pelvis,left,right,before}=rig;
  const holder=quiver(rig,oak,elk,cyan);
  // An inlaid pair of tines echoes his silhouette from the lane camera.
  const {metal,light}=rig.paint(holder);
  for(const s of sides) {
    const at=(a,y,w)=>[s*.144*Math.sin(a),y,-.144*Math.cos(a),w];
    metal.tube(chamois,[at(0,-.294,.009),at(.186,-.134,.013),at(.593,-.018,.018),
      at(.664,.051,.013),at(.42,.163,.004)],4,{caps:false});
    metal.tube(elk,[at(.485,-.047,.011),at(.984,.023,.013),at(1.36,.123,.003)],4,{caps:false});
  }
  light.facet(rig.livery.gem,[[0,-.095,-.143],[.047,-.018,-.138],
    [0,.09,-.151],[-.047,-.018,-.138]],[0,-.019,-.181]);
  // Two fitted straps carry the quiver between the right shoulder
  // and waist, leaving an open gap for the moving locks of hair.
  const sling=rig.paint(body);
  sling.cloth.tube(tawny,[[-.557,.452,-.347,.083,.048],[-.449,.452,-.24,.084,.041],
    [-.304,.453,-.143,.077,.05],[-.189,.428,-.092,.058,.032]],6,{axis:[0,1,0]});
  sling.metal.tube(elk,[[-.562,.484,-.344,.013],[-.449,.497,-.217,.013],
    [-.31,.509,-.12,.012]],5);
  sling.cloth.tube(tawny,[[-.209,.016,-.328,.076],[-.17,.067,-.211,.062],
    [.086,.146,-.161,.06]],6,{axis:[0,1,0]});
  gem(sling.metal,chamois,-.418,.454,-.164,.031,.045,.038,5);
  holder.rotation.z=.473;
  holder.position.y-=.072;
  holder.rotation.y=-.218;
  before.push(q=>{
    const {draw,hold,loose,surge,spell,skill,breath,walk,step}=q;
    const shock=skill==='phase_brake'?spell:0;
    const well=skill==='compression_well'?spell:0;
    const fault=spell-shock-well;
    const aim=Math.max(draw,hold,fault);
    const looseShot=Math.max(loose, fault*ease(.601,.32,q.cast));
    body.position.y-=.054*aim+.093*shock-.087*well;
    pelvis.position.y=body.position.y;
    // Settle into the sight line during a moving shot.
    const gather=Math.sin(Math.PI*aim);
    body.position.x*=1-.81*aim;
    body.rotation.x+=.226*q.hurt*(aim+shock+.39*gather)-.188*step*(aim+.793*shock);
    body.rotation.y*=1-.84*aim;
    body.rotation.z*=1-.84*aim-.327*gather-.762*shock;
    head.rotation.x+=.128*step*(aim+.793*shock)-.132*q.hurt*(aim+shock);
    head.rotation.y*=1-.81*aim;
    head.rotation.z*=1-.81*aim;
    body.rotation.y-=.428+.384*aim+.209*shock-.21*well;
    body.rotation.x+=.107-.108*aim-.083*looseShot+.174*shock-.219*well;
    body.position.z-=.063*aim;
    head.rotation.y+=.057+.115*aim-.81*body.rotation.y;
    head.rotation.x-=.103-.199*aim+.146*shock-.224*well;
    right.elbow.set(-1.064,-.415+.511*aim+.047*fault,-.132);
    // The basic shot rides parallel to the horizon. Faultline is driven
    // into the ground, then its force rocks him back on the rear heel.
    body.rotation.x+=.066*fault-.121*fault*looseShot;
    head.rotation.x+=.058*fault;
    body.rotation.z-=.059*fault;
    head.rotation.z+=.048*fault;
    left.elbow.set(.394+.351*shock,-.89,-.319-.481*shock);
    reach(left.hand,
      mix(.404-.106*walk,-.167,aim)-.151*gather+.187*well+.151*shock,
      mix(1.021-.072*walk+.018*breath,1.513,aim)+.058*looseShot+.712*well-.084*shock-.114*fault,
      mix(.511+.031*step,.781,aim)+.056*gather-.026*looseShot-.134*shock-.144*well,
      -.342+.319*aim+.186*walk*(1-aim)-.279*looseShot+.179*fault+.41*shock-.134*well,
      .285-.227*aim+.181*step*(1-aim)+.289*well+.459*shock,
      -.881+.765*aim-.209*fault+(.063*walk-.234*step)*(1-aim)+.041*well-.369*shock);
    reach(right.hand,
      mix(-.296+.062*walk,-.149,aim)-.171*looseShot-.147*well-.163*shock,
      mix(1.116+.065*walk+.042*step,1.589,aim)+.071*looseShot+.718*well+.068*shock-.337*surge*shock,
      mix(.413-.097*walk,.321,aim)-.041*looseShot+.022*fault+.035*shock+.077*gather-.149*well,
      -.196-.088*walk-.161*aim+.227*looseShot-.489*well+.798*shock,
      .296+.058*walk+.33*aim-.311*looseShot-.427*well-.281*shock,
      .287+.048*walk+.142*aim+.328*well);
  });
  const beacon=joint(right.hand,'hart_sigil',0,.103,.107);
  const sigil=rig.paint(beacon).light;
  gem(sigil,cyan,0,.134,0,.081,.177,.086,5);
  for(const s of sides) {
    gem(sigil,wave,s*.109,.101,.044,.047,.118,.052,4);
  }
  before.push(q=>{
    beacon.scale.setScalar(ward(q) ? .001+q.spell+.351*q.surge : .001);
  });
  const draw=q=>q.draw+(q.skill==='faultline'?q.spell*ease(.428,.749,q.cast):0);
  longbow(rig,oak,chamois,tide,cyan,{branch,draw,string:wave});
}

export function hart(foe){
  const rig=figure('tynor',foe,{hip:.932,neck:.838,shoulder:.49,span:.311,ankle:.127,
    upper:.401,fore:.396,thigh:.427,shin:.432,scale:1.044});
  hunter(rig);
  antlers(rig);
  leathers(rig);
  stalk(rig);
  return rig.finish();
}
