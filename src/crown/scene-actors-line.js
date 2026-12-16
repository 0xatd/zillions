import * as THREE from 'three';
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
  } else if(!hood) {
    for (const s of sides) {
      m.tube(night,[[s*.036,-.022,.249,.023],[s*.141,-.004,.224,.039]],4);
    }
    m.tube(p.cloth,[[0,.224,.16,.038],[0,.324,.025,.076,.092,p.hem],
      [0,.353,-.23,.068,.137],[0,.178,-.408,.058,.102],[0,-.031,-.446,.014]],6);
  }
}

function roundel(m,p,foe) {
  const shape=(r,z,c)=>Array.from({length:10},(_,i)=>{
    const t=i*TAU/10;
    return [r*Math.sin(t),r*Math.cos(t)*1.14,z,c];
  });
  m.patch(p.iron,[shape(.332,.072),shape(.382,.114,p.trim),shape(.341,.15,p.edge),
    shape(.32,.153,p.cloth),shape(.161,.204,p.cloth),shape(.139,.217,p.trim),
    shape(.089,.231,p.steel),shape(0,.272,light)],{closed:true});
  for(let i=0;i<4;i++) {
    const t=i*Math.PI/2;
    const d=foe?.045:0;
    m.facet(p.trim,[[.101,t],[.195,t+.208],[.292,t+d],[.195,t-.208]].map(
      ([r,a])=>[r*Math.sin(a),r*Math.cos(a)*1.14,.24-r*.213]),
      [.177*Math.sin(t),.192*Math.cos(t),.221,light]);
  }
}

function badge(m,p,kind,side) {
  if (kind==='guard'&&side===1 || kind==='raider'&&side===1) return roundel(m,p,kind==='raider');
  if (kind==='archer') {
    if (side<0) return;
    m.tube(gilt,[[0,-.674,-.133,.016],[0,-.477,.096,.036],[0,-.21,.127,.042],
      [0,0,.034,.043,.03,strap],[0,.222,.129,.048],[0,.514,.062,.041],[0,.732,-.117,.014,.016,light]],6);
    m.tube(light,[[0,-.674,-.133,.009],[0,.731,-.117,.009]],4);
    return;
  }
  if (kind==='mage') {
    if(side>0)return m.oval(spray,0,.157,.084,.103,.119,.1,6,4);
    m.stack(gilt,[[-.715,.032],[-.592,.039,0.04,0,0,night],[.688,.041],[.738,.104]],6);
    for(const s of sides)m.tube(p.trim,[[0,.603,0,.051],[s*.17,.81,.023,.055],
      [s*.14,1.019,0,.034],[s*.092,1.173,-.068,.006,.012,light]],5);
    m.oval(spray,0,.923,0,.107,.17,.107,6,4);
  } else if(kind==='brute') {
    m.stack(p.iron,[[-.324,.053],[-.247,.081,undefined,0,0,p.trim],[.43,.072],[.458,.125],
      [.538,.228,.202,0,0,p.trim],[.785,.236,.214],[.844,.227,.207,0,0,p.edge],[.888,.091]],7);
    for(const s of sides)m.tube(p.steel,[[s*.166,.662,0,.139],[s*.339,.765,0,.013,.011,p.edge]],5);
  } else if(kind==='guard') {
    m.tube(strap,[[0,-.773,0,.043],[0,.729,0,.042,.044,p.trim],[0,.857,0,.052]],5);
    m.stack(silver,[[.773,.03],[.948,.133,.047],[1.298,.004,.004]],5,
      {warp(pt,a){if(Math.cos(a)>.5)pt[3]=light;}});
    m.patch(p.cloth,[[[0,.566,0],[0,.428,-.441]],[[0,.764,0],[0,.667,-.516,p.hem]]]);
  } else {
    const length=kind==='scout'?.54:.86;
    m.tube(p.steel,[[0,-.21,0,.039],[0,.164,0,.061,.056,p.trim],
      [-.034*side,.334,.04,.122,.043,p.edge],[0,length*.8,.087,.098,.041],
      [side*.087,length,.17,.007,.013,silver]],5);
  }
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
  const scale=stature[kind]||1;
  node.scale.setScalar(scale);
  const bake=bind();
  const pace=swift?1.34:giant?2.1:1.71;
  const strideLength=pace*scale;

  function pose(q) {
    const damp=q.reduced?.15:1, t=q.time+q.offset, stride=q.phase*TAU;
    const breath=Math.sin(t*2.7)*damp, casting=Math.sin(q.cast*Math.PI)*damp;
    const run=damp*q.move, sway=Math.sin(stride)*run;
    const strike=Math.sin(q.recovery*Math.PI)*damp, draw=q.charge*damp;
    const lunge=draw*.26+strike*.33;
    const tilt=(swift?.34:giant?.17:.08)+.16*run+.02*breath-.24*q.hit;
    const height=.858+breath*.019-.041*run*Math.cos(2*stride);
    trunk.position.set(.047*sway,height+(mage?.144+.048*breath:0)-.037*strike,.074*lunge);
    trunk.rotation.set(tilt+(bow?-.09:lunge),-.187*sway+.079*breath+(bow?-.45:.3*draw-.47*strike),-.043*sway);
    head.rotation.set(-.182-.73*tilt+.061*breath,-.71*trunk.rotation.y,.076*sway);
    hem.rotation.set(.241+.322*run+.071*Math.sin(t*3.4)*damp,.14*sway,.099*breath);
    for(const {s,shoulder,fore,hand,hip,knee,foot} of limbs) {
      const phase=stride+(s>0?0:Math.PI), gather=.5*(1-Math.cos(phase));
      const up=gather*run;
      const pendulum=.495*s*sway;
      const leg=pendulum-.26*up;
      hip.position.y=height+.007;
      hip.rotation.set(leg,0,s*(.066+.046*up));
      knee.rotation.x=.56*up+.04;
      // Keep the supporting sole on the street through the weight transfer.
      const reach=.394*Math.cos(leg)+.361*Math.cos(leg+knee.rotation.x);
      hip.position.y=reach+.103+.147*up;
      foot.rotation.x=-leg-knee.rotation.x+.19*up;
      if (mage) hip.position.y+=.127+.048*breath;
      const leading=s<0;
      const lift=leading?draw*.96+.54*strike:casting*1.14;
      const sweep=leading?strike*1.33:0;
      shoulder.rotation.set(-.21-pendulum*.81-lift-.29*casting,
        s*.11+(leading?sweep*.36:0),s*(.181+.062*breath+lift*.36));
      fore.rotation.x=-1.28+.217*run-.19*breath-.71*lift;
      if (bow) {
        shoulder.rotation.x-=leading?.012:draw*.61;
        fore.rotation.x-=leading?draw*.42:0;
        shoulder.rotation.y-=leading?-.36*draw:.23*draw;
      }
      hand.rotation.set(-fore.rotation.x-shoulder.rotation.x+.18+sweep-.79*draw,
        -.122*s-.347*strike,-.26*s+(leading?.76*draw:0));
    }
    bake();
  }
  return {node,pose,strideLength,height:(mage?2.61:giant?2.192:2.031)*scale};
}
