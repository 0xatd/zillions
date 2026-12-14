// The two basins already divide the ford. Seat the planks directly on
// the walkable causeway, keeping rope, skiff and lilies in water only.
import { makeRNG } from './utils.js';
import { TAU, shade, sides } from './captains/sculpt.js';
import { Masonry } from './briarford-stone.js';

const boards = [0xb08159,0x9d6847,0xb98b64,0x956343,0xbd9067,0xad8059];
const tar = 0x45313b, oak = 0x845035, rope = 0xd0ac6a, brass = 0xe1a949;
const sea = -.22;
const flat = { flat:true };

function planking(map,art,rng) {
  const pt=(x,z,lift,c)=>[x,map.groundY(x,z)+lift,z,c];
  // Broken ends, worn rails inlaid flush with the deck and angled splits
  // down occasional planks. Subdivide at the lip of the sloping banks.
  for(let i=0;i<16;i++) {
    const z=45.34+i*.476;
    const ends=3.3+.12*rng()-1.26*Math.max(0,(Math.abs(i-7.5)-4.5)/3);
    const bank=Math.min(3,ends-.02);
    const tint=boards[i%boards.length];
    const strip=(v,h,light)=>[-ends,-bank,-2,0,2,bank,ends].map((w,j)=>{
      const rim=j===0||j===6;
      return pt(40+w,z+v,h,shade(tint,light*(rim ? .66 : 1)));
    });
    art.patch(tint,[strip(-.238,.014,.42),strip(-.203,.049,.96),
      strip(.195,.049,.94),strip(.22,.035,1.42),strip(.238,.012,.29)]);
    for (const s of sides) {
      const u=40+s*1.71;
      const a=40+s*(1.35+rng()*.24);
      const grain=.18*(rng()-.5);
      art.triangle(0x825036,pt(a,z+grain,.052),pt(a,z+grain+.026,.052),
        pt(a-s*(.86+rng()),z+grain+.013,.052));
      art.patch(tar,[-.238,.238].map(v=>[pt(u-.091,z+v,.055),pt(u+.091,z+v,.055)]));
      if(i%2) art.facet(rope,[pt(u-.069,z,.057),pt(u,z+.059,.057),
        pt(u+.069,z,.057),pt(u,z-.059,.057)],pt(u,z,.066));
    }
  }
}

function quay(art,side) {
  const x=40+side*3.29;
  for (let i=0;i<3;i++) {
    const z=47.26+1.72*i;
    const top=i===1 ? 1.04 : 1.36;
    const ring=(y,r,c)=>[y,r,r,z,x,c];
    art.stack(oak,[ring(-.51,.21,tar),ring(.16,.195,oak),
      ring(top,.13,0x936442),ring(top+.042,.117,rope)],7,flat);
    for (const y of [.24,.78]) {
      art.stack(tar,[ring(y,.187,tar),ring(y+.085,.19,rope),
        ring(y+.144,.18,0xa67c47)],7,{caps:false});
      if(i<2) art.tube(rope,[[x,y+.064,z,.038],[x+.09*side,y-.113,z+.82,.034],
        [x,y+.064,z+1.72,.038]],4,{caps:false});
    }
    if(i!==1) {
      // Copper house with a narrow amber slit over both landings.
      art.stack(tar,[ring(.95,.19,tar),ring(1.04,.19,brass),ring(1.09,.17,shade(0xffedab,1.7)),
        ring(1.21,.16,shade(0xffdd7a,1.45)),
        ring(1.24,.181,rope),ring(1.27,.257,tar),ring(1.55,.025,0x697979)],6,flat);
    }
  }
  art.block(oak,x,-.018,48.99,.281,.325,3.93,0,.04);
}

