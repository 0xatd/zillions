import * as THREE from 'three';
import { joint, mix, shade, sides } from './sculpt.js';
import { figure, ease, guide, reach } from './rig.js';
import { gloves, sleeves, tunic, boot, ink, ivory } from './tailor.js';
import { fenFace } from './highmere-faces.js';
import { clover, forest, gold, light, citron, greaves, greenMantle, rangerHood,
  sunArmor, ribbon, fletching } from './highmere-regalia.js';
import { collar } from './highmere-robes.js';

export function quiver({ body, paint, before }, wood, trim, fletch) {
  const holder = joint(body,'quiver',-.386,.244,-.361,.17,0,.422);
  before.push(({down})=>{
    const slip=ease(.39,.81,down);
    holder.position.x=-.386-.181*slip;
    holder.position.z=-.361+.202*slip;
    holder.rotation.x=.17-.139*slip;
  });
  const {cloth,metal}=paint(holder);
  cloth.stack(wood,[
    [-.445,.098],[-.386,.122],[-.31,.127],[.283,.148],[.321,.17],[.403,.173],
    [.414,.149,undefined,0,0,trim],[.38,.131,undefined,0,0,ink],
    [.355,.129,undefined,0,0,ink],
  ],9);
  for(const y of [-.369,.236,.391]) {
    const w=y<0?.127:y<.38?.154:.178;
    metal.stack(trim,[[y-.026,w],[y,w+.008],[y+.024,w,undefined,0,0,shade(trim,1.28)]],9,{caps:false});
  }
  for(let i=0;i<4;i++) {
    const x=(i%2-.5)*.113, z=i>1?.053:-.073;
    const y=.864-(i%3)*.087;
    const arrow=joint(holder,'fletching_'+i,x,.4,z,z*1.3,0,-x*1.6);
    const {cloth}=paint(arrow);
    before.push(q=>{
      const sway=.062*q.step*Math.sin(2*Math.PI*q.phase+.23*i)+.053*q.hurt;
      arrow.rotation.x=z*1.3+sway;
      arrow.rotation.z=-x*1.6+.231*sway-.034*q.loose;
    });
    const a=y-.4;
    cloth.stack(ivory,[[0,.018],[a,.018]],5);
    for(const s of sides) {
      cloth.patch(fletch,[
        [[0,a-.211,0],[s*.058,a-.125,0]],
        [[0,a-.04,0],[s*.061,a,0,ivory]],
      ]);
      cloth.patch(fletch,[
        [[0,a-.211,0],[0,a-.125,.056*s]],
        [[0,a-.04,0],[0,a,.059*s,ivory]],
      ]);
    }
  }
  return holder;
}

