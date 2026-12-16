import * as THREE from 'three';
import { ease } from '../captains/rig.js';
import { fabricJoint, joint, shade, sides, TAU, workshop } from '../captains/sculpt.js';

// All articulated pieces of a rank soldier deform into one indexed
// surface. The second pass through the same buffer is the occlusion cue.
const night=0x101926, hollow=0x060f1c, strap=0x512e24, gilt=0xc48541;
const silver=0xc2d6d6, light=0xffdfa0, spray=shade(0x63e5ed,2.5);
const palettes={
  city:{iron:0x44657a,steel:0x88a9b3,edge:0xe6eded,cloth:0x087784,hem:0x49c6bf,trim:0xeab967},
  deep:{iron:0x1d2b41,steel:0x4e6376,edge:0xa7b8b6,cloth:0x861e32,hem:0xe4503c,trim:0xc98843},
};
const stature={guard:.92,archer:.91,scout:.889,raider:.988,mage:1.05,brute:1.245};

function tabard(m,p,long) {
  const seam=(pt,a,i)=>{
    if (i<3) pt[1]+=.111*Math.abs(Math.sin(a))-.059*Math.cos(3*a);
  };
  m.stack(p.cloth,[
    [long?-.466:-.318,.374,.284,0,0,p.iron],[-.292,.354,.277,0,0,p.trim],
    [-.263,.341,.268],[-.05,.247,.178],[.09,.211,.161],
  ],10,{warp:seam});
  m.stack(p.steel,[
    [-.01,.238,.209,0,0,p.iron],[.27,.318,.214],[.434,.353,.243,.018],
    [.501,.338,.214,0,0,p.edge],[.573,.243,.157,0,0,p.iron],
  ],9,{warp(pt,a,i){if(i===2)pt[1]-=.135*Math.cos(a)**4;}});
  m.stack(strap,[[-.048,.286,.228],[.048,.261,.226,0,0,p.trim],[.077,.262,.216]],8);
  m.stack(p.cloth,[[.416,.339,.246],[.514,.395,.274,-.032,0,p.hem],[.573,.286,.231,-.039]],9,
    {warp(pt,a,i){pt[1]+=Math.sin(a)*.08-(i===0?.154:.037)*Math.cos(a)**4;}});
}

function colors(m,p,w,l,foe) {
  const row=(t,band)=>Array.from({length:11},(_,i)=>{
    const u=i/5-1,k=Math.abs(u),tear=foe && i%3===1 ? .264 : 0;
    const c=band || (i%2 ? p.cloth : i<5 ? p.hem : shade(p.cloth,.42));
    return [u*w*(.56+.44*t)+.14*t,
      -l*t+(k*.116+tear)*t*t,-(.094+.31*t)*(1-.32*k)+.062*Math.sin(i*2),c];
  });
  m.patch(p.cloth,[row(0),row(.36),row(.72),row(.944),row(.964,p.trim),row(1)]);
  if (!foe) {
    const point=(x,y,z)=>[x+.068,-.437+y,-.35+z];
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      const map=(u,v)=>point(Math.sin(a)*u+Math.cos(a)*v,Math.cos(a)*u-Math.sin(a)*v,0);
      m.facet(light,[map(.173,0),map(.02,.047),map(-.051,0),map(.02,-.047)],point(0,0,-.041));
    }
  }
}

