import * as THREE from 'three';
import { ease, figure, reach } from './rig.js';
import { fabricJoint, joint, mix, shade, sides, TAU } from './sculpt.js';
import { face, lock } from './faces.js';
import { sleeves, tunic, boots, gloves, gem, brass, gold, sun } from './tailor.js';
import { coatTails, sunburst } from './regalia.js';
import { feather } from './feathers.js';
import { crystal } from './inlays.js';

const hide=0x50252a, cordovan=0x81392b, ash=0x272436;
const bordeaux=0x7b1935, ruby=0xc22d40, dark=0x381531;
const hair=0x28151c, stubble=0x432025, skin=0xb56844, bone=0xffe3ac;
const felted=0x2f1e2e, damson=0x492232;
const lightGold=[0xffbb38,0xac3917,0xfff9ca];

function whiskers(rig) {
  const {head,paint,before}=rig;
  face(rig,{skin,brow:hair,iris:0x835123,mouth:0x73292a,square:.859,
    nose:1.198,lash:.957,arch:.093,age:.608,smile:.019});
  const {cloth}=paint(head);
  cloth.stack(hair,[[-.231,.198,.151,-.127],[-.076,.264,.24,-.061],
    [.131,.271,.245,-.064],[.209,.231,.217,-.031]],10);
  for(const s of sides){
    lock(cloth,hair,[[0,-.126,.237,.011],[s*.041,-.106,.252,.028],
      [s*.073,-.122,.243,.027],[s*.123,-.137,.221,.022],[s*.153,-.124,.204,.018],
      [s*.164,-.101,.191,.008],[s*.146,-.087,.186,.002]]);
    lock(cloth,stubble,[[s*.211,-.039,.079,.033],[s*.204,-.094,.122,.016],
      [s*.193,-.174,.137,.021],[s*.15,-.213,.154,.02],
      [s*.074,-.25,.181,.024],[s*.042,-.251,.192,.01]]);
    lock(cloth,0x4d2420,[[s*.189,.099,.142,.071],[s*.244,.029,.116,.054],
      [s*.27,-.013,.142,.041],[s*.27,-.069,.147,.021],[s*.238,-.094,.143,.004]],{caps:false});
    lock(cloth,stubble,[[s*.227,.067,.093,.053],[s*.264,.003,.077,.046],
      [s*.314,-.042,.088,.02],[s*.332,-.032,.117,.011],[s*.33,-.013,.133,.003]],{caps:false});
    cloth.tube(0x563123,[[s*.047,-.09,.253,.003],[s*.083,-.109,.261,.008],
      [s*.129,-.123,.238,.005],[s*.163,-.095,.198,.002]],4,{caps:false});
    for(let i=0;i<3;i++) {
      const z=.061-i*.078;
      lock(cloth,hair,[[s*.173,.196,z,.052],[s*(.218+.014*i),.096,z+.039,.063],
        [s*.264,.017,z,.044],[s*.255,-.019,z-.028,.034],
        [s*.279,-.088-i*.026,z-.031,.047],[s*.318,-.113,z-.038,.018],[s*.313,-.086,z-.056,.002]],{caps:false});
    }
  }
  for(let i=-1;i<=1;i++){
    lock(cloth,i?hair:stubble,[
      [i*.022,-.182,.213,.017],[i*.036,-.214,.208,.027],[i*.037,-.244,.194,.044],
      [i*.028,-.281,.154,.021],[i*.012,-.308+.02*Math.abs(i),.166,.002],
    ]);
  }
  const ringlets=fabricJoint(head,'ringlets',0,.067,-.177);
  const curls=paint(ringlets).cloth;
  for(let i=-3;i<=3;i++) {
    const x=i*.069,z=.104*Math.abs(i)*.333,t=.043*Math.sin(i*4.715);
    lock(curls,i%2?hair:stubble,[
      [x,.057,z-.006,.071],[x*1.163,-.061,z-.1,.086],[x*1.376,-.193,z-.067,.062],
      [x*1.191,-.229,z-.12,.067],[x*1.41,-.311+t,z-.086,.061],
      [x*1.642,-.339+t,z-.16,.026],[x*1.674,-.306+t,z-.19,.002],
    ],{caps:false});
  }
  before.push(({step,walk,wind,spell,time,motion})=>{
    ringlets.rotation.set(.01+.271*step-.085*wind+.181*spell,.126*walk,.049*Math.sin(time*3.19)*motion);
  });
}

