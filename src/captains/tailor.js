import { fabricJoint, joint, shade, sides, mix } from './sculpt.js';

export const gold = 0xf2b64e, brass = 0xab6133, sun = 0xffec9b;
export const steel = 0x9ebacb, silver = 0xe3f3ff, slate = 0x273247;
export const leather = 0x73392a, boot = 0x452837, ink = 0x171526, ivory = 0xffe9b4;

// A cut stone with a bright central ridge, and a deep rim at the base.
export function gem(layer, c, x, y, z, w, h, d, n = 6) {
  layer.stack(c, [
    [y - h, .04*w, .04*d, z, x, shade(c, .55)],
    [y - h*.16, w, d, z, x],
    [y + h*.41, w*.76, d*.78, z, x, shade(c, 1.4)],
    [y + h, .05*w, .04*d, z, x, shade(c, 1.83)],
  ], n, { flat:true });
}

export function boots({ paint, pair, build }, {
  trousers = slate, upper = leather, toe = boot, cuff = brass, shin = upper,
  sole = ink, armor = false, width = 1,
} = {}) {
  for (const part of pair) {
    const a = paint(part.thigh), b = paint(part.shin), c = paint(part.foot);
    const { thigh: t, shin: l, ankle: h } = build;
    a.cloth.stack(trousers, [
      [-t-.053,.077,.08,.013],[-t+.033,.115,.113,.006],
      [-t*.52,.133,.141],[-t*.22,.121,.114,0,0,shade(trousers,.7)],[.038,.098,.09],
    ].map(([y,w,d,...p]) => [y,w*width,d*width,...p]), 8);
    b.cloth.stack(upper, [
      [-l-.041,.078,.09],[-l+.062,.092,.102],[-l*.55,.123,.136,-.018],[-.026,.106,.112],[.05,.078,.091],
    ].map(([y,w,d,...p]) => [y,w*width,d*width,...p]), 8);
    b.metal.stack(cuff, [[-l+.031,.101*width,.114*width],[-l+.061,.107*width,.118*width],
      [-l+.081,.097*width,.105*width,0,0,shade(cuff,.64)]], 8);
    const guard = armor ? b.metal : b.cloth;
    guard.stack(shin, [
      [-l+.071,.094,.108,.015,0,shade(shin,.64)],[-l+.14,.115,.119,.008],
      [-.141,.13,.142],[-.099,.145,.16,0,0,cuff],[-.064,.138,.155,0,0,shade(cuff,1.5)],
      [-.056,.111,.13,0,0,shade(upper,.55)],
    ].map(([y,w,d,...p]) => [y,w*width,d*width,...p]), 8, {
      warp(p, a, i) {
        if (i > 1) p[1] += Math.cos(a) * .073;
        p[2] += Math.max(0, Math.cos(a)) ** 6 * .024;
      },
    });
    const shoe = armor ? c.metal : c.cloth;
    shoe.stack(toe, [
      [-h,.104,.183,.066,0,sole],[-h+.04,.123,.201,.077,0,sole],
      [-h+.058,.123,.207,.078,0,shade(toe,1.3)],[-h+.101,.117,.194,.068],
      [.02,.106,.14,.019],[.071,.085,.097,-.007,0,upper],
    ].map(([y,w,d,...p])=>[y,w*width,d*width,...p]), 9, {
      warp(p, a, i) { if (i>1 && i<5) p[1] -= Math.cos(a) * .014; },
    });
  }
}

// Sleeves have separate sections above and below the elbow. Bent arms
// keep their cuffs and gloves in contact through a wide range of poses.
export function sleeves({ paint, pair, build }, {
  shirt = slate, bracer = leather, trim = brass, armor = false, width = 1,
} = {}) {
  for (const { arm, fore } of pair) {
    const a = paint(arm), b = paint(fore);
    const t = build.upper, l = build.fore;
    a.cloth.stack(shirt, [
      [-t-.074,.066],[-t,.102],[-t*.52,.119],[-.079,.146],[.044,.136],[.095,.079],
    ].map(([y,w])=>[y,w*width]),8);
    b.cloth.stack(shirt, [[-l,.068*width],[-l*.58,.104*width],[-.035,.101*width],[.052,.072*width]], 7);
    const guard = armor ? b.metal : b.cloth;
    guard.stack(bracer, [
      [-l+.004,.084*width],[-l+.039,.104*width,undefined,0,0,trim],
      [-l*.55,.119*width],[-.101,.133*width],[-.074,.135*width,undefined,0,0,trim],
      [-.05,.105*width,undefined,0,0,shade(trim,.74)],
    ], 8, { warp(p,a,i) { if(i>2) p[1]-=.039*Math.cos(a); } });
  }
}

