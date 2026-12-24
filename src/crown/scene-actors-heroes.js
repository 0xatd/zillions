import { joint, mix, shade, sides, TAU } from '../captains/sculpt.js';
import { reach, ease } from '../captains/rig.js';
import { fenFace, pellFace, nixFace } from '../captains/highmere-faces.js';
import { ribbon, fletching, rangerHood, greenMantle, sunArmor, clover, citron, forest, gold, light, amber, jewel, ruby } from '../captains/highmere-regalia.js';
import { longbow } from '../captains/archers.js';
import { moth } from '../captains/moth.js';
import { dress, mantle, rubyPlate, orchidPlate, collar, black, iron, gild, gilt, hide } from '../captains/highmere-robes.js';

const indigo=0x7429d6, shadow=0x220c44, crimson=0xe11135;

export function fen(dungeon,gesture,eyes=0,acting) {
  const rig=dress('sniper',{shirt:0x188335,hem:forest,bracer:0x61233a,trim:gold,scale:1.317,width:1.208});
  const {body,head,left,right,pelvis}=rig;
  greenMantle(rig);
  collar(rig,0x218738,clover,1.134,false);
  fenFace(rig,eyes,acting);
  sunArmor(rig);
  if(acting) {
    // Set the shoulder lower for the conversation stance, leaving
    // room to turn his face away without hiding his mouth.
    for(const id of ['sun-pauldron','sun-crest','sun-brooch']){
      const part=body.getObjectByName(id);
      part.position.y-=.102;
      part.scale.multiplyScalar(.91);
    }
  }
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
    const carry=(1-ease(.14,.74,focus))*(1-guard)*(1-roll);
    reach(left.hand,mix(.549,-.146,focus)+.177*guard,
      1.107+.03*q.breath-.095*q.walk+.524*focus+.289*rain+.337*guard-.135*roll+.284*leap,
      .649+.188*focus-.125*rain-.047*roll+.083*snap,
      .246*carry+.072-.139*q.walk-.16*focus-.238*rain-.4*roll,
      -.771*carry+.593-.59*focus,-.773+.432*focus-.464*roll+.244*snap);
    reach(right.hand,-.249-.039*q.walk+.138*focus-.352*roll-.283*guard,
      1.178+.132*q.walk+.553*focus+.104*snap+.396*guard+.242*leap,
      .437-.163*focus-.241*snap-.187*roll,
      -.278+.208*snap,.364+.28*focus-.321*snap,.15+.133*focus-.331*roll);
    if (q.triumph) left.hand.position.y+=.581*q.triumph;
  });
  if (gesture) rig.before.push(q=>gesture(rig,q));
  const draw=q=>Math.max(q.draw,q.skill==='windstep'?0:q.spell*ease(.443,.705,q.cast));
  longbow(rig,0x8c3217,gold,light,citron,{draw,string:0xfed65c});
  return { ...rig.finish(),height:4.013 };
}

function shell(rig) {
  const disc=joint(rig.left.hand,'turtle-shield',.012,.013,.167,-.083,.441);
  disc.scale.setScalar(1.137);
  const {metal,cloth}=rig.paint(disc);
  const ring=(r,z,c)=>Array.from({length:32},(_,i)=>{
    const a=TAU*i/32;
    return [r*Math.sin(a),r*Math.cos(a),z,shade(c,.88+.122*Math.cos(i*2.6))];
  });
  metal.patch(gilt,[ring(.446,-.116,iron),ring(.524,-.065,gold),ring(.518,.023,light),
    ring(.417,.064,gold),ring(.406,.067,black)],{closed:true});
  cloth.patch(0xd2a46b,[ring(.403,.064,0x970831),ring(.341,.074,0xd41126),
    ring(.009,.074,0x9c1c36)],{closed:true});
  for(let i=0;i<14;i++)metal.oval(gilt,.469*Math.sin(i*TAU/14),.469*Math.cos(i*TAU/14),.046,.028,.028,.019,6,3);
  const shellGold=0xffbf23;
  cloth.oval(shellGold,0,0,.071,.19,.231,.021,14,5);
  cloth.oval(shellGold,0,.24,.072,.066,.085,.019,9,5);
  for(const s of sides) {
    for(const k of sides)cloth.tube(shellGold,[[s*.103,k*.111,.073,.056],
      [s*.227,k*.116,.073,.061],[s*.291,k*.202,.073,.02]],6,{axis:[0,1,0]});
  }
  jewel(rig.paint(disc),ruby,.136,.103,6);
}

