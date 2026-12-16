import { fabricJoint, joint, mix, shade, sides, TAU, workshop } from '../captains/sculpt.js';
import { reach, ease } from '../captains/rig.js';
import { fenFace } from './scene-actors-faces.js';
import { rangerHood, greenMantle, sunArmor, clover, citron, forest, gold, light, amber } from './scene-actors-regalia.js';
import { longbow } from '../captains/archers.js';
import { moth } from '../captains/moth.js';
import { dress, mantle, portrait, collar, plates, black, iron, gild, gilt, hide, bright } from './scene-actors-robes.js';

const sprig=0xa2e212;
const indigo=0x323467, shadow=0x151632, crimson=0x993236;

// The broken green ribbon is the piece of Fen's uniform that makes
// it through the grate. Two strips attached to his left wrist flutter
// at different frequencies as the bow is drawn and released.
function ribbon(rig,dungeon) {
  rig.paint(rig.left.fore).cloth.stack(sprig,[[-.4,.106],[-.363,.119],[-.334,.108]],10,
    {warp(p,a,i){p[1]+=.018*Math.cos(a+i*2);p[3]=shade(sprig,1+.27*Math.sin(4*a));}});
  for (const s of sides) {
    const root=fabricJoint(rig.left.hand,'green-ribbon',.089,.027,-.046);
    const tip=fabricJoint(root,'ribbon-tip',.52,-.139,-.26);
    const cloth=rig.paint(root);
    cloth.bend={child:tip,weight:x=>ease(.29,.91,x)};
    cloth.cloth.patch(clover,Array.from({length:14},(_,i)=>{
      const k=i/13,f=.069*Math.sin(10*k+s);
      const x=k*(1.271+s*.193), z=-k*(.779-.25*s)+.774*f;
      const y=f-.26*k+.201*s*k;
      return [[x,y,z,.51<k?0x5bac00:0x71b719],[x,y+.069,z+.121,sprig],
        [x+(i===13?.168:0),y+.159,z+.154,0xe9ff39]];
    }));
    // Stay fixed to the wrist, but let the wind carry both strips past
    // the left edge of the mantle even when the bow grip turns.
    rig.after.push(q=>{
      const beat=q.motion*Math.cos(q.time*5.9+2*s);
      root.quaternion.copy(root.parent.quaternion).invert();
      // In the press of the siege the ribbon streams closer to his
      // shoulder. It unfurls to its full width in the prison draught.
      root.rotateY((dungeon?.028:.304)+.461*q.step-.243*q.draw);
      root.scale.x=dungeon?1:.857+.116*q.step;
      root.rotateZ(.197*beat+.055*q.walk-.32*q.draw);
      tip.rotation.set(.34*beat,.19*q.walk,.377*beat+.197*q.loose);
    });
  }
}

function fletching(rig) {
  const bag=joint(rig.body,'quiver',-.523,.286,-.529,.17,0,.431);
  const {cloth,metal}=rig.paint(bag);
  cloth.stack(0x63233b,[[-.63,.123],[-.557,.181],[.297,.196],[.471,.216],
    [.568,.249],[.577,.196],[.448,.179,undefined,0,0,black]],9);
  for(const [y,r] of [[-.557,.19],[.329,.219],[.503,.263]]) {
    metal.stack(gold,[[y-.033,r*.947,undefined,0,0,amber],[y-.013,r],[y+.061,r],
      [y+.074,r*.923,undefined,0,0,light]],9,{caps:false});
  }
  for(const s of sides)metal.tube(gold,[[s*.13,.275,-.14,.018],[s*.051,.114,-.198,.024],
    [s*.116,-.016,-.159,.019],[0,-.229,-.186,.011]],5);
  rig.before.push(q=>{
    const slip=ease(.39,.81,q.down);
    bag.position.x=-.523-.184*slip;
    bag.position.z=-.529+.259*slip;
    bag.rotation.x=.17-.139*slip;
    bag.rotation.z=.419+.051*q.walk+.057*q.loose;
  });
  for(let i=0;i<4;i++) {
    const x=i%2?.091:-.091,z=i<2?-.083:.073;
    const pivot=joint(bag,'fletching_'+i,x,.441,z);
    const feather=rig.paint(pivot).cloth;
    const y=.726-(i%3)*.097;
    feather.stack(0x4d2032,[[0,.026],[y,.022,undefined,0,0,amber]],5);
    for (const s of sides) {
      const at=(x,h,z,c)=>[s*x,y+h,z,c];
      for(const k of [0,1,2]) {
        const t=-.109*k;
        feather.facet(gold,[k?at(0,t,0,amber):at(.007,.076,0,light),at(.103,t-.036,-.021,light),
          at(.097,t-.118,-.017,gold),at(.002,t-.196,.019,amber)],
          at(.033,t-.088,-.054,0xffcb14));
      }
    }
    rig.before.push(q=>{
      const sway=.067*q.step*Math.sin(TAU*q.phase+.22*i)+.053*q.hurt;
      pivot.rotation.set(1.286*z+sway,.22*(i-2),-x*1.31+.238*sway-.046*q.loose);
    });
  }
}

