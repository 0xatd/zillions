import { fabricJoint, joint, mix, shade, sides, TAU } from '../captains/sculpt.js';
import { reach, ease } from '../captains/rig.js';
import { fenFace, pellFace, nixFace } from './scene-actors-faces.js';
import { rangerHood, greenMantle, sunArmor, clover, citron, forest, gold, light, amber, jewel, ruby } from './scene-actors-regalia.js';
import { longbow } from '../captains/archers.js';
import { vesper } from './scene-actors-vesper.js';
import { dress, mantle, rubyPlate, orchidPlate, collar, black, iron, gild, gilt, hide } from './scene-actors-robes.js';

const sprig=0xa2e212;
const indigo=0x7429d6, shadow=0x220c44, crimson=0xe11135;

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
  fenFace(rig);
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

function pell() {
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
  return {...rig.finish(),height:3.223};
}

function nix() {
  const rig=dress('danny',{shirt:0x352065,hem:shadow,bracer:0x2d174d,trim:0xb48ddd,scale:1.146,width:1.104});
  const {left,right,body,head}=rig;
  nixFace(rig);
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
  return {...rig.finish(),height:3.188};
}

export function protagonist(unit,mission) {
  if(unit.key==='turtle')return pell();
  if(unit.key==='danny')return nix();
  if(unit.key==='vesper')return vesper();
  return fen(mission?.kind==='delve');
}