function pell(acting) {
  const rig=dress('turtle',{heavy:true,shirt:0x9e1230,hem:crimson,bracer:0x721940,trim:gold,scale:1.166,width:1.421});
  const {body,head,left,right}=rig;
  pellFace(rig);
  mantle(rig,{fabric:crimson,shadow:0x710831,edge:gold,wind:.123,width:.941,length:1.437,split:.113});
  collar(rig,crimson,gold,1.352,false);
  for(const s of sides)rubyPlate(rig,s);
  const breast=rig.paint(body).metal;
  breast.stack(gold,[[.056,.348,.261,0,0,iron],[.087,.389,.275,0,0,light],[.174,.401,.282],
    [.411,.459,.312,0,0,amber],[.546,.364,.237,0,0,iron]],14,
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
    head.rotation.x-=.089+.082*q.spell;
    reach(left.hand,.655-.199*q.spell,1.104+.063*q.walk+.251*q.spell,.599+.235*q.spell,-.13,.072,.065*q.walk);
    reach(right.hand,-.707-.136*rise+.246*strike,1.066-.084*q.walk+.841*rise+.134*strike,
      .614-.319*rise+.267*strike,.051-.891*rise+1.297*strike,-.1,.108+.432*rise);
  });
  if(acting)rig.before.push(()=>acting.gesture(rig));
  return {...rig.finish(),height:3.223};
}

function nix(acting) {
  const rig=dress('danny',{shirt:0x352065,hem:shadow,bracer:0x2d174d,trim:0xb48ddd,scale:1.146,width:1.104});
  const {left,right,body,head}=rig;
  nixFace(rig,acting?.features);
  const cuff=rig.paint(body).cloth;
  cuff.stack(indigo,[[.479,.532,.419,-.067,0,shadow],[.693,.54,.416,-.09],
    [.832,.586,.398,-.113,0,0x451590],[.964,.64,.443,-.135,0,indigo],
    [1.019,.687,.48,-.131,0,0xd289ff],[1.043,.715,.492,-.128,0,shadow]],16,
    {flat:true,start:1.118,arc:TAU-2.236,warp(pt,a,i){pt[1]+=.118*Math.cos(2*a)-.116*Math.cos(a);
      pt[2]-=.063*Math.sin(i);}});
  for(const s of sides)orchidPlate(rig,s);
  mantle(rig,{fabric:indigo,shadow,edge:0xd08bff,wind:-.463,width:.731,split:.622});
  collar(rig,indigo,0xb06cf6,1.127,false);
  for(const {s,hand} of rig.pair) {
    const m=rig.paint(hand).metal;
    m.stack(gild,[[-.161,.039],[.11,.043],[.137,.134,.062],[.168,.077]],8);
    m.tube(0x9583d4,[[0,.146,.016,.126,.031],[s*.041,.36,.021,.143,.046,0xdfb0ff],
      [s*.133,.546,.068,.095,.032,0xb595ff],[s*.332,.737,.121,.002,.001,0xfff2ee]],6,
      {flat:true,warp(pt,a){if(Math.sin(a)*s<0)pt[3]=0xe6feff;}});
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
    head.rotation.x-=.186;
    reach(left.hand,.462+.158*coil,.927-.124*q.walk+.492*surge,.416+.324*coil,
      1.017-.414*surge,.46,-.71+.724*surge);
    reach(right.hand,-.418-.277*coil+.741*surge,1.013+.15*q.walk+.611*coil+.239*surge,
      .433+.228*surge-.223*coil,.698+1.016*surge,-.386+.511*surge,.62+.57*coil);
  });
  if(acting)rig.before.push(()=>acting.gesture(rig));
  return {...rig.finish(),height:3.188};
}

export function protagonist(unit,mission,acting) {
  if(unit.key==='turtle')return pell(acting);
  if(unit.key==='danny')return nix(acting);
  if(unit.key==='vesper') {
    const actor=moth(false,true);
    actor.node.scale.multiplyScalar(1.141);
    return {...actor,height:3.311};
  }
  return fen(mission?.kind==='delve',undefined,mission?.eyes);
}