export function longbow(rig, stave, trim, edge, jewel, { branch, draw, string=0xffdc86 }={}) {
  const {paint, left, right, after}=rig;
  left.rest={x:0,y:1.381,z:-1.571,width:.846,height:.148};
  const bow=joint(left.hand,'weapon');
  paint(bow).cloth.stack(boot,[[-.142,.052],[.142,.052]],7);
  const limbs=sides.map(s=>{
    const name=s>0?'top':'base';
    const limb=joint(bow,'bow_'+name);
    const tip=joint(limb,'tip_'+name,0,s*.828,-.284);
    const {cloth,metal,light}=paint(limb);
    metal.stack(trim,[[s*.087,.054],[s*.123,.077],[s*.174,.055]],7);
    const curve=[
      [0,s*.138,0,.054,.052,trim],
      [0,s*.222,.066,.065,.08],
      [0,s*.381,.061,.044,.062],
      [0,s*.564,-.012,.042,.056],
      [0,s*.736,-.206,.029,.044],
      [0,s*.828,-.284,.026,.032,trim],
      [0,s*.921,-.258,.011,.01,edge],
    ];
    cloth.tube(stave,curve,7);
    metal.tube(edge,curve.map(([x,y,z,,d],i)=>[x,y,z+d*.96,i<3?.028:.015]),5);
    if (branch) branch({cloth,metal,light},s);
    else for(const flank of sides) {
      metal.tube(trim,[
        [flank*.032,s*.156,.038,.018],
        [flank*.058,s*.24,.087,.046,.03],
        [flank*.084,s*.353,.124,.027,.019],
        [flank*.068,s*.461,.099,.004,.004,edge],
      ],5);
    }
    light.tube(jewel,[[0,s*.141,.057,.019],[0,s*.236,.153,.029],
      [0,s*.294,.147,.008]],5);
    return {s,limb,tip};
  });
  joint(bow,'socket_muzzle',0,.082,.137);
  joint(right.hand,'socket_ability',0,.053,.108);

  // Two independently tensioned halves meet at the drawing fingers.
  // These pivots use the same space as the solved grips.
  const strings = sides.map(s=>{
    const line = joint(rig.node,'bowstring_'+(s>0?'top':'base'));
    paint(line).light.stack(string,[[0,.009],[1,.009]],4);
    return line;
  });
  const bolt=joint(rig.node,'nocked_arrow');
  const shaft=paint(bolt);
  shaft.cloth.tube(ivory,[[0,0,0,.018],[0,0,.802,.013]],5);
  shaft.light.tube(jewel,[[0,0,.702,.034],[0,0,.77,.061],[0,0,.914,.003]],4);
  for(const s of sides){
    shaft.cloth.facet(edge,[[0,0,.043],[s*.048,0,.021],[s*.042,0,.129],[0,0,.183]],[s*.024,.012,.113,ivory]);
    shaft.cloth.facet(jewel,[[0,0,.043],[0,s*.048,.021],[0,s*.042,.129],[0,0,.183]],[.012,s*.024,.113,ivory]);
  }
  const nock = new THREE.Vector3(), stop = new THREE.Vector3(), v = new THREE.Vector3();
  const axis = new THREE.Vector3(0,1,0), forward = new THREE.Vector3(0,0,1);
  function slackPoint(hand) {
    return nock.set(0,.073,-.284).applyQuaternion(hand.quaternion).add(hand.position);
  }
  const loading=q=>q.cast ? ease(.482,.662,q.cast) : 1;
  rig.before.push(q=>{
    const tension=draw(q);
    // A dropping spell charge means the fingers have already let go.
    // A second catch here would yank the wrist forward during release.
    const catchString=q.cast ? ease(.681,.76,q.cast) : 1;
    const capture=ease(.012,.411,tension)*ease(.872,.411,tension)*(1-q.down)*catchString;
    right.hand.position.lerp(slackPoint(left.hand),capture);
  });
  after.push(q=>{
    const {hand} = left;
    const tension=draw(q);
    const hold=loading(q)*(1-q.down);
    const caught=ease(.186,.318,tension)*hold;
    const pulse=ease(.52,.99,q.recovery)*Math.sin(22.7*(1-q.recovery));
    const flex=.068*ease(.328,.91,tension)*hold-.019*pulse;
    slackPoint(hand).lerp(right.hand.position,caught);
    nock.z+=.027*pulse;
    for(const {limb,s} of limbs)limb.rotation.x=-s*flex;
    const size=Math.max(.0001,ease(.347,.589,tension)*hold);
    bolt.scale.set(size,size,Math.min(1,3*size));
    attach(hand);
  });
  rig.afterBlend.push(()=>{
    // During a fall, use the retained draw and the blended limb tips.
    // Interpolating each half separately would leave gaps at both tips.
    nock.copy(strings[0].position);
    attach(left.hand);
  });
  function attach(hand){
    for (let i=0;i<2;i++) {
      const {limb,tip}=limbs[i];
      const wire=strings[i];
      stop.copy(tip.position).applyQuaternion(limb.quaternion).applyQuaternion(hand.quaternion).add(hand.position);
      wire.position.copy(nock);
      v.subVectors(stop,nock);
      wire.scale.y=v.length();
      wire.quaternion.setFromUnitVectors(axis,v.normalize());
    }
    stop.set(0,.079,.095).applyQuaternion(hand.quaternion).add(hand.position);
    bolt.position.copy(nock);
    bolt.quaternion.setFromUnitVectors(forward,v.subVectors(stop,nock).normalize());
  }
  return bow;
}