function salute(q) {
  if(q.skill!=='glass_sight') return 0;
  return ease(1,.636,q.cast)*ease(0,.433,q.cast);
}

function felt({head,paint,before}) {
  const top=fabricJoint(head,'cavalier_hat',0,.149,-.019);
  const {cloth}=paint(top);
  const brim=(r,h,c)=>Array.from({length:19},(_,i)=>{
    const a=TAU*i/19;
    const swept=r*r*Math.max(0,-Math.sin(a))**5;
    return [.576*r*Math.sin(a),h+.121*swept+.049*r*Math.sin(a*2-.614)+.042*r*Math.cos(a),
      .493*r*Math.cos(a),c];
  });
  // His fingers follow this exact point as he dips the brim.
  const [x,y,z]=brim(1,-.027,gold)[3];
  joint(top,'salute',x,y,z);
  cloth.patch(hide,[
    brim(.407,-.031,hair),brim(.733,-.05,felted),brim(.964,-.054,hide),
    brim(1,-.051,brass),brim(1,-.027,gold),brim(.938,-.019,hide),
    brim(.714,-.01,damson),brim(.41,.004,dark),
  ],{closed:true});
  cloth.stack(felted,[
    [-.036,.376,.345],[.086,.351,.31],[.221,.316,.294,0,0,damson],
    [.285,.328,.292,-.014],[.318,.291,.251,-.018],[.259,.173,.146,-.037,0,hair],
  ],12,{warp(p,a,i){if(i>1)p[1]+=.021*Math.sin(a*2);}});
  cloth.stack(bordeaux,[[.016,.369,.339],[.039,.372,.341,0,0,damson],
    [.133,.349,.324,0,0,ruby],[.145,.345,.318,0,0,brass]],13);
  const buckle=joint(top,'buckle',-.061,.083,.336,0,-.151,0);
  const band=paint(buckle);
  band.metal.tube(gold,[
    [-.092,0,0,.011],[-.093,.046,0,.013],[-.086,.057,0,.012],
    [.084,.057,0,.012],[.094,.053,0,.014],[.094,-.058,0,.014],
    [-.089,-.058,0,.012],[-.092,0,0,.011],
  ],4,{axis:[0,0,1]});
  band.metal.tube(brass,[[-.096,.004,0,.012],[-.074,.005,.017,.018],
    [.041,.003,.012,.011]],4);
  const knot=joint(top,'plume_pin',-.257,.111,.193,0,-.46);
  sunburst(paint(knot).metal,0,0,.061,.107,{count:8});
  const plume=fabricJoint(top,'ivory_feather',-.211,.103,.171);
  const pale=paint(plume);
  const root=[0,0,0],tip=[-.717,.354,-.479];
  feather(pale.cloth,[0xc58444,bone,0xfff8ce],root,tip,.159,[0,.664,1],.977,-.582);
  feather(pale.cloth,[0x96553a,0xffdd8e,bone],root,tip,.095,[.447,1,-.25],1.324,-.176);
  // Individual vanes separate around the outside turn of the feather.
  const at=t=>[-.717*t-.043*Math.sin(Math.PI*t),.354*t+.154*Math.sin(Math.PI*t),
    -.479*t+.119*Math.sin(Math.PI*t)];
  pale.metal.tube(brass,Array.from({length:9},(_,i)=>[...at(i/8),.016-.0018*i]),4);
  for(const s of sides)for(let i=1;i<10;i++){
    const t=i*.093,w=Math.sin(t*Math.PI)*(.173+.019*Math.sin(i*4));
    const [x,y,z]=at(t+.034);
    pale.cloth.triangle(bone,[...at(t-.126),i%2?bone:sun],
      [x-w*.678-s*w*.17,y+s*w,z-s*w*.64,0xfff7df],[...at(t+.01),i%2?0xc79055:bone]);
  }
  before.push(q=>{
    const {time,motion,step,walk,draw,hold,loose,spell,down,channel}=q;
    const tip=salute(q)*q.surge, aim=Math.max(draw,hold,channel);
    top.rotation.set(-.077-.077*step-.039*aim+.091*tip-.061*loose,
      .034*walk,.071-.073*walk+.123*down-.174*tip);
    plume.rotation.set(.063*Math.sin(time*4.212)*motion+.264*step+.131*spell,
      -.133*step+.083*walk-.253*loose,.113*walk-.071*Math.cos(time*3.255)*motion+.143*aim+.187*loose);
  });
}