function visor(m,p,kind,foe) {
  const hood=kind==='archer'||kind==='scout'||kind==='mage';
  const giant=kind==='brute';
  const skin=foe?hollow:0x95563f;
  m.stack(skin,[[-.202,.129,.12,.04],[-.089,.207,.196,.042],[.148,.201,.19,.026]],8);
  if (hood) {
    m.stack(p.cloth,[
      [-.21,.293,.275,-.089,0,p.iron],[-.142,.287,.268,-.047],[.01,.298,.276,-.034],
      [.124,.284,.308,.009,0,p.hem],[.239,.226,.236,-.044],[.352,.076,.102,-.122],
    ],9,{warp(pt,a,i){
      if (i<3)pt[2]-=.135*Math.max(0,Math.cos(a))*Math.max(0,Math.cos(a));
      if (i===3)pt[1]-=.082*Math.abs(Math.sin(a));
      if (!foe&&i>=3)pt[3]=i===3?p.trim:0x4ea39f;
    }});
    m.stack(foe?p.iron:p.cloth,[[-.243,.247,.268,.025],[-.153,.241,.251,.029,0,p.hem],
      [-.084,.238,.229,.02,0,p.cloth]],8);
  } else {
    m.stack(p.steel,[[-.002,.253,.266],[.05,.316,.319,.017,0,p.trim],
      [.084,.307,.312,.018,0,p.iron],[.199,.248,.254,-.01],
      [.254,.153,.169,-.014,0,p.edge],[.294,.063,.073,-.044]],9,
      {warp(pt,a,i){if(i<3)pt[1]+=.046*Math.cos(2*a);}});
    for(const s of sides) {
      m.tube(p.steel,[[s*.126,-.205,.166,.046,.062,p.iron],[s*.209,-.073,.103,.094,.105],
        [s*.242,.084,.066,.083,.12,p.edge]],5);
    }
    m.facet(p.trim,[[-.062,.111,.322],[0,.212,.235],[.062,.111,.322],[0,-.137,.276]],
      [0,.095,.354,light]);
  }
  if (foe) {
    for(const s of sides) {
      // Blackened cheek plates catch the blue reflection under the
      // eyes. Leave a dark pocket around both sources of light.
      m.facet(p.iron,[[s*.023,-.163,.239],[s*.051,-.076,.269],
        [s*.216,-.038,.176],[s*.148,-.214,.201]],[s*.113,-.128,.258,p.steel]);
      m.tube(spray,[[s*.026,-.036,.247,.018],[s*.084,-.025,.242,.029],[s*.171,-.004,.191,.009]],4);
      if(kind==='raider'||giant) {
        const h=giant?.539:.361;
        m.tube(p.iron,[[s*.197,.029,-.08,.102],[s*.306,.153,-.121,.093,.115,p.steel],
          [s*.391,h,-.276,.018,.012,p.trim]],5);
      }
      if(kind==='mage') for(let i=0;i<3;i++) {
        const x=.212+.066*i;
        m.tube(gilt,[[s*.151,.082,-.09,.047],[s*x,.232,-.152,.056,.08,light],
          [s*(x+.062),.66-.117*i,-.27,.011,.01,spray]],4);
      }
    }
    if (giant) m.stack(p.iron,[[-.274,.231,.233,.056],[-.114,.227,.259,.045,0,p.edge],
      [-.077,.226,.258,.044,0,p.trim]],7);
  } else {
    for (const s of sides) {
      m.tube(night,[[s*.04,-.026,.252,.028],[s*.112,-.019,.237,.034],[s*.171,.007,.193,.022]],4);
      m.tube(light,[[s*.056,-.026,.281,.004],[s*.103,-.026,.267,.012],[s*.144,-.009,.238,.003]],4);
      m.oval(0x292733,s*.089,-.026,.277,.014,.016,.009,5,3);
    }
    if(hood)return;
    m.tube(p.cloth,[[0,.224,.16,.038],[0,.324,.025,.076,.092,p.hem],
      [0,.353,-.23,.068,.137],[0,.178,-.408,.058,.102],[0,-.031,-.446,.014]],6);
  }
}

function wreckage(m,p) {
  // The Drowned carry a splintered heater with the forked tide mark.
  // Hide and city sunburst belong only to the defenders.
  const rim=[[0,.417],[.366,.264],[.306,.083],[.246,.046],[.299,.041],
    [.28,-.127],[.013,-.511],[-.262,-.154],[-.304,-.044],[-.24,.016],
    [-.319,.003],[-.361,.267]];
  const face=(r,z,c)=>rim.map(([x,y])=>[x*r,y*r,z-.143*x*x,c]);
  m.patch(p.iron,[face(.89,.079),face(1,.118,p.steel),face(.978,.143,p.trim),
    face(.882,.156,p.trim),face(.839,.158,p.iron),face(.753,.167,p.cloth),
    face(.08,.199,0x641d2e)],{closed:true,caps:true});
  m.facet(p.trim,[[-.047,.104,.217],[0,.293,.215],[.046,.104,.217],[0,-.325,.219]],
    [0,.043,.238,p.edge]);
  for(const s of sides) {
    m.facet(p.iron,[[0,-.1,.197],[s*.124,-.023,.188],[s*.247,.191,.171],[s*.173,.142,.185]],
      [s*.146,.09,.224,p.edge]);
  }
}

function roundel(m,p) {
  const shape=(r,z,c)=>Array.from({length:10},(_,i)=>{
    const t=i*TAU/10;
    return [r*Math.sin(t),r*Math.cos(t)*1.14,z,c];
  });
  m.patch(p.iron,[shape(.332,.072),shape(.382,.114,p.trim),shape(.341,.15,p.edge),
    shape(.32,.153,p.cloth),shape(.161,.204,p.cloth),shape(.139,.217,p.trim),
    shape(.089,.231,p.steel),shape(0,.272,light)],{closed:true});
  for(let i=0;i<4;i++) {
    const t=i*Math.PI/2;
    m.facet(p.trim,[[.101,t],[.195,t+.208],[.292,t],[.195,t-.208]].map(
      ([r,a])=>[r*Math.sin(a),r*Math.cos(a)*1.14,.24-r*.213]),
      [.177*Math.sin(t),.192*Math.cos(t),.221,light]);
  }
}

