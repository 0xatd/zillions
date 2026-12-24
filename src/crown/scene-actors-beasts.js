import * as THREE from 'three';
import { joint, shade, sides, TAU, workshop } from '../captains/sculpt.js';
import { ease } from '../captains/rig.js';

const night=0x160e31, bone=0xffe5a6, gilt=0xffaa28;
const flame=shade(0xff7f16,2), glow=shade(0x5bffff,2.7), lime=shade(0xc1ff28,1.55);

// A pair of raptor legs, or three alternating pairs under the crab.
// All use the same planted stride as the guards, with different spacing.
function legs(node,skin,crab) {
  const feet=[];
  for(const s of sides)for(let i=0;i<(crab?3:1);i++) {
    const x=crab?(i===1?.884:.694):.197;
    const hip=joint(node,'hip',s*x,.72,crab?.38-i*.432:0);
    const knee=joint(hip,'knee',0,-.394,0);
    const foot=joint(knee,i?'hind-foot':'foot',0,-.361,0);
    const shell=crab?0xc93726:0x218b78;
    skin(hip).tube(shell,[[crab?-.44*s:0,0,0,.151],[.04*s,-.072,0,.181],
      [.057*s,-.242,0,.156,.137,crab?0xff7131:0x3fc886],[0,-.413,0,.083,.074,night]],5);
    skin(knee).stack(night,[[-.363,.059],[-.132,.123,undefined,0,0,shell],
      [-.072,.136,undefined,0,0,crab?gilt:lime],[.048,.071]],5);
    skin(foot).tube(shell,[[0,0,-.097,.079],[0,-.015,.059,.094,.079],
      [s*.034,-.082,.24,.01,.01,bone]],5);
    feet.push({s,hip,knee,foot,delay:i===1?.5:0});
  }
  return feet;
}

function skimmer(body,skin,p) {
  const emerald=0x1b9064, jade=0x4fee96;
  const head=joint(body,'head',0,.32,.47);
  const mouth=joint(head,'jaw',0,-.111,.063);
  const tail=joint(body,'whip-tail',0,.046,-.31);
  const back=skin(body), skull=skin(head);
  back.tube(emerald,[[0,.105,-.556,.086],[0,.059,-.3,.256,.248,p.cloth],
    [0,.082,.078,.312,.339],[0,.174,.324,.234,.263,jade],[0,.323,.468,.139]],8);
  skin(tail).tube(emerald,[[0,.095,0,.18],[0,.157,-.359,.123,.131,jade],
    [0,.426,-.822,.083,.076,p.cloth],[0,.507,-1.011,.136,.033,lime],
    [0,.587,-1.29,.014,.012,bone]],6);
  skull.stack(emerald,[[-.102,.296,.372,.122,0,night],[-.049,.33,.415,.098,0,jade],
    [.093,.337,.341,.074],[.226,.273,.272,-.006],[.342,.077,.119,-.102,0,jade]],8);
  skin(mouth).stack(gilt,[[-.126,.169,.209,.194],[-.02,.292,.357,.104,0,bone],
    [.021,.281,.345,.093,0,0x79153e]],7);
  const fins=[];
  for(const s of sides) {
    skull.tube(emerald,[[.193*s,.123,-.043,.131],[.362*s,.343,-.183,.106,.073,jade],
      [.469*s,.509,-.408,.021,.01,lime]],5);
    skull.oval(night,s*.217,.119,.301,.134,.118,.063,6,4);
    skull.oval(lime,s*.217,.114,.347,.105,.077,.046,6,4);
    skull.oval(night,s*.211,.113,.391,.019,.06,.012,4,3);
    for(let i=0;i<2;i++)skull.tube(bone,[[s*(.13+i*.116),-.062,.453-.093*i,.049],
      [s*(.131+i*.123),-.248+i*.074,.479-.083*i,.005]],4);
    const wing=joint(body,'sail',s*.209,.23,.116);
    const m=skin(wing);
    m.tube(emerald,[[0,0,0,.125],[s*.379,.288,.152,.094,.086,jade],
      [s*.82,.419,-.057,.067,.059,lime],[s*1.123,.417,-.46,.009,.008,bone]],6);
    const tips=[[1.123,.417,-.46],[.857,.282,-.35],[.741,.164,-.709],
      [.504,.131,-.424],[.377,.067,-.889],[.206,.048,-.475],[.061,0,-.477]];
    for(let i=0;i<tips.length-1;i++) {
      const edge=j=>[s*tips[j][0],tips[j][1],tips[j][2],j%2?0x56c52a:lime];
      m.facet(i%2?p.hem:emerald,[[0,0,0],[s*.386,.288,.152],edge(i),edge(i+1)],
        [s*(.208+.28*tips[i][0]),.148,-.182,0x5cda48]);
    }
    fins.push({wing,s});
  }
  return ({t,wave,move,breath,draw,slam,hit,damp})=>{
    body.position.set(.054*wave,.715+.058*breath-.112*draw+.118*slam,.38*slam-.171*draw);
    body.rotation.set(.07+.096*move-.32*draw+.22*slam-.275*hit,.133*wave,-.117*wave);
    head.rotation.set(-.192-.19*move-.2*slam,.137*breath-.19*wave,.157*draw);
    mouth.rotation.x=.094+.081*breath+.82*draw+.11*slam;
    tail.rotation.set(.147*breath-.46*slam,.56*wave+.172*Math.sin(t*4)*damp,0);
    for(const {s,wing} of fins) {
      wing.rotation.z=s*(.27*breath+.66*move*Math.cos(t*16)+.577*draw-1.02*slam);
      wing.rotation.y=s*(.195+.14*move-.482*draw+.19*slam);
    }
  };
}

