import { fabricJoint, joint, mix, shade, sides, TAU, workshop } from '../captains/sculpt.js';
import { reach, ease } from '../captains/rig.js';
import { hood } from '../captains/faces.js';
import { longbow, quiver } from '../captains/archers.js';
import { moth } from '../captains/moth.js';
import { dress, mantle, portrait, collar, plates, black, iron, gild, gilt, hide, bright } from './scene-actors-robes.js';

const sprig=0x83bc43, pine=0x164638, leaf=0x458245;
const indigo=0x323467, shadow=0x151632, crimson=0x993236;

// The broken green ribbon is the piece of Fen's uniform that makes
// it through the grate. Two strips attached to his left wrist flutter
// at different frequencies as the bow is drawn and released.
function ribbon(rig) {
  rig.paint(rig.left.fore).cloth.stack(sprig,[[-.4,.106],[-.363,.119],[-.334,.108]],10,
    {warp(p,a,i){p[1]+=.018*Math.cos(a+i*2);p[3]=shade(sprig,1+.27*Math.sin(4*a));}});
  for (const s of sides) {
    const root=fabricJoint(rig.left.hand,'green-ribbon',.089,.027,-.046);
    const tip=fabricJoint(root,'ribbon-tip',.42,-.24,-.246);
    const cloth=rig.paint(root);
    cloth.bend={child:tip,weight:x=>ease(.24,.83,x)};
    cloth.cloth.patch(leaf,Array.from({length:11},(_,i)=>{
      const k=i/10,f=.065*Math.sin(12*k+s);
      const x=k*(1.194+s*.189), z=-.258*k+.223*s*k;
      const y=.112*k+f-.224*s*k;
      return [[x,y,z,0x498630],[x,y+.054,z+.047,sprig],
        [x+(i===10?.098:0),y+.103,z+.018,0xbbd761]];
    }));
    rig.before.push(q=>{
      const beat=q.motion*Math.cos(q.time*5.9+2*s);
      root.rotation.set(.184*beat+.41*q.draw,.12+.36*q.step-.22*q.draw,.206*beat+.417*q.step+.41);
      tip.rotation.set(.357*beat,.259*q.walk,.335*beat+.27*q.loose);
    });
  }
}

function fen(dungeon) {
  const rig=dress('sniper',{shirt:0x5b4331,hem:0x322b27,bracer:hide,trim:gild,scale:1.308});
  const {body,head,left,right,pelvis}=rig;
  mantle(rig,{fabric:leaf,shadow:0x092e26,edge:0xc5a24a,width:.755,length:1.41,wind:.366,split:.325});
  collar(rig,pine,0xb68e43);
  portrait(rig);
  if (!dungeon) hood(rig,{fabric:0x2c6638,rim:0x8e963d,lining:0x172924,width:1.133,height:1.252,point:-.028});
  else {
    const folded=rig.paint(body).cloth;
    folded.stack(pine,[[.331,.064,.068,-.428],[.49,.292,.123,-.332],[.598,.353,.167,-.266,0,leaf],
      [.76,.273,.138,-.205,0,pine]],14,{warp(pt,a,i){pt[1]+=.074*Math.sin(a*3+i);}});
  }
  const bag=quiver(rig,0x77452a,gild,0xe5b26c);
  bag.scale.set(1.09,1.146,1.09);
  const clasp=rig.paint(bag).metal;
  for(const s of sides)clasp.tube(gilt,[[s*.097,.19,-.111,.011],[s*.04,.079,-.151,.019],
    [s*.081,-.029,-.124,.011],[0,-.166,-.141,.009]],4);
  ribbon(rig);
  rig.before.push(q=>{
    const roll=q.skill==='windstep'?q.spell:0;
    const guard=q.skill==='briarward'?q.spell:0;
    const leap=q.skill==='windstep'?q.surge:0;
    const rain=q.skill==='thornrain'?q.spell:0;
    const focus=Math.min(1,q.draw+q.hold+rain+(q.skill==='hawkeye'?q.spell:0));
    const snap=q.loose;
    body.rotation.y-=.287+.618*focus+.426*roll;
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
    reach(left.hand,mix(.435,-.146,focus)+.177*guard,
      1.215+.03*q.breath-.095*q.walk+.416*focus+.289*rain+.337*guard-.135*roll+.284*leap,
      .421+.416*focus-.125*rain-.047*roll+.083*snap,
      .072-.139*q.walk-.16*focus-.238*rain-.4*roll,
      .593-.59*focus,-.773+.432*focus-.464*roll+.244*snap);
    reach(right.hand,-.249-.039*q.walk+.138*focus-.352*roll-.283*guard,
      1.178+.132*q.walk+.553*focus+.104*snap+.396*guard+.242*leap,
      .437-.163*focus-.241*snap-.187*roll,
      -.278+.208*snap,.364+.28*focus-.321*snap,.15+.133*focus-.331*roll);
    if (q.triumph) left.hand.position.y+=.581*q.triumph;
  });
  const draw=q=>Math.max(q.draw,q.skill==='windstep'?0:q.spell*ease(.443,.705,q.cast));
  longbow(rig,0x9f572a,gild,0xffdc7f,0x8cdd69,{draw,string:0xead198});
  return { ...rig.finish(),height:3.13 };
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
  plates(rig,crimson,gilt,.304);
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
  hood(rig,{fabric:indigo,rim:0x8e734f,lining:black,height:1.295,width:1.122});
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
  return {...rig.finish(),height:2.66};
}

function vesper() {
  const actor=moth(false);
  const {node}=actor, pose=actor.pose;
  node.scale.multiplyScalar(1.145);
  const handle=joint(node.getObjectByName('hand_l'),'moth-lantern',.007,-.075,.075);
  const {paint,bind}=workshop(node);
  const {metal,light}=paint(handle);
  metal.stack(gild,[[-.549,.088],[-.491,.173],[-.454,.186,undefined,0,0,gilt],
    [-.432,.149],[-.18,.158],[-.133,.179],[-.072,.081,undefined,0,0,gilt]],8,{caps:false});
  for(let i=0;i<6;i++){
    const a=i*TAU/6,x=Math.cos(a),z=Math.sin(a);
    metal.tube(gilt,[[x*.152,-.471,z*.152,.012],[x*.182,-.324,z*.182,.011],[x*.153,-.135,z*.153,.012]],5);
    light.tube(shade(bright,1.271),[[0,-.323,0,.022],[.193*x,-.367,.193*z,.054],[.142*x,-.24,.142*z,.013]],6);
  }
  const update=bind();
  return {...actor,height:2.947,pose(q){
    pose(q);
    handle.rotation.set(-handle.parent.rotation.x+.19*Math.sin(q.time*4.1),0,-handle.parent.rotation.z);
    update();
  }};
}

export function protagonist(unit,mission) {
  if(unit.key==='turtle')return pell();
  if(unit.key==='danny')return nix();
  if(unit.key==='vesper')return vesper();
  return fen(mission?.kind==='delve');
}