function scoutSalute({body,head,pelvis,left,right}, {triumph:t,breath}) {
  const nod=ease(0,.21,t)*ease(.53,.21,t);
  const lift=ease(.081,.497,t);
  const wave=ease(.493,.836,t);
  const rest=ease(.721,1,t);
  pelvis.position.y-=.049*nod;
  body.position.y=pelvis.position.y;
  body.rotation.x+=.121*nod-.064*wave;
  body.rotation.y+=.187*lift-.141*wave;
  head.rotation.x+=.181*nod-.036*wave;
  head.rotation.y-=.231*lift-.18*rest;
  guide(left.hand,ease(0,.493,t),.548,.996+.322*lift-.114*rest+.018*breath,.381,
    .104-.223*lift,.379,-.631+.416*lift);
  guide(right.hand,lift,-.327-.371*wave,1.832+.107*wave-.068*rest+.014*breath,
    .29-.102*wave,-.256-1.096*wave,1.018-1.496*wave,-.778-.597*wave);
}

function stagger({body,head,pelvis,left,right},down) {
  const catchStep=ease(.035,.277,down)*ease(.653,.297,down);
  pelvis.position.x-=.106*catchStep;
  body.position.x=pelvis.position.x;
  body.rotation.z+=.183*catchStep;
  body.rotation.y-=.473*catchStep;
  body.rotation.x+=.219*catchStep;
  head.rotation.x+=.168*catchStep;
  head.rotation.y+=.231*catchStep;
  left.foot.position.z+=.148*catchStep;
  guide(right.hand,catchStep,-.18,.955,.368,-.295,.291,.211);
  guide(left.hand,catchStep,.657,.786,.485,-.286,.971,-1.139);
}