function badge(m,p,kind,side) {
  if (kind==='guard'&&side===1) return roundel(m,p);
  if (kind==='raider'&&side===1) return wreckage(m,p);
  if (kind==='archer') {
    if (side<0) return;
    m.tube(gilt,[[0,-.674,-.133,.016],[0,-.477,.096,.036],[0,-.21,.127,.042],
      [0,0,.034,.043,.03,strap],[0,.222,.129,.048],[0,.514,.062,.041],[0,.732,-.117,.014,.016,light]],6);
    return;
  }
  if (kind==='mage') {
    if(side>0)return m.oval(spray,0,.157,.084,.103,.119,.1,6,4);
    m.stack(gilt,[[-.715,.032],[-.592,.039,0.04,0,0,night],[.688,.041],[.738,.104]],6);
    for(const s of sides)m.tube(p.trim,[[0,.603,0,.051],[s*.17,.81,.023,.055],
      [s*.14,1.019,0,.034],[s*.092,1.173,-.068,.006,.012,light]],5);
    m.oval(spray,0,.923,0,.107,.17,.107,6,4);
  } else if(kind==='brute') {
    if(side>0) {
      m.stack(p.iron,[[-.142,.154],[.033,.163,.162,0,0,p.steel],[.143,.148,.155,0,0,p.trim]],7);
      for(const s of [-1,0,1])m.tube(p.iron,[[s*.088,.003,.089,.058],
        [s*.09,-.067,.164,.047,.041,p.steel],[s*.097,-.222,.225,.007,.009,p.edge]],5);
      return;
    }
    m.stack(p.iron,[[-.324,.053],[-.247,.081,undefined,0,0,p.trim],[.43,.072],[.458,.125],
      [.538,.228,.202,0,0,p.trim],[.785,.236,.214],[.844,.227,.207,0,0,p.edge],[.888,.091]],7);
    for(const s of sides)m.tube(p.steel,[[s*.166,.662,0,.139],[s*.339,.765,0,.013,.011,p.edge]],5);
  } else if(kind==='guard') {
    m.tube(strap,[[0,-.773,0,.043],[0,.729,0,.042,.044,p.trim],[0,.857,0,.052]],5);
    m.stack(silver,[[.773,.03],[.948,.133,.047],[1.298,.004,.004]],5,
      {warp(pt,a){if(Math.cos(a)>.5)pt[3]=light;}});
    m.patch(p.cloth,[[[0,.566,0],[0,.428,-.441]],[[0,.764,0],[0,.667,-.516,p.hem]]]);
  } else {
    const length=kind==='scout'?.59:.92;
    m.tube(gilt,[[-.104,.19,0,.014],[.015,.178,0,.046],[.133,.141,.034,.014]],4);
    m.tube(p.steel,[[0,-.21,0,.039],[0,.164,0,.061,.056,p.trim],
      [-.034*side,.334,.04,.122,.043,p.edge],[0,length*.8,.087,.098,.041],
      [side*.087,length,.17,.007,.013,silver]],5);
  }
}

// Planted ankles travel backwards at the same speed as the root
// advances. The lifted ankle then comes back over the toes, touching
// down at that same speed. Solve the knee in the sagittal plane.
const contact=.49, upper=.394, lower=.361;
function march({s,hip,knee,foot},phase,run,pace,y,hover) {
  const t=(phase+(s>0?0:.5))%1;
  const u=ease(contact,1,t), p=Math.max(0,(t-contact)/(1-contact));
  const lift=Math.sin(Math.PI*p)*run;
  const stride=t<=contact ? 1-2*t/contact : 2*(u-p*(1-p)*(1-2*p)*(1-contact)/contact)-1;
  const heel=1-ease(0,.084,t)+ease(.903,1,t);
  const toe=ease(.316,contact,t)*ease(.705,contact,t);
  const pitch=(.294*toe-.137*heel)*run+lift*(.37-.42*p);
  // Roll about the sole's leading or trailing edge.
  const edge=pitch<0?-.131:.241, c=Math.cos(pitch),sn=Math.sin(pitch);
  const z=s*.104*(1-run)+stride*run*pace*.5*contact+edge*(1-c)+.094*sn;
  const ankle=.094*c+edge*sn+.164*lift;
  const reach=upper+lower-.001;
  const span=Math.min(y-ankle,Math.sqrt(reach*reach-z*z));
  const d2=span*span+z*z;
  const swing=Math.acos((upper*upper-lower*lower+d2)/(2*upper*Math.sqrt(d2)));
  hip.position.y=span+ankle+hover;
  hip.rotation.x=-Math.atan2(z,span)-swing;
  knee.rotation.x=Math.acos((d2-upper*upper-lower*lower)/(2*upper*lower));
  foot.rotation.x=pitch-hip.rotation.x-knee.rotation.x;
}

