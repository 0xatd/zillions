import { fabricJoint, joint, shade, TAU, sides } from './sculpt.js';
import { gold, brass, sun, slate, ivory, ink } from './tailor.js';

// Heraldic sun, viewed in the XY plane. The inset ring and rays are
// actual relief, so the emblem reads in profile on curved shoulder plates.
export function sunburst(layer, x, y, z, r, { count=8, edge=gold, core=sun, angle=0, rays=.57 }={}) {
  const perimeter=[], peak=[x,y,z+r*.27,core];
  const at = (a, k, d, c) => [x+Math.sin(a)*r*k,y+Math.cos(a)*r*k,z+r*d,c];
  for(let i=0;i<count;i++) {
    const a=angle+i*TAU/count;
    perimeter.push(at(a, rays, .171, core),at(a+Math.PI/count, rays, .166, edge));
    const point = i%2 ? .813 : 1;
    layer.facet(edge,[
      at(a-.293,rays-.06,.033,shade(edge,.77)),at(a,point,0,core),at(a+.293,rays-.06,.03),
      at(a,rays*.61,.136,shade(edge,.78)),
    ],at(a,rays,.172,core));
  }
  layer.facet(core,perimeter,peak);
}

// Long coats flare at the heel and part above the lead foot. Separate
// facings follow the planted leg as the pelvis changes direction.
export function coatTails({ paint, pelvis, before }, {
  hue, trim = gold, width = .455, length = .679, lining = ink, gap = .72, folds = 5,
}) {
  const back = fabricJoint(pelvis,'coat_train',0,.06,-.038);
  const {cloth,metal} = paint(back);
  const sweep = (p,a,i) => {
    const t = 1-i*.11;
    p[1] += (.064*Math.cos(folds*a) + .083*Math.cos(a)) * t;
    p[2] += Math.cos(folds*a)*t*.042;
    p[3] = shade(p[3],1-.243*Math.sin(folds*a-.7));
  };
  const cut = [
    [-length,width,.437,-.173,0,lining],
    [-length+.025,width,.435,-.168,0,trim],[-length+.071,width,.428,-.151,0,trim],
    [-length+.11,width*.974,.407,-.126],[-length*.53,width*.823,.331,-.094],
    [-.18,.302,.235,-.028],[-.076,.234,.209,0,0,shade(hue,.73)],
  ];
  cloth.stack(hue,cut,16,{arc:TAU-gap*2,start:gap,warp:sweep});
  for(const s of sides) {
    const edge = cut.map(([y,w,d,z],i)=>{
      const p=[s*w*Math.sin(gap),y,z+d*Math.cos(gap),trim];
      sweep(p,s*gap,i);
      return [p[0],p[1],p[2],.016];
    });
    metal.tube(trim,edge,4);
  }
  before.push(({walk,step,spell,breath})=>{
    back.rotation.x=.34*step+.13*spell+.021*breath;
    back.rotation.y=-.134*walk;
  });
  return back;
}

export function tabard({ paint, pelvis, before }, {
  panel = slate, edge = gold, width = .139, length = .55, emblem, offset = 0,
}) {
  const flap = fabricJoint(pelvis,'tabard',0,0,.239);
  const layers = paint(flap);
  const row = (t,w,d,c) => [-1,-.81,0,.81,1].map(u=>[
    width*u*w, -t*length + Math.abs(u)*t*.089,
    d - .038*u*u, Math.abs(u) === 1 ? edge : c,
  ]);
  layers.cloth.patch(panel,[
    row(1,.69,.182,edge),row(.908,.85,.17,panel),
    row(.68,1,.129,panel),row(.391,1,.102,panel),row(.04,.89,.022,panel),
  ]);
  emblem?.(layers);
  before.push(({walk,step,spell,breath})=>{
    flap.rotation.x=-.41*step-.12*spell-.014*breath-offset;
    flap.rotation.y=.087*walk;
    flap.rotation.z=-.22*walk;
  });
}

export function spaulders(rig, {
  plate = slate, border = gold, liner = brass, width = 1, badge, layers = 1, point = .06,
} = {}) {
  for(const {arm,s} of rig.pair) {
    const cap=joint(arm,s>0?'pauldron_l':'pauldron_r',s*.026,-.009,0);
    cap.scale.setScalar(width);
    const material=rig.paint(cap);
    for(let i=layers-1;i>=0;i--) {
      const d=i*.097;
      const w=.223-.017*i;
      const col = i ? shade(plate,.738) : plate;
      material.metal.stack(col,[
        [-.138-d,w*.89,w*.94,0,0,liner],[-.114-d,w*1.041,w*1.068,0,0,border],
        [-.082-d,w*1.032,w*1.052,0,0,border],[-.061-d,w,w,0,0,col],
        [.052-d,w*.892,w*.909],[.115-d,w*.579,w*.663],[.137-d,w*.224,w*.216,0,0,border],
      ],9,{warp(p,a,j) {
        const flare=Math.max(0,s*Math.sin(a));
        p[1] += flare*point;
        p[0] += s*flare*point*.36;
        p[3] = shade(p[3], 1+.13*Math.cos(a*3));
      }});
    }
    if(badge) badge(material,s,cap);
  }
}

export function collar({ body, paint }, {
  edge=gold, center=ivory, height=.585, width=.353, low=.346, inlay=slate,
}={}) {
  paint(body).metal.stack(center,[
    [low,width*.78,.23,.007,0,shade(inlay,.5)],[low+.036,width*.91,.254,.008,0,edge],
    [low+.078,width,.258,.009,0,edge],[low+.116,width,.253,.006],
    [height-.037,width*.92,.207,.012],[height,width*.76,.174,0,0,inlay],
  ],12,{warp(p,a,i){p[1]+=Math.sin(a)**2*(i<3?.107:.043);}});
}
