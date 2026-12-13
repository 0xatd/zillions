import * as THREE from 'three';
import { joint, mix, shade, sides } from './sculpt.js';
import { figure, ease, reach } from './rig.js';
import { face, hood, lock, bark } from './faces.js';
import { cloak, boots, gloves, sleeves, tunic, gem, boot, ink, ivory, leather, brass, gold, sun } from './tailor.js';

const spruce = 0x09574a, fern = 0x21835b, pine = 0x113b3d, chartreuse = 0xbcdd58;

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
    [.414,.149,undefined,0,0,ink],
  ],9);
  for(const y of [-.369,.236,.391]) {
    const w=y<0?.127:y<.38?.154:.178;
    metal.stack(trim,[[y-.026,w],[y,w+.008],[y+.024,w,undefined,0,0,shade(trim,1.28)]],9);
  }
  for(let i=0;i<4;i++) {
    const x=(i%2-.5)*.113, z=i>1?.053:-.073;
    const y=.864-(i%3)*.087;
    const arrow=joint(holder,'fletching_'+i,x,.4,z,z*1.3,0,-x*1.6);
    const {cloth}=paint(arrow);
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
  const {cloth,metal,light}=paint(bow);
  cloth.stack(boot,[[-.142,.052],[.142,.052]],7);
  for(const s of sides) {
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
  }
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
  const nock = new THREE.Vector3(), stop = new THREE.Vector3(), v = new THREE.Vector3();
  const axis = new THREE.Vector3(0,1,0), forward = new THREE.Vector3(0,0,1);
  function slackPoint(hand) {
    return nock.set(0,.073,-.284).applyQuaternion(hand.quaternion).add(hand.position);
  }
  if (draw) rig.before.push(q=>{
    const tension=draw(q);
    const loading=q.cast ? ease(.657,.837,q.cast) : 1;
    const capture=ease(.04,.31,tension)*ease(.927,.354,tension)*(1-q.down)*loading;
    right.hand.position.lerp(slackPoint(left.hand),capture);
  });
  after.push(q=>{
    const {hand} = left;
    const tension = draw ? draw(q) : q.draw + q.channel + q.spell*(1-q.surge);
    const pull = ease(.31,.83,tension) * (1-q.down);
    slackPoint(hand).lerp(right.hand.position,pull);
    for (let i=0;i<2;i++) {
      const wire=strings[i];
      stop.set(0,sides[i]*.828,-.284).applyQuaternion(hand.quaternion).add(hand.position);
      wire.position.copy(nock);
      v.subVectors(stop,nock);
      wire.scale.y=v.length();
      wire.quaternion.setFromUnitVectors(axis,v.normalize());
    }
    stop.set(0,.079,.095).applyQuaternion(hand.quaternion).add(hand.position);
    bolt.position.copy(nock);
    bolt.quaternion.setFromUnitVectors(forward,v.subVectors(stop,nock).normalize());
    bolt.scale.setScalar(Math.max(.0001,pull));
  });
  return bow;
}

function laurel({ metal, light },point) {
  for(const s of sides) {
    const branch = (u,t,w)=>[...point(u*s,t,.02),w];
    metal.tube(gold,[branch(0,.74,.013),branch(.24,.65,.017),branch(.411,.465,.017),branch(.36,.239,.005)],5);
    for(let i=0;i<4;i++) {
      const t=.65-.102*i, u=.214+.171*Math.sin(i*.72);
      metal.tube(gold,[branch(u,t,.007),branch(u+.13,t-.047,.042),branch(u+.23,t-.128,.002)],4);
      metal.tube(sun,[branch(u,t,.006),branch(u-.096,t-.038,.038),branch(u-.137,t-.114,.003)],4);
    }
  }
  const [x,y,z]=point(0,.521,.039);
  gem(metal,gold,x,y,z,.111,.182,.035);
  gem(light,0xffe886,x,y,z-.031,.067,.119,.028);
}