function shellback(body,skin,p) {
  const rust=0x951b28, shell=0xe33a20, orange=0xff7021;
  const m=skin(body);
  m.stack(rust,[[-.277,.496,.488,.025,0,night],[-.169,.788,.591,0,0,p.iron],
    [.022,.956,.74,0,0,p.cloth],[.151,1.001,.822,0,0,orange],[.224,.864,.795,-.033,0,shell],
    [.49,.664,.636,-.093],[.632,.317,.397,-.151,0,orange],[.66,.198,.241,-.151]],10,
    {flat:true,warp(pt,a,i){ if(i>3)pt[1]-=.19*Math.cos(a); }});
  // A broken, crenellated ridge of coral grows out of the carapace.
  for(let i=-3;i<=3;i++) {
    const a=i*.523, x=Math.sin(a), z=-Math.cos(a);
    const h=.75+.235*Math.cos(a*3);
    m.tube(rust,[[x*.584,.227,z*.506,.23],[x*.65,.48,z*.581,.208,.164,shell],
      [x*.78,h*.86,z*.697,.139,.137,orange],[x*.92,h+.126,z*.861,.005,.011,bone]],5);
  }
  m.facet(p.iron,[[0,.37,.58],[-.382,.689,-.099],[0,.923,-.581],[.382,.689,-.099]],
    [0,.786,-.128,gilt]);
  m.facet(orange,[[0,.493,.387],[-.121,.753,-.069],[0,.879,-.419],[.121,.753,-.069]],
    [0,.803,-.124,flame]);
  const jaw=joint(body,'mandibles',0,.077,.645);
  skin(jaw).stack(night,[[-.29,.226,.19,.02,0,rust],[-.174,.409,.273,.044,0,orange],
    [-.101,.342,.223,.038],[.053,.221,.156]],8);
  const pincers=[];
  for(const s of sides) {
    m.tube(orange,[[s*.296,.083,.524,.161],[s*.312,.383,.593,.088,.086,rust],
      [s*.355,.547,.655,.093]],5);
    m.oval(night,s*.359,.534,.681,.171,.188,.17,7,4);
    m.oval(flame,s*.359,.552,.799,.113,.117,.082,6,4);
    m.oval(night,s*.344,.548,.874,.028,.081,.016,5,3);
    m.tube(shell,[[s*.124,.407,.736,.08],[s*.273,.561,.821,.094,.104,orange],
      [s*.454,.722,.702,.133,.121,rust],[s*.611,.884,.549,.018,.019,bone]],5);
    skin(jaw).tube(bone,[[s*.293,-.18,.206,.091],[s*.23,-.036,.272,.052],
      [s*.116,.035,.307,.009]],5);
    const elbow=joint(body,'claw-arm',s*.69,.012,.34);
    const hand=joint(elbow,'crusher',s*.38,.03,.43);
    const finger=joint(hand,'pincer',-s*.176,.017,.115);
    skin(elbow).tube(rust,[[0,0,0,.139],[s*.366,0,.083,.17,.183,shell],[s*.38,.03,.432,.127]],6);
    const palm=skin(hand);
    palm.stack(shell,[[-.293,.096,.179,.052,0,rust],[-.181,.316,.303,.049],
      [.059,.358,.351,.121],[.218,.279,.294,.087,0,orange],[.298,.119,.139,.056]],7,{flat:true});
    palm.tube(shell,[[s*.139,0,.17,.206],[s*.218,.05,.373,.174,.17,orange],
      [s*.118,.121,.617,.111,.116,bone],[-s*.107,.148,.74,.009]],6);
    skin(finger).tube(orange,[[0,0,0,.154],[-s*.061,.019,.217,.127],
      [-s*.035,.052,.393,.088,.071,bone],[s*.11,.08,.539,.009]],6);
    pincers.push({elbow,hand,finger,s});
  }
  return ({move,wave,t,breath,draw,slam,hit,damp,cast})=>{
    const lift=draw+.93*cast;
    body.position.set(wave*.111,.793+.034*breath+.058*Math.abs(wave)-.145*slam,.242*slam-.116*lift);
    body.rotation.set(-.233*lift+.256*slam-.141*hit,.155*wave+.114*slam,.046*wave);
    jaw.rotation.x=.114*breath+.517*lift;
    for(const {elbow,hand,finger,s} of pincers) {
      const rock=.136*Math.sin(t*3+s)*damp+s*wave*.29;
      elbow.rotation.set(-.157-rock-1.231*lift+.33*slam,s*(.29*lift-.564*slam),s*.12*move);
      hand.rotation.set(.142+.49*lift-.34*slam,-s*(.331+.316*slam),s*(.253+rock));
      finger.rotation.y=-s*(.206+.176*breath+.776*lift-.193*slam);
    }
  };
}