// The knuckles curve around a local upright grip. Open fingers articulate
// the splayed casting gesture and leave the palm visible from above.
export function gloves({ paint, pair, before }, {
  palm = boot, fingers = palm, cuff = brass, open = [], width = 1, armored = false, release,
} = {}) {
  for (const { hand, s } of pair) {
    const { cloth, metal } = paint(hand);
    const grip = !open.includes(s);
    const knuckle = armored ? metal : cloth;
    cloth.oval(palm,s*.041,0,-.025,.085*width,.12*width,.104*width,7,4);
    if (grip) {
      for (let i = 0; i < 3; i++) {
        const y = (i - 1) * .055;
        const hinge=release ? joint(hand,`knuckle_${s>0?'l':'r'}_${i}`,s*.087*width,y*width,.021*width) : null;
        const layer=hinge ? paint(hinge)[armored?'metal':'cloth'] : knuckle;
        layer.tube(fingers, [
          [s*.087,y,.021,.037,.051],[s*.048,y,.083,.036,.049],
          [-s*.017,y,.092,.034,.045],[-s*.052,y,.038,.03,.034],
        ].map(([x,y,z,w,d])=>[
          x*width-(hinge?.position.x||0),y*width-(hinge?.position.y||0),z*width-(hinge?.position.z||0),w*width,d*width,
        ]),5,{axis:[0,1,0]});
        if(hinge)before.push(q=>{
          const spread=release(q,s);
          hinge.rotation.y=s*1.135*spread;
          hinge.rotation.x=(1-i)*.217*spread;
        });
      }
      knuckle.tube(fingers,[[-s*.008,.102,-.05,.052],[-s*.072,.091,-.016,.049],
        [-s*.092,.047,.047,.036],[-s*.064,.021,.064,.023]],5);
      metal.tube(cuff,[[s*.107,-.07,-.056,.014],[s*.127,.008,-.01,.019],[s*.103,.071,.035,.014]],4);
    } else {
      for(let i = 0; i < 4; i++) {
        const x = (i - 1.5) * .048;
        const tip = .249 - .034 * Math.abs(i - 1.3);
        knuckle.tube(fingers,[
          [s*.04+x,.02,.009,.034],[s*.036+x,.02,.091,.031],
          [s*.034+x*1.41,.037,tip-.043,.025],[s*.029+x*1.57,.083,tip,.018],
        ],5);
      }
      knuckle.tube(fingers,[[0,.01,-.033,.053],[-s*.085,.014,.012,.044],
        [-s*.117,.088,.068,.033],[-s*.116,.116,.097,.021]],5);
    }
  }
}

export function tunic({ body, paint, pelvis }, {
  shirt, hem = shirt, sash = leather, edge = gold, width = 1, length = .224, plate = false,
}) {
  const { cloth, metal } = paint(body);
  const suit = plate ? metal : cloth;
  const rows = list => list.map(([y,w,d,...p]) => [y,w*width,d*width,...p]);
  paint(pelvis).cloth.stack(hem,rows([
    [-length,.37,.302,0,0,shade(hem,.61)],[-length+.038,.382,.306,0,0,edge],
    [-length+.064,.372,.3],[-.036,.257,.202],[.052,.221,.171],
  ]),12,{warp(p,a,i){ if(i<3)p[1]+=Math.abs(Math.sin(a))*.055; }});
  suit.stack(shirt,rows([
    [-.014,.249,.183],[.128,.246,.184],[.19,.253,.193],
    [.353,.328,.234,.012],[.475,.337,.206,.002],[.56,.267,.158],[.607,.156,.132],
  ]),12, {warp(p,a,i){if(i>=2&&i<5)p[2]+=.028*Math.max(0,Math.cos(a))**5;}});
  cloth.stack(sash,rows([
    [-.028,.296,.235],[-.003,.304,.237,0,0,shade(sash,1.42)],
    [.095,.277,.213],[.112,.27,.204,0,0,shade(sash,.61)],
  ]),12,{warp(p,a){p[1]+=.038*Math.sin(a);}});
  metal.stack(edge,rows([[.079,.284,.212],[.098,.281,.216]]),12,{
    warp(p,a){p[1]+=.038*Math.sin(a);},
  });
  gem(metal,edge,0,.039,.245*width,.098,.094,.039);
}

// Heavy pleats are broad enough to retain an alternating light and dark
// rhythm when the garment is seen from 37 tiles above the battlefield.
export function cloak({ body, paint, before, build }, {
  fabric, border = gold, width = .51, length = 1.179, lift = 0, split = .051, ornament,
}) {
  const mantle = fabricJoint(body,'mantle',0,build.shoulder+.041,-.139);
  const { cloth, metal } = paint(mantle);
  const zAt = (u, t) => -.123 - t*.334 + u*u*.19 + Math.cos(3*Math.PI*u)*(.047 - t*.012);
  const hem = (u,t) => -length*t + (Math.abs(u)**3 * .184 + split*Math.cos(3*Math.PI*u)) * t*t;
  const point = (u,t,offset=0) => {
    // Project embroidery onto the actual folds between mesh columns.
    const i=Math.floor(u*6), f=u*6-i;
    return [width*u*(.81+.29*t), mix(hem(i/6,t),hem((i+1)/6,t),f),
      mix(zAt(i/6,t),zAt((i+1)/6,t),f)-offset];
  };
  const section = (t, c, offset=0) => Array.from({length:13},(_,j)=>{
    const u = j/6 - 1;
    return [...point(u,t,offset),shade(c,(j%2 ? .66 : 1.21)*(.87+t*.21))];
  });
  cloth.patch(fabric,[section(0,shade(fabric,.7)),section(.17,fabric),section(.55,fabric),
    section(.89,fabric),section(.925,border),section(.964,border),section(.984,fabric),section(1,shade(fabric,.52))]);
  for(const s of sides) {
    const welt = [0,.17,.55,.89,.978].map(t=>[...point(s,t),.019]);
    metal.tube(border,welt,4);
  }
  if (ornament) ornament(paint(mantle),point);
  before.push(({time,breath,walk,step,spell,motion,down})=>{
    mantle.rotation.set(lift + (.063 + .038*breath + .066*walk + .46*step + .25*spell) * (1-down),
      .053*Math.sin(time*2.3)*motion+.075*walk, .041*Math.sin(time*2.93)*motion - .115*walk);
  });
  return mantle;
}