function surcoat(rig) {
  const {body,paint,pair,livery}=rig;
  tunic(rig,{shirt:bordeaux,hem:dark,sash:livery.flag,edge:gold,width:.976,length:.165});
  const {metal,cloth}=paint(body);
  coatTails(rig,{hue:bordeaux,trim:gold,lining:dark,length:.714,width:.471,gap:.826,folds:6});
  cloth.stack(dark,[[.394,.346,.227],[.47,.376,.245,0,0,ruby],
    [.514,.379,.24],[.636,.306,.214,0,0,bordeaux],[.649,.313,.22,0,0,gold]],12,
    {arc:TAU-1.387,start:.693});
  for(const s of sides){
    cloth.patch(bone,[
      [[0,.338,.239,brass],[s*.032,.374,.246,hide],[s*.061,.354,.238,brass]],
      [[0,.429,.267,bone],[s*.048,.46,.261,sun],[s*.099,.445,.234,brass]],
      [[0,.481,.257,hide],[s*.041,.49,.254,bone],[s*.132,.523,.177,brass]],
      [[0,.533,.222,brass],[s*.074,.533,.217,bone],[s*.148,.556,.151,hide]],
    ]);
    cloth.patch(ruby,[
      [[s*.009,.091,.218],[s*.149,.222,.198,hide]],
      [[s*.106,.333,.253],[s*.271,.329,.192,bordeaux]],
      [[s*.222,.526,.182],[s*.309,.422,.166,dark]],
      [[s*.211,.631,.151],[s*.239,.497,.205]],
    ]);
    metal.tube(gold,[[s*.01,.1,.216,.008],[s*.116,.331,.273,.014],
      [s*.236,.512,.187,.013],[s*.21,.647,.18,.008]],5);
    for(let i=0;i<3;i++) {
      gem(metal,gold,s*(.058+i*.055),.164+i*.086,.229-i*.002,.018,.023,.012,4);
    }
  }
  cloth.tube(hide,[[.314,.511,.043,.072,.036],[.22,.454,.241,.077,.042],
    [.053,.328,.29,.069,.031],[-.151,.204,.226,.072,.042],[-.26,.089,.127,.046,.027]],6);
  gem(metal,gold,.084,.344,.31,.073,.104,.022);
  gem(metal,dark,.084,.346,.331,.044,.067,.014);
  cloth.tube(hide,[[.306,.514,-.076,.071,.047],[.116,.392,-.214,.076,.031],
    [-.213,.176,-.143,.076,.032],[-.253,.083,-.051,.069,.03]],5);
  for(const {s,arm,shin} of pair){
    const blade=paint(shin).metal;
    blade.tube(brass,[[s*.032,-.318,.12,.007],[s*.069,-.236,.122,.019],
      [s*.076,-.136,.141,.023],[s*.102,-.053,.091,.009]],4);
    gem(blade,gold,s*.053,-.137,.146,.032,.052,.013,4);
    const cap=paint(arm);
    cap.cloth.stack(hide,[[-.162,.178],[-.087,.217,undefined,0,0,bordeaux],
      [-.047,.209,undefined,0,0,gold],[.029,.181,undefined,0,0,cordovan],
      [.089,.123],[.104,.056,undefined,0,0,brass]],9,
      {warp(p,a){p[1]+=.06*Math.max(0,s*Math.sin(a));}});
    cap.cloth.stack(livery.flag,[[-.226,.139],[-.179,.152],[-.132,.141]],7);
  }
  const badge=joint(body,'compass',0,.343,-.243,0,Math.PI);
  sunburst(paint(badge).metal,0,0,0,.151,{edge:brass,core:sun});
}