function skiff(art) {
  // A grounded punt. The inner and outer sides share the same curved rim.
  const at=(x,y,z,c)=>[34.33+.84*x-.54*z,y,49.32+.54*x+.84*z,c];
  const hull=(height,radius,c)=>[
    [-1.44,.05,.18],[-.68,.49,.046],[.36,.53,0],[1.19,.34,.075],
    [1.19,-.34,.075],[.36,-.53,0],[-.68,-.49,.046],[-1.44,-.05,.18],
  ].map(([x,z,rise])=>at(x*radius,height+rise,z*radius,c));
  art.patch(oak,[hull(-.43,.67,tar),hull(-.114,.93,oak),hull(-.072,.97,0xd09854),
    hull(.063,1,tar),hull(.126,1,0xc68d5c),hull(.14,.91,rope),
    hull(.023,.85,0x855037),hull(-.116,.57,tar)],{flat:true,caps:true,closed:true});
  for(const x of [-.62,.24,.87]) {
    art.block(0xc88c57,...at(x,.002,0).slice(0,3),.22,.087,x===.87 ? .65 : .85,.57,.023);
  }
  art.tube(oak,[[34.95,.26,48.72,.041],[34.22,.17,49.83,.048],
    [33.97,.013,50.28,.121,.056,rope],[33.85,-.036,50.5,.12,.066]],5,flat);
  art.tube(rope,[at(1.21,.12,.04),[36.01,.023,50.43],[36.71,.32,50.71]]
    .map(v=>[v[0],v[1],v[2],.02]),4,{caps:false});
}

function reeds(art,x,z,rng) {
  for(let i=0;i<11;i++) {
    const angle=i*2.4;
    const len=.42+rng()*.47;
    const tip=(u,h,c)=>[x+u*Math.cos(angle),sea+h,z+u*Math.sin(angle),c];
    const foot=tip(.14,-.146,0x304b44), rain=tip(.28,len,0xc7b051);
    art.triangle(0x80a343,[foot[0]-.05,foot[1],foot[2],foot[3]],
      [foot[0]+.05,foot[1],foot[2]+.06,foot[3]],rain);
    if (i%4===0) {
      const spike=tip(.273,len-.23);
      art.tube(0x945227,[[spike[0],spike[1],spike[2],.055],
        [rain[0],rain[1],rain[2],.037,.04,0xe8ae49]],4,{caps:false});
    }
  }
}

function lilies(art,x,z,rng) {
  for (let i=0;i<7;i++) {
    const v=i*2.4, k=.29*Math.sqrt(i);
    const u=x+k*Math.cos(v), w=z+k*Math.sin(v);
    const size=.165+rng()*.156;
    const point=(a,r,h,c)=>[u+r*Math.sin(a),sea+h,w+r*Math.cos(a),c];
    for(let j=0;j<7;j++) {
      const outer=n=>point(v+TAU*n/8,size,.037,0xb9c95c);
      art.triangle(0x3f793b,point(v,0,.014),outer(j),outer(j+1));
    }
    if(i===0 || i===4) for(let j=0;j<6;j++) {
      const a=TAU*j/6;
      art.facet(0xffe798,[point(a,0,.08),point(a-.52,.096,.118),
        point(a,.134,.242,0xfff8e8),point(a+.52,.096,.118)],point(a,.092,.148,0xffb0ad));
    }
  }
}