export function ranger(foe) {
  const rig=figure('sniper',foe,{ upper:.397, fore:.381 });
  const {paint,body,head,left,right,livery,before}=rig;
  boots(rig,{trousers:0x293448,upper:leather,toe:0x603834,cuff:0xd4963a,shin:bark});
  sleeves(rig,{shirt:pine,bracer:0x98532f,trim:gold});
  gloves(rig,{palm:boot,fingers:0x955439});
  tunic(rig,{shirt:0x754228,hem:spruce,sash:0x472734,edge:gold});
  cloak(rig,{fabric:fern,border:gold,ornament:laurel,length:1.086});
  face(rig,{skin:0xdf9061,iris:0x90bd37,square:.64,brow:0x321e26,arch:.17,ears:false});
  const hair=paint(head).cloth;
  for(const s of sides) {
    lock(hair,0x3f2525,[
      [s*.094,.264,.065,.069],[s*.111,.177,.135,.056],
      [s*.167,.136,.185,.053],[s*.217,.024,.128,.023],[s*.231,-.118,.114,.004],
    ]);
    lock(hair,0x321e21,[
      [s*.173,.157,.094,.057],[s*.202,.09,.125,.041],[s*.232,-.064,.13,.027],
      [s*.226,-.169,.129,.018],[s*.164,-.212,.188,.004],
    ]);
  }
  lock(hair,0x473024,[
    [.065,.221,.105,.074],[.046,.207,.193,.056],[-.026,.169,.251,.044],
    [-.047,.085,.251,.026],[-.017,.036,.237,.003],
  ]);
  hood(rig,{fabric:fern,lining:pine,rim:gold,leaves:true});
  // A pointed mask with overlapping gathers leaves the eyes exposed.
  hair.stack(spruce,[
    [-.331,.21,.19,.049,0,shade(spruce,.58)],[-.239,.272,.246,.047],
    [-.197,.263,.238,.063,0,fern],[-.173,.251,.217,.053],
    [-.109,.257,.237,.056],[-.073,.244,.246,.051,0,shade(fern,1.13)],
    [-.065,.231,.22,.044],
  ],12,{warp(p,a,i){
    p[1]+=(i<4?-.028:-.011)*Math.cos(a)+.021*Math.sin(a)+.04*Math.max(0,Math.cos(a))**9;
  }});
  const coat=paint(body);
  coat.cloth.stack(livery.flag,[
    [.374,.286,.238,.011,0,livery.lining],[.429,.348,.268,.008],
    [.506,.407,.284,0,0,livery.flag],[.55,.403,.275,0,0,gold],
    [.581,.374,.251,0,0,shade(fern,1.11)],[.665,.31,.204,0,0,spruce],
  ],12,{warp(p,a,i) {p[1]-=(i<4?.102:.027)*Math.cos(a)**4;}});
  coat.cloth.tube(boot,[[-.302,.478,.132,.058,.029],[-.158,.343,.239,.061,.024],
    [.063,.181,.221,.066,.025],[.236,.02,.139,.071,.03]],6,{axis:[1,1,0]});
  gem(coat.metal,gold,-.063,.283,.285,.086,.121,.038);
  gem(coat.light,livery.gem,-.063,.283,.318,.048,.071,.02);
  for(const {arm,s} of rig.pair) {
    const pad=paint(arm);
    pad.cloth.stack(spruce,[
      [-.203,.129],[-.169,.167,undefined,0,0,gold],[-.141,.173],
      [-.039,.197,undefined,0,0,livery.flag],[.056,.166],[.122,.105],
    ],8,{warp(p,a) {p[1]+=s*.042*Math.sin(a);}});
    pad.metal.tube(gold,[[s*.14,.021,.083,.014],[s*.203,-.005,.023,.023],
      [s*.166,-.102,.044,.012]],5);
  }
  quiver(rig,0x9a5329,gold,chartreuse);
  longbow(rig,0xa66326,gold,0xffdc70,chartreuse);

  before.push(q=>{
    const {draw,hold,loose,spell,surge,breath,step,walk,skill,channel}=q;
    const leap=skill==='windstep'?spell:0;
    const shot=Math.max(draw,hold,channel,spell-leap);
    const aim=ease(0,.87,shot);
    const pull=Math.min(1,draw+channel+spell-leap);
    const lift=(spell-leap)*.23;
    body.rotation.y-=.283+.487*aim+.56*leap;
    body.rotation.x+=.034-.065*aim-.131*loose+.18*leap;
    head.rotation.y-=body.rotation.y*.879;
    head.rotation.x-=.112-.135*aim+.087*spell;
    head.rotation.y+=.041*aim;
    body.position.z-=.063*pull;
    left.elbow.set(.29,-1,-.08);
    right.elbow.set(-.91,-.86+.92*aim,-.36);
    reach(left.hand,
      mix(.578,-.119,aim)+.124*leap,
      mix(1.129+.028*breath-.116*walk,1.496,aim)+lift+.13*loose,
      mix(.46+.087*step,.83,aim)+.041*loose+.052*surge,
      .074-.163*walk-.153*shot-.32*lift, .727-.701*aim, -.383+.271*aim+.147*walk-.431*leap);
    reach(right.hand,
      mix(-.403-.078*walk,-.108,aim)-.169*loose,
      mix(1.041+.161*walk,1.58,aim)+lift*.23+.058*loose,
      mix(.339-.167*walk,.26+.204*(1-pull),aim)-.075*loose,
      -.312-.128*walk,.35+.27*aim,.034+.31*aim);
  });
  return rig.finish();
}