export function ranger(foe) {
  const rig=figure('sniper',foe,{ upper:.401, fore:.394 });
  rig.collapse=stagger;
  const {body,head,pelvis,left,right,livery,before}=rig;
  greaves(rig);
  sleeves(rig,{shirt:forest,bracer:0x61233a,trim:gold});
  gloves(rig,{palm:boot,fingers:0x955439,release:(q,s)=> {
    if (s>0) return 0;
    const loose=ease(.99,.762,q.recovery)*ease(.13,.703,q.recovery)*(1-q.draw);
    return Math.max(loose,ease(.185,.461,q.triumph),q.spell*(q.skill==='windstep'?1:ease(.59,.398,q.cast)));
  }});
  tunic(rig,{shirt:0x188335,hem:forest,sash:livery.flag,edge:gold});
  const mantle=greenMantle(rig,true);
  collar(rig,0x218738,clover,1.13,false);
  fenFace(rig);
  head.position.set(0,.873,.047);
  head.scale.multiplyScalar(.932);
  rangerHood(rig);
  sunArmor(rig,true);
  fletching(rig,true);
  ribbon(rig,false,true);
  const drawArrow=q=>Math.max(q.draw,q.channel,
    q.skill==='windstep' ? 0 : q.spell*ease(.443,.705,q.cast));
  before.push(q=>{
    const {draw,hold,spell,breath,step,walk,skill,channel}=q;
    const leap=skill==='windstep'?spell:0;
    const spring=leap?q.surge:0;
    const rain=spell-leap;
    const aim=Math.min(1,draw+hold+channel+rain);
    const rise=Math.sin(Math.PI*aim);
    const plant=q.weight*ease(0,.443,q.charge)*ease(.961,.443,q.charge);
    const flinch=q.hurt*(1-aim)*(1-leap);
    const stride=step*Math.cos(2*Math.PI*q.phase-.17)*(1-leap);
    // Keep the string hand moving back past the cheek after release.
    // An interrupted draw never plays either part of this gesture.
    const snap=q.weight*ease(.989,.73,q.recovery)*ease(.289,.731,q.recovery);
    const trail=q.weight*ease(.774,.432,q.recovery)*ease(.045,.432,q.recovery);
    const kick=Math.max(snap,rain*ease(.604,.332,q.cast));
    // Let the feet keep running while the shoulders settle around
    // a steady sight line. The eye follows the same line as the nock.
    body.position.x*=1-.78*aim;
    body.position.x-=.076*plant+.052*flinch-.045*kick;
    body.rotation.x+=.221*q.hurt*(aim+leap+.39*rise)-.188*step*aim+.131*flinch;
    body.rotation.y*=1-.81*aim;
    body.rotation.z*=1-.86*aim-.691*leap-.366*rise;
    head.rotation.x+=.128*step*aim-.139*q.hurt*(aim+leap)+.101*flinch;
    head.rotation.y*=1-.92*aim;
    head.rotation.z*=1-.78*aim;
    body.rotation.y-=.317+.544*aim+.451*leap+.184*kick+.135*trail;
    body.rotation.x+=.034-.046*aim-.073*kick+.225*leap-.063*rain;
    body.rotation.z+=.063*kick-.152*plant+(.084-.037*step)*flinch;
    body.position.y-=.047*aim+.103*plant+.086*flinch+.124*leap-.221*spring-.029*rain;
    body.position.z-=.053*aim+.046*plant-.036*rain;
    pelvis.position.lerp(body.position,1-step);
    pelvis.position.y=body.position.y;
    pelvis.rotation.y-=(.201*aim+.112*plant)*(1-step);
    head.rotation.y-=body.rotation.y*.839;
    head.rotation.x-=.112-.131*aim+.273*rain+.106*leap;
    head.rotation.y+=.126*aim;
    mantle.rotation.y+=.17*plant-.257*kick;
    mantle.rotation.x+=(.22*plant+.316*trail)*(1-step)-step*(.153*aim+.082*flinch);
    mantle.rotation.z-=.125*plant+.191*trail;
    // Windstep tucks the trailing heel and lifts the hem. Bring both
    // soles back to their contact curves before the stride resumes.
    if(spring) {
      right.foot.position.y+=.187*spring;
      right.foot.position.z-=.136*spring;
      right.foot.rotation.x+=.227*spring;
      left.foot.position.y+=.147*spring;
      left.foot.position.z+=.082*spring;
      mantle.rotation.x+=.231*spring;
    }
    left.elbow.set(.514+.19*leap,-.941+.21*leap,-.327-.454*leap);
    right.elbow.set(-1.062,-.526+.481*aim,-.159);
    // Cant the bow clear of the sun on his shoulder until the elbow rises.
    const carry=(1-ease(.009,.46,aim))*(1-q.triumph)*(1-leap);
    reach(left.hand,
      .069*carry+mix(.417+.036*step,-.168,aim)-.137*rise+.151*leap+.047*flinch,
      mix(1.087+.028*breath-.083*walk-.053*stride,1.47,aim)+(.276-.039*step)*rain+.061*kick-.184*leap+.23*spring-.073*flinch,
      .146*carry+mix(.46+.03*step-.076*stride,.784,aim)+.044*rise-.037*kick-.149*rain-.187*leap-.074*flinch,
      .347*carry+.074+.213*rise*(1-leap)-.145*walk*(1-aim)-.153*aim-.208*rain-.322*leap-.143*kick+.118*trail,
      -.772*carry+.662-.636*aim+.294*leap+.137*trail,
      -.132*carry-.633+.251*aim+(.117*walk-.212*step)*(1-aim)-.624*leap-.291*flinch-.107*kick-.211*trail);
    reach(right.hand,
      mix(-.198+.024*walk,-.138,aim)+.108*rise-.143*kick-.176*trail-.212*leap+.055*flinch,
      mix(1.051+.129*stride+.051*walk,1.551,aim)+.057*rain+.034*kick+.051*trail+.048*leap+.168*spring+.179*flinch,
      mix(.416-.099*step+.147*stride,.327,aim)-.202*kick-.251*trail+.074*rise+.044*leap-.083*flinch,
      -.271-.128*walk*(1-aim)+.208*kick,.35+.173*aim-.278*kick-.284*trail,
      .034+.221*aim-.176*leap-.224*trail);
    if(q.triumph) scoutSalute(rig,q);
  });
  longbow(rig,0x8c3217,gold,light,citron,{draw:drawArrow,string:0xfed65c});
  return rig.finish();
}