function raisedGlass(q) {
  return q.sightUp*(q.skill==='glass_sight' ? ease(1,.49,q.cast) : 1);
}

function trueflight(q) {
  return q.skill==='trueflight' ? ease(.749,.642,q.cast)*ease(.159,.50,q.cast) : 0;
}

// The brass wings frame a floating amber bolt. The right grip drives
// the entire assembly, leaving the other hand free to throw or salute.
function focus(rig) {
  const {right,left,paint,before}=rig;
  const device=joint(right.hand,'weapon');
  const {metal,cloth}=paint(device);
  cloth.tube(hide,[[0,-.108,0,.051],[0,.034,0,.054],[0,.132,.036,.061]],7);
  cloth.tube(cordovan,[
    [-.109,-.017,-.346,.062,.109,hide],[-.083,.007,-.296,.078,.112],
    [-.046,.051,-.124,.071,.079],[-.003,.113,.017,.081,.074],[0,.084,.293,.087,.086],
    [0,.073,.501,.109,.091],[0,.098,.647,.093,.083],[0,.091,.74,.068,.077],
  ],8,{warp(p,a,i,j){p[3]=shade(p[3],.866+.326*Math.sin(a*3+i*.746));}});
  metal.tube(brass,[[-.126,-.041,-.371,.073,.113],[-.111,-.028,-.338,.085,.121,gold],
    [-.081,.002,-.293,.086,.127]],7);
  for(const s of sides){
    metal.tube(gold,[[s*.063-.054,.043,-.19,.008],[s*.094,.112,.109,.018],
      [s*.101,.089,.332,.014],[s*.104,.135,.647,.016]],4);
  }
  const sight=joint(device,'glass_sight',0,.24,.193,Math.PI*.5);
  const lens=paint(sight);
  lens.metal.stack(gold,[[-.114,.059],[-.096,.073],[-.04,.067,undefined,0,0,brass],
    [.051,.041],[.1,.082],[.149,.079,undefined,0,0,brass]],8);
  lens.light.stack(0x48858e,[[-.119,.053],[-.109,.041],[.148,.06],[.167,.057]],8);
  gem(lens.light,0xd9fff1,-.014,.168,.007,.026,.008,.026,5);
  gem(lens.light,sun,.023,.167,-.023,.009,.006,.013,4);
  const sunRune=joint(device,'sun_core',0,.082,.674);
  const core=paint(sunRune);
  gem(core.metal,0xa9552c,0,0,0,.186,.148,.158);
  crystal(core.light,lightGold,0,0,.126,.106,.127);
  const fins=[];
  for(const s of sides){
    const arm=joint(device,s>0?'fin_l':'fin_r',s*.087,.104,.642);
    const {metal,cloth}=paint(arm);
    metal.tube(gold,[
      [0,0,0,.057,.067],[s*.186,.011,.019,.068,.071],
      [s*.319,.046,-.047,.053,.057,brass],[s*.431,.049,-.167,.042,.04],
      [s*.506,.071,-.31,.021,.023,sun],[s*.583,.113,-.383,.003,.003],
    ],6,{axis:[0,1,0]});
    for(let i=0;i<3;i++){
      const x=s*(.104+i*.098);
      feather(cloth,[brass,gold,sun],[x,.024,-.031],[x+s*.154,.086+i*.029,-.296-.047*i],
        .071,[s*.281,1,.393],.292,.235*s);
    }
    metal.tube(brass,[[s*.013,.01,-.014,.018],[s*.316,.102,-.087,.021],
      [s*.463,.098,-.191,.014],[s*.558,.113,-.367,.006]],4);
    gem(metal,brass,s*.314,.083,-.073,.066,.046,.071,5);
    gem(paint(arm).light,sun,s*.314,.126,-.073,.028,.012,.038,4);
    fins.push({arm,s});
  }
  const bolt=joint(device,'sun_bolt',0,.166,.487,Math.PI*.5);
  const flare=paint(bolt);
  crystal(flare.light,lightGold,0,.341,0,.049,.319);
  joint(device,'socket_muzzle',0,.166,1.087);
  const charge=joint(left.hand,'kickback_charge',0,.142,.041);
  const cap=paint(charge);
  cap.metal.oval(brass,0,0,0,.123,.131,.121,7,4);
  gem(cap.light,sun,0,.117,0,.054,.087,.061);
  joint(left.hand,'socket_ability',0,.139,.083);
  before.push(q=>{
    const {time,motion,draw,hold,spell,surge,skill,down,channel}=q;
    const sightUp=raisedGlass(q);
    const longShot=skill==='meridian' ? hold : 0;
    const flash=trueflight(q);
    const toss=skill==='grenade'?spell:0;
    const aim=Math.min(1,draw+hold+channel+spell-toss);
    const scatter=(1-q.draw)*Math.max(q.loose,flash);
    for(const {s,arm} of fins) {
      arm.rotation.y=s*(-1.163+1.071*aim-.168*surge+.453*toss+.816*down);
      arm.rotation.z=s*(.139+.053*Math.cos(time*3.771)*motion-.044*aim-.303*scatter);
    }
    const thrown=q.cast<.647?0:1;
    charge.scale.setScalar(.001+toss*thrown);
    bolt.scale.setScalar(.001+(1-down)*Math.max(.849,aim+sightUp*.17)*(1-Math.max(hold,flash)));
    sight.scale.setScalar(1+.26*sightUp+.18*Math.max(channel,longShot));
    sunRune.rotation.z=time*.601*motion+aim*1.14;
  });
  right.rest={x:0,y:2.753,z:.006,height:.232,width:.951};
}