function tidecaller(body,skin,p) {
  const violet=0x8936e9, pink=0xff4fca, shine=shade(0xff8dee,1.73);
  const hood=joint(body,'bell-hood');
  const m=skin(hood);
  m.stack(p.cloth,[[-.226,.488,.448],[-.174,.729,.652,0,0,p.hem],
    [-.11,.813,.726,0,0,shine],[-.039,.772,.718,0,0,pink],[.136,.637,.626,0,0,violet],
    [.482,.474,.473,-.047,0,p.hem],[.638,.28,.29,-.081,0,pink],[.71,.119,.136,-.093,0,shine]],12,
    {flat:true,warp(pt,a,i){if(i<5)pt[1]+=.107*Math.cos(6*a)+.217*Math.cos(a);}});
  const mask=skin(body);
  mask.stack(night,[[-.674,.034,.042,.272,0,glow],[-.454,.238,.196,.312],
    [-.217,.399,.375,.188],[.079,.409,.377,.112]],8);
  for(const s of sides) {
    mask.facet(glow,[[s*.056,-.289,.533],[s*.291,-.152,.454],[s*.206,-.321,.515],
      [s*.079,-.348,.54]],[s*.161,-.293,.541,0xffffff]);
    m.tube(gilt,[[s*.123,.136,.654,.064],[s*.381,.246,.541,.071],
      [s*.509,.487,.338,.045,.041,bone],[s*.501,.708,.241,.011]],5);
  }
  m.facet(gilt,[[0,.029,.81],[.148,.246,.703],[0,.544,.459],[-.148,.246,.703]],
    [0,.238,.823,glow]);
  const ribbons=[],stars=[];
  for(let i=0;i<8;i++) {
    const a=(i+.5)*TAU/8;
    const x=Math.sin(a),z=Math.cos(a);
    const root=joint(body,'tendril',.383*x,-.147,.351*z);
    const tip=joint(root,'curl',x*.169,-.69,z*.156);
    const c=i%2?pink:violet;
    skin(root).tube(p.hem,[[0,0,0,.136],[x*.168,-.291,z*.154,.116,.127,c],
      [x*.169,-.717,z*.156,.081,.082,p.cloth]],6);
    skin(tip).tube(c,[[0,.04,0,.092],[-x*.126,-.393,-z*.131,.063,.071,p.hem],
      [x*.015,-.573,-z*.038,.074,.061,shine],[x*.21,-.501,z*.076,.014,.008,glow]],5);
    ribbons.push({root,tip,a,x,z});
  }
  for(let i=0;i<3;i++) {
    const star=joint(body,'soul-pearl');
    skin(star).stack(glow,[[-.178,.015],[-.028,.119],[.063,.101],[.172,.012]],5);
    stars.push(star);
  }
  return ({move,t,breath,draw,slam,hit,damp,cast})=>{
    const swell=draw+cast;
    body.position.set(0,1.774+.146*breath+.253*swell-.129*slam,.34*slam);
    body.rotation.set(-.46+.12*move-.13*swell-.244*hit+.23*slam,.136*breath,.061*breath);
    hood.scale.set(1+.17*swell+.057*breath,1-.138*swell-.102*breath,1+.128*swell);
    for(const {root,tip,a,x,z} of ribbons) {
      const sway=.251*Math.sin(4*t+a)*damp;
      const bloom=.34+.76*swell+.32*slam+sway;
      root.rotation.set(.51*move-z*bloom,.218*breath,x*bloom);
      tip.rotation.set(.41*move+.47*z*sway,0,-.226*x+.16*breath);
    }
    stars.forEach((star,i)=>{
      const a=t*1.65*damp+TAU*i/3;
      const r=.91+.17*swell-.49*slam;
      star.position.set(Math.sin(a)*r,-.409+.733*swell+.178*Math.cos(3*a),Math.cos(a)*r+.54*slam);
    });
  };
}