function fen(dungeon) {
  const rig=dress('sniper',{shirt:0x188335,hem:forest,bracer:0x61233a,trim:gold,scale:1.317,width:1.208});
  const {body,head,left,right,pelvis}=rig;
  greenMantle(rig);
  collar(rig,0x218738,clover,1.134,false);
  fenFace(rig,true);
  sunArmor(rig);
  rangerHood(rig);
  fletching(rig);
  ribbon(rig,dungeon);
  rig.before.push(q=>{
    const roll=q.skill==='windstep'?q.spell:0;
    const guard=q.skill==='briarward'?q.spell:0;
    const leap=q.skill==='windstep'?q.surge:0;
    const rain=q.skill==='thornrain'?q.spell:0;
    const focus=Math.min(1,q.draw+q.hold+rain+(q.skill==='hawkeye'?q.spell:0));
    const snap=q.loose;
    body.rotation.y-=.287+.618*focus+.426*roll;
    body.rotation.x-=q.step*.188*focus;
    body.rotation.z*=1-.79*focus;
    body.rotation.x+=.071+.326*roll-.126*rain-.094*snap;
    body.rotation.z+=.118*roll-.083*guard;
    body.position.y+=.289*leap-.174*roll-.041*focus-.046*snap;
    body.position.z-=.102*focus+.075*roll;
    pelvis.position.y=body.position.y;
    head.rotation.y=-.87*body.rotation.y;
    head.rotation.x+=-.084-.264*rain+.164*roll;
    if(leap)for(const limb of rig.pair){
      limb.foot.position.y+=.189*leap;
      limb.foot.position.z+=limb.s*.197*leap;
    }
    left.elbow.set(.47,-.943,-.429);
    right.elbow.set(-1.134,-.411+.366*focus,-.178);
    reach(left.hand,mix(.549,-.146,focus)+.177*guard,
      1.107+.03*q.breath-.095*q.walk+.524*focus+.289*rain+.337*guard-.135*roll+.284*leap,
      .649+.188*focus-.125*rain-.047*roll+.083*snap,
      .072-.139*q.walk-.16*focus-.238*rain-.4*roll,
      .593-.59*focus,-.773+.432*focus-.464*roll+.244*snap);
    reach(right.hand,-.249-.039*q.walk+.138*focus-.352*roll-.283*guard,
      1.178+.132*q.walk+.553*focus+.104*snap+.396*guard+.242*leap,
      .437-.163*focus-.241*snap-.187*roll,
      -.278+.208*snap,.364+.28*focus-.321*snap,.15+.133*focus-.331*roll);
    if (q.triumph) left.hand.position.y+=.581*q.triumph;
  });
  const draw=q=>Math.max(q.draw,q.skill==='windstep'?0:q.spell*ease(.443,.705,q.cast));
  longbow(rig,0x8c3217,gold,light,citron,{draw,string:0xfed65c});
  return { ...rig.finish(),height:4.013 };
}