const hold=new THREE.Euler(0,0,0,'YXZ');
const target=new THREE.Quaternion();
function grip(hand,chest,shoulder,fore,x,y,z) {
  // Keep the shield facing out as its bearer changes stance.
  target.setFromEuler(hold.set(x,y,z));
  hand.quaternion.copy(chest.quaternion).multiply(shoulder.quaternion)
    .multiply(fore.quaternion).invert().multiply(target);
}

function bowstring(paint,right,left) {
  const cord=joint(left,'bowstring');
  const nock=joint(cord,'nock');
  const layers=paint(cord);
  layers.bend={child:nock,weight:(_,y)=>Math.abs(y)<.03?1:0};
  layers.cloth.tube(light,[[0,-.674,-.133,.009],[0,0,-.125,.009],[0,.731,-.117,.009]],4);
  return draw=>{
    right.getWorldPosition(nock.position);
    left.worldToLocal(nock.position);
    nock.position.z+=.125;
    nock.position.multiplyScalar(draw);
  };
}

export function infantry(u) {
  const kind=u.kind, foe=!!u.side;
  const mage=kind==='mage', giant=kind==='brute', swift=kind==='scout', bow=kind==='archer';
  const p=foe?palettes.deep:palettes.city;
  const node=new THREE.Group();
  node.name='company-'+kind;
  const {paint,bind}=workshop(node);
  const skin=part=>paint(part).cloth;
  const trunk=joint(node,'chest');
  const head=joint(trunk,'head',0,.748,.074);
  const hem=fabricJoint(trunk,'cloak',0,.488,-.129);
  const span=giant?.425:.331;
  trunk.scale.x=giant?1.25:swift?.9:1;
  tabard(skin(trunk),p,mage);
  colors(skin(hem),p,giant?.593:mage?.47:.394,mage?1.35:swift?.784:.982,foe);
  visor(skin(head),p,kind,foe);
  if (bow) {
    const casework=skin(trunk);
    casework.tube(strap,[[-.08,-.069,-.31,.081],[-.367,.51,-.32,.118,.12,p.trim]],6);
    for (let i=0;i<3;i++) casework.tube(light,[[-.383,.49,-.307,.018],
      [-.473+i*.058,.68,-.38,.038],[-.529+i*.075,.841,-.412,.015]],4);
  }
  const limbs=sides.map(s=>{
    const shoulder=joint(trunk,'arm',s*span/trunk.scale.x,.441,0);
    const fore=joint(shoulder,'elbow',0,-.303,.021);
    const hand=joint(fore,'hand',0,-.306,0);
    const arm=skin(shoulder), bracer=skin(fore);
    arm.stack(p.iron,[[-.342,.083],[-.195,.114],[-.106,.142],[.022,.101]],6);
    const w=giant?.274:swift?.146:.191;
    arm.stack(p.steel,[[-.194,w*.833,undefined,0,0,p.iron],[-.138,w,undefined,0,0,p.trim],
      [-.077,w*1.05],[.031,w,undefined,0,0,p.edge],[.111,w*.679],[.136,.043]],7,
      {warp(pt,a){pt[1]-=.071*s*Math.sin(a);}});
    if (giant || (foe && s<0 && !mage)) {
      arm.tube(p.steel,[[s*.059,-.076,0,.128],[s*w,.082,-.008,.092,.113,p.trim],
        [s*w*1.5,.249,-.139,.012,.005,p.edge]],5);
    }
    bracer.stack(p.iron,[[-.306,.079],[-.255,.098,undefined,0,0,p.trim],[-.107,.124],
      [-.063,.131,undefined,0,0,p.steel],[-.008,.089]],6);
    skin(hand).oval(strap,0,-.009,0,.104,.122,.127,6,3);
    badge(skin(hand),p,kind,s);

    const hip=joint(node,'hip',s*(giant?.218:.145),.858,0);
    const knee=joint(hip,'knee',0,-.394,0);
    const foot=joint(knee,'foot',0,-.361,0);
    skin(hip).stack(night,[[-.401,.103],[-.237,.134],[.029,.139]],6);
    skin(knee).stack(p.iron,[[-.368,.094],[-.115,.119],[-.083,.144,undefined,0,0,p.trim],
      [.037,.107,undefined,0,0,p.steel]],6);
    skin(foot).stack(night,[[-.094,.133,.186,.055],[-.046,.136,.192,.064,0,strap],[.081,.104,.112]],6);
    return {s,shoulder,fore,hand,hip,knee,foot};
  });
  const pull=bow&&bowstring(paint,limbs[0].hand,limbs[1].hand);
  const scale=stature[kind]||1;
  node.scale.setScalar(scale);
  const bake=bind();
  const pace=swift?1.51:giant?1.896:1.711;
  const strideLength=pace*scale;
  const spear=kind==='guard';

  function pose({time=0,offset=0,phase=0,reduced=false,move=0,hit=0,cast=0,charge=0,recovery=0}={}) {
    const damp=reduced?.15:1, t=time+offset, stride=phase*TAU;
    const breath=Math.sin(t*2.7)*damp;
    const castUp=Math.sin(cast*Math.PI)*damp;
    const run=damp*move, sway=Math.sin(stride)*run;
    const weight=(reduced?.44:1)*(1-castUp);
    // Cross the mark on release, carry through, then let the weapon
    // settle. Each term is continuous at the charge/recovery boundary.
    const over=ease(.568,1,charge);
    const draw=weight*ease(0,.531,charge)*(1-over);
    const strike=weight*(over+ease(.093,.862,recovery));
    const arc=weight*ease(1,.64,recovery)*ease(0,.654,recovery);
    const loose=bow?weight*Math.max(ease(0,.838,charge),ease(.083,.894,recovery)):0;
    const tilt=(swift?.314:giant?.153:.058)+.146*run+.021*breath-.236*hit;
    const height=.822+breath*.015-(.047+.038*Math.cos(2*stride))*run-.034*strike;
    const hover=mage?.137+.041*breath+.093*castUp:0;
    const lean=bow?-.073:mage?-.142*castUp:-.116*draw+.261*strike+.139*arc;
    const twist=bow?-.334-.468*loose:.319*draw-.463*strike-.204*arc;
    trunk.position.set(.044*sway,height+hover,.094*strike);
    trunk.rotation.set(tilt+lean,.142*sway+.078*breath+twist,-.044*sway);
    head.rotation.set(-.194-.916*(lean+tilt)+.058*breath,-.715*trunk.rotation.y,.075*sway);
    hem.rotation.set(.155+.337*run+.081*Math.sin(t*3.4)*damp,.14*sway,.092*breath);
    for(const limb of limbs) {
      const {s,shoulder,fore,hand}=limb;
      march(limb,phase,run,pace,height,hover);
      const leading=s<0, shield=!leading&&(spear||kind==='raider');
      const lift=bow?(leading?.231:.935)*loose:mage?(.458+.362*s)*castUp:
        leading?draw*(giant?1.412:.983)+strike*.91:swift?.474*draw:0;
      const carry=run*.067+.075*breath;
      const flare=(giant||swift?.376:.171)+.012*breath;
      shoulder.rotation.set(-.167+.333*s*sway-lift-.24*castUp+carry,
        s*.11+(leading?.596*strike:0),s*(flare+.341*draw));
      fore.rotation.x=-1.291+.151*run-.14*breath+
        (bow?(leading?-.611:.398)*loose:leading?-.677*draw+.817*strike:.336*strike);
      if (shield) {
        grip(hand,trunk,shoulder,fore,-.294-.082*run,.214+.312*strike,-.063+.098*sway);
      } else if (bow) {
        grip(hand,trunk,shoulder,fore,.191-.27*loose,.242-.141*loose,-.511+.283*loose);
      } else if (mage) {
        grip(hand,trunk,shoulder,fore,.043+.258*castUp-.085*breath,.06,.284+.176*castUp);
      } else {
        const swing=leading?strike:0;
        const pitch=(swift?.729:giant?.231:.157)+(spear?1.346:1.527)*swing
          +(leading?.264*arc-(spear?.39:1.286)*draw:.041*sway);
        const yaw=(leading?.341:-.267)+.147*sway;
        const roll=(swift?.769:giant?.397:.219)*-s+(leading?.34*draw-.25*arc:0);
        grip(hand,trunk,shoulder,fore,pitch,yaw,roll);
      }
    }
    if(pull)pull(ease(0,.873,charge));
    bake();
  }
  return {node,pose,strideLength,height:(mage?2.61:giant?2.192:2.031)*scale};
}