export function beast(kind,p,march) {
  const node=new THREE.Group();
  node.name='company-'+kind;
  const {paint,bind}=workshop(node);
  const skin=part=>paint(part).cloth;
  const crab=kind==='brute', jelly=kind==='mage';
  const body=joint(node,'chest');
  const feet=jelly?[]:legs(node,skin,crab);
  const animate=(crab?shellback:jelly?tidecaller:skimmer)(body,skin,p);
  const scale=crab?1.08:jelly?1.06:.955;
  const pace=crab?1.61:1.892;
  node.scale.setScalar(scale);
  const bake=bind();
  function pose({time=0,phase=0,offset=0,charge=0,recovery=0,move=0,reduced=false,cast=0,hit=0}={}) {
    const damp=reduced?.18:1, t=time+offset;
    const contact=ease(.56,1,charge);
    const draw=ease(0,.55,charge)*(1-contact)*damp;
    const slam=(contact+ease(.092,.854,recovery))*damp;
    const breath=Math.sin(t*(crab?2.47:jelly?3.91:5.12))*damp;
    const run=move*damp;
    const wave=Math.sin(phase*TAU)*run;
    animate({move:run,t,breath,draw,slam,hit:hit*damp,damp,cast:Math.sin(cast*Math.PI)*damp,wave});
    for(const leg of feet)march(leg,phase+leg.delay,run,pace,body.position.y,0);
    bake();
  }
  return {node,pose,height:(crab?2.28:jelly?2.73:1.78)*scale,strideLength:pace*scale};
}