function shell(rig) {
  const disc=joint(rig.left.hand,'again',0,.019,.153,0,.49);
  const {metal,cloth}=rig.paint(disc);
  const ring=(r,z,c)=>Array.from({length:32},(_,i)=>{
    const a=TAU*i/32;
    return [r*Math.sin(a),r*Math.cos(a),z,shade(c,.88+.122*Math.cos(i*2.6))];
  });
  metal.patch(gilt,[ring(.446,-.116,iron),ring(.524,-.065,gild),ring(.518,.023,gilt),
    ring(.417,.064,gild),ring(.406,.067,black)],{closed:true});
  cloth.patch(0xd2a46b,[ring(.403,.064,0xa47042),ring(.341,.074,0xd7b383),
    ring(.009,.074,0xf0d5a2)],{closed:true});
  for(let i=0;i<14;i++)metal.oval(gilt,.469*Math.sin(i*TAU/14),.469*Math.cos(i*TAU/14),.046,.028,.028,.019,6,3);
  const jade=0x1f5349;
  cloth.oval(jade,0,0,.071,.19,.231,.021,14,5);
  cloth.oval(jade,0,.24,.072,.066,.085,.019,9,5);
  for(const s of sides) {
    for(const k of sides)cloth.tube(jade,[[s*.103,k*.111,.073,.056],
      [s*.227,k*.116,.073,.061],[s*.291,k*.202,.073,.02]],6,{axis:[0,1,0]});
  }
  for(let i=0;i<6;i++){
    const a=TAU*i/6, b=a+TAU/6;
    const at=(u,r)=>[.18*Math.cos(u)*r,.212*Math.sin(u)*r,.098,.006];
    cloth.tube(gilt,[at(a,1),at(a,.614),at(b,.614)],4);
  }
}

function pell() {
  const rig=dress('turtle',{heavy:true,shirt:0x6a1e2b,hem:crimson,bracer:0x592e30,scale:1.161});
  const {body,head,left,right}=rig;
  portrait(rig,{elder:true});
  mantle(rig,{fabric:crimson,shadow:0x391329,wind:.062,width:.766});
  collar(rig,0x76242e,gild,1.18);
  plates(rig,0xa8793b,gilt,.318);
  const breast=rig.paint(body).metal;
  breast.stack(gild,[[.056,.315,.243,0,0,iron],[.087,.351,.245,0,0,gilt],[.174,.381,.262],
    [.411,.421,.283,0,0,0xb58a51],[.546,.336,.201,0,0,iron]],14,
    {warp(pt,a,i){pt[1]+=Math.cos(a*2)*.034*(i>1?1:-1);}});
  shell(rig);
  const mace=rig.paint(right.hand);
  mace.cloth.stack(hide,[[-.391,.041],[-.322,.065,undefined,0,0,gilt],[.402,.049],[.538,.077]],8);
  mace.metal.stack(gild,[[.434,.079],[.497,.158],[.561,.154,undefined,0,0,iron],
    [.764,.182,undefined,0,0,iron],[.81,.164],[.866,.068]],8);
  for(const s of sides)mace.metal.tube(gilt,[[0,.611,0,.114],[s*.246,.664,0,.144,.183,iron],
    [s*.277,.667,0,.151,.192,gilt]],7,{axis:[0,1,0]});
  rig.before.push(q=>{
    const rise=q.wind+.522*q.spell, strike=q.strike;
    body.rotation.y+=.237-.63*rise+.425*strike;
    body.rotation.x+=.132*strike-.148*q.surge;
    head.rotation.y=-.62*body.rotation.y;
    reach(left.hand,.486-.199*q.spell,1.23+.063*q.walk+.251*q.spell,.496+.235*q.spell,-.13,.072,.065*q.walk);
    reach(right.hand,-.582-.136*rise+.246*strike,1.195-.084*q.walk+.771*rise+.134*strike,
      .39-.266*rise+.46*strike,-.237-.739*rise+1.374*strike,-.1,-.059+.523*rise);
  });
  return {...rig.finish(),height:2.768};
}