function stance({body,pelvis,head,before,right,left}) {
  const support=new THREE.Vector3(), eye=new THREE.Vector3();
  const sightLine=head.getObjectByName('eye_r');
  const brim=head.getObjectByName('salute'), hat=brim.parent;
  const touch=new THREE.Vector3();
  const approach=new THREE.Quaternion().setFromEuler(new THREE.Euler(.332,-.922,-.206,'YXZ'));
  const arc=new THREE.Quaternion();
  const open=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.86,-2.36,.384,'YXZ'));
  before.push(q=>{
    const {channel,draw,hold,loose,walk,step,breath,skill,spell,surge}=q;
    const sightUp=raisedGlass(q);
    const toss=skill==='grenade'?spell:0;
    const focus=salute(q);
    const bolt=skill==='glass_sight'?0:spell-toss;
    const aim=Math.min(1,draw+hold+channel+bolt+.221*focus+.144*sightUp);
    // The held star snaps up first and settles over the next draw.
    const heavy=skill==='meridian' ? ease(1,.794,q.recovery)*ease(.472,.794,q.recovery) : 0;
    const recoil=(loose+.817*heavy+.62*trueflight(q))*(1-draw);
    const free=toss+focus;
    body.position.y-=.091*aim+.078*toss;
    pelvis.position.y=body.position.y;
    // Keep the front shoulder under the supporting palm as the body
    // rocks back. The eyes and both grips then travel as one.
    body.rotation.y*=1-.854*aim;
    body.rotation.z*=1-.78*aim-.541*toss-.351*Math.sin(Math.PI*aim);
    body.rotation.x+=.198*q.hurt*(toss+aim);
    head.rotation.y*=1-.854*aim;
    head.rotation.z*=1-.78*aim;
    body.rotation.y-=.158+.591*aim+.33*toss;
    body.rotation.x+=.053+.088*aim-.129*recoil-.1*toss-.173*step*aim;
    body.position.z-=.037*heavy;
    body.rotation.z+=.011*walk*aim;
    head.rotation.x+=.113*step*aim;
    head.rotation.y-=.889*body.rotation.y;
    head.rotation.x-=.11-.052*aim-.104*focus*surge;
    head.rotation.z+=.047*(1-aim)-.112*focus*surge;
    eye.copy(sightLine.position).applyQuaternion(head.quaternion).add(head.position)
      .applyQuaternion(body.quaternion).add(body.position);
    right.elbow.set(-.947,-.641+.436*aim,-.181);
    left.elbow.set(.331+.693*focus+.703*toss,-.96+.445*focus+.324*toss,-.173-.295*focus-.644*toss);
    reach(right.hand,
      mix(-.286-.065*walk,eye.x,aim)-.146*free-.036*recoil,
      mix(.969+.036*breath-.084*walk,eye.y-.24,aim)-.121*toss+.008*recoil-.093*focus,
      mix(.291-.076*walk,eye.z+.061,aim)+.054*recoil+.021*step*(1-aim),
      mix(-.164+.134*step+.051*walk,0,aim)-.191*recoil+.587*toss+.116*focus,
      mix(.723+.151*walk,0,aim)-.749*toss-.184*focus,
      mix(.297-.087*walk,0,aim)+.16*toss);
    support.set(.044,-.006,.447).applyQuaternion(right.hand.quaternion).add(right.hand.position);
    reach(left.hand,
      mix(support.x,.577-.191*surge*toss,toss),
      mix(support.y,1.522-.271*surge*toss,toss),
      mix(support.z,.421+.321*surge*toss,toss),
      mix(Math.PI/2+right.hand.rotation.x,-.937+.637*surge,toss),
      mix(right.hand.rotation.y,-.61,toss),mix(.094,.289,toss));
    if(focus>0) {
      touch.copy(brim.position).applyQuaternion(hat.quaternion).add(hat.position)
        .applyQuaternion(head.quaternion).add(head.position)
        .applyQuaternion(body.quaternion).add(body.position);
      touch.x+=.028; touch.y-=.238; touch.z+=.04;
      left.hand.position.lerp(touch,focus);
      left.hand.position.x+=.159*Math.sin(Math.PI*focus);
      // Route the palm outwards. Direct interpolation can choose opposite
      // half turns on consecutive frames as the torso twists.
      arc.copy(approach).slerp(open,focus);
      left.hand.quaternion.slerp(approach,focus).slerp(arc,focus);
    }
  });
}

export function cavalier(foe) {
  const rig=figure('alexander',foe,{hip:.921,span:.293,shoulder:.493,neck:.816,stance:.157,
    thigh:.426,shin:.43,ankle:.129,upper:.385,fore:.379,scale:1.025});
  boots(rig,{trousers:ash,upper:cordovan,toe:hide,shin:hide,cuff:brass,width:.938});
  sleeves(rig,{shirt:ruby,bracer:hide,trim:gold,width:.973});
  gloves(rig,{palm:hide,fingers:cordovan,cuff:gold,width:.921,
    release:(q,s)=>s<0 ? 0 : q.skill==='grenade' ? q.spell*ease(.716,.526,q.cast) : .834*salute(q),
  });
  whiskers(rig);
  felt(rig);
  surcoat(rig);
  focus(rig);
  stance(rig);
  return rig.finish();
}