// A weathered lion empties what remains of the old aqueduct. Its long
// profile and the beached punt distinguish the two sides of the causeway.
function spout(art) {
  const first=art.points.length;
  const base=0x546363, face=0x98937f, pale=0xb9b493, moss=0x748348;
  const mouth=0x344549, patina=0x65847a;
  art.block(base,0,-.54,-.08,1.64,.52,1.22,-.09,.12);
  art.block(0x747c70,0,-.16,-.08,1.48,.34,1.17,-.09,.11);
  const crown=art.points.length;
  art.stack(base,[[-.06,.67,.4,-.06],[.68,.76,.42,-.08],
    [1.13,.61,.35,-.05,0,patina],[1.28,.34,.26,-.08,0,moss]],8,flat);
  art.stack(face,[[.08,.26,.4,.17,0,base],[.62,.54,.56,.23],
    [.91,.54,.49,.26],[1.04,.4,.36,.26,0,pale]],8,flat);
  for(const s of sides) {
    for(let j=0;j<3;j++) {
      art.tube(face,[[s*.44,.46+.27*j,.27,.23,.26,base],
        [s*(.65-j*.045),.37+.27*j,.24,.19,.21,patina],
        [s*(.71-j*.04),.08+.28*j,.4,.024,.05,0x949b70]],5,flat);
    }
    art.oval(face,s*.55,1.025,.13,.214,.237,.161,6,3,flat);
    art.oval(base,s*.55,1.047,.19,.158,.169,.154,6,3,flat);
    art.oval(mouth,s*.24,.778,.698,.126,.057,.047,6,3,flat);
    art.tube(pale,[[s*.06,.82,.79,.063],[s*.31,.923,.636,.12],
      [s*.52,.89,.374,.041]],5,flat);
    art.oval(pale,s*.132,.554,.748,.2,.142,.221,6,3,flat);
  }
  art.stack(mouth,[[.561,.059,.042,.966],[.705,.164,.127,.889],
    [.731,.123,.098,.892,0,base]],5,flat);
  art.facet(patina,[[0,.844,.736],[-.16,1.046,.583],[0,1.15,.246],[.16,1.046,.583]],
    [0,1.113,.574,0xb5905a]);
  for(let i=crown;i<art.points.length;i+=3) {
    const y=art.points[i+1]-.39, z=art.points[i+2]-.71;
    art.points[i+1]=.39+.96*y+.28*z;
    art.points[i+2]=.71-.28*y+.96*z;
  }
  art.tube(brass,[[0,.376,.678,.223],[0,.376,.884,.21]],8,flat);
  art.tube(mouth,[[0,.376,.796,.139],[0,.376,.894,.139]],8,flat);
  art.tube(0x91e7d8,[[0,.38,.896,.118,.105,0x398e91],[0,.369,1.17,.094],
    [0,.18,1.42,.078],[0,-.16,1.53,.072],[0,-.25,1.55,.16,.14,0xd5ffdc]],6,flat);
  // Face south-west. Keep the whole wreck in the impassable water tiles.
  for (let i=first;i<art.points.length;i+=3) {
    const x=art.points[i], z=art.points[i+2];
    art.points[i]=46.29+.8*x-.6*z;
    art.points[i+2]=48.93+.6*x+.8*z;
  }
}

function pool(art,side,rng) {
  const x=u=>side===-1 ? u : 80-u;
  const palette=[0x759498,0x617679,0x807c73,0x7d828d];
  for (const [u,z,r] of [[31.91,46.53,.43],[32.55,46.42,.35],
    [35.36,46.42,.39],[30.62,47.71,.48],[30.62,48.24,.37],
    [31.39,50.31,.47],[31.06,50.47,.3],[33.21,51.64,.32],[34.78,51.62,.28]]) {
    art.rock(rng,x(u),-.34,z,r,.43+r*.84,r*.92,palette[Math.floor(4*rng())]);
  }
  for (const [u,z] of [[30.58,49.32],[31.2,49.86],[32.74,46.71],
    [35.59,46.78],[35.61,51.6],[33.6,51.43],[32.45,51.37]]) {
    reeds(art,x(u),z,rng);
  }
  lilies(art,x(31.97),48.42,rng);
  lilies(art,x(34.69),side<0 ? 47.49 : 47.21,rng);
}

export function briarfordFord(map) {
  const art = new Masonry(), rng = makeRNG(map.seed * 43 + 168);
  planking(map,art,rng);
  for (const side of sides) {
    quay(art,side);
    pool(art,side,rng);
  }
  skiff(art);
  spout(art);
  return art.mesh('briarford-causeway',true,'building');
}