function nix() {
  const rig=dress('danny',{shirt:0x343651,hem:shadow,bracer:0x493631,scale:1.133});
  const {left,right,body,head}=rig;
  portrait(rig,{rogue:true});
  const cuff=rig.paint(body).cloth;
  cuff.stack(indigo,[[.55,.404,.273,-.067,0,shadow],[.78,.44,.316,-.09],[.941,.502,.339,-.139],
    [.971,.523,.37,-.133,0,gild],[.982,.54,.397,-.126,0,shadow]],21,
    {start:1.236,arc:TAU-2.472,warp(pt,a,i){pt[1]+=.063*Math.cos(3*a);pt[2]-=.043*Math.sin(i);}});
  mantle(rig,{fabric:0x484982,shadow,wind:-.29,width:.572,split:.471});
  collar(rig,indigo,0xb08b56);
  for(const {s,hand} of rig.pair) {
    const m=rig.paint(hand).metal;
    m.stack(gild,[[-.161,.039],[.11,.043],[.137,.134,.062],[.168,.077]],8);
    m.tube(gilt,[[0,.146,.016,.078,.031],[s*.041,.351,.021,.127,.036,0x98b8cc],
      [s*.111,.514,.068,.075,.022,0xc5dbea],[s*.238,.633,.121,.002,.001,bright]],6);
  }
  const pick=rig.paint(body).metal;
  pick.tube(gilt,Array.from({length:13},(_,i)=>[.201+.064*Math.cos(i*TAU/12),.255+.064*Math.sin(i*TAU/12),.197,.014]),6);
  pick.tube(gild,[[.205,.196,.204,.017],[.221,.049,.233,.014],[.267,.055,.217,.018]],6);
  rig.before.push(q=>{
    const surge=q.surge+.786*q.strike,coil=q.wind+.451*q.spell;
    body.rotation.x+=.157+.219*surge;
    body.rotation.y-=.341+.493*coil-.984*surge;
    body.position.y-=.094+.127*coil;
    head.rotation.y=-.836*body.rotation.y;
    reach(left.hand,.462+.158*coil,.927-.124*q.walk+.492*surge,.416+.324*coil,
      1.017-.414*surge,.46,-.71+.724*surge);
    reach(right.hand,-.418-.277*coil+.741*surge,1.013+.15*q.walk+.611*coil+.239*surge,
      .433+.228*surge-.223*coil,.698+1.016*surge,-.386+.511*surge,.62+.57*coil);
  });
  return {...rig.finish(),height:2.784};
}

function vesper() {
  const actor=moth(false);
  const {node}=actor, pose=actor.pose;
  node.scale.multiplyScalar(1.145);
  const handle=joint(node.getObjectByName('hand_l'),'moth-lantern',.007,-.075,.075);
  const {paint,bind}=workshop(node);
  const {metal,light}=paint(handle);
  metal.stack(gild,[[-.549,.088],[-.491,.173],[-.454,.186,undefined,0,0,gilt],[-.432,.149]],8);
  metal.stack(gild,[[-.18,.158],[-.133,.179],[-.072,.081,undefined,0,0,gilt]],8);
  light.oval(0xffbd47,0,-.326,0,.109,.146,.109,9,5);
  light.tube(0xffefb6,[[0,-.4,0,.075],[.032,-.238,.053,.086],[-.038,-.131,0,.005]],6);
  for(let i=0;i<6;i++){
    const a=i*TAU/6,x=Math.cos(a),z=Math.sin(a);
    metal.tube(gilt,[[x*.152,-.471,z*.152,.012],[x*.182,-.324,z*.182,.011],[x*.153,-.135,z*.153,.012]],5);
    metal.tube(gild,[[.126*x,-.478,.126*z,.046],[.189*x,-.427,.189*z,.026],
      [.206*x,-.381,.206*z,.005]],5);
  }
  const cloth=paint(node.getObjectByName('head')).cloth;
  for(let j=0;j<3;j++) {
    const x=-.249+.089*j,y=.17+.057*j,z=.137+.023*j;
    for(let i=0;i<6;i++) {
      const a=i*TAU/6+j;
      cloth.tube(0xf0d4f3,[[x,y,z,.012],[x+.053*Math.cos(a),y+.051*Math.sin(a),z+.031,.026],
        [x+.076*Math.cos(a),y+.077*Math.sin(a),z+.059,.005]],4);
    }
    cloth.oval(gilt,x,y,z+.041,.024,.024,.031,6,3);
  }
  const update=bind();
  return {...actor,height:3.104,pose(q={}){
    pose(q);
    handle.quaternion.copy(handle.parent.quaternion).invert();
    handle.rotateX((q.reduced?0:.19)*Math.sin((q.time||0)*4.1));
    handle.rotateZ(-1.35*(q.down||0));
    update();
  }};
}

export function protagonist(unit,mission) {
  if(unit.key==='turtle')return pell();
  if(unit.key==='danny')return nix();
  if(unit.key==='vesper')return vesper();
  return fen(mission?.kind==='delve');
}
