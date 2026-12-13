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

// A clenched hand wraps four fingers round the upright grip. Releasing
// a thrown object uncurls the fingers at both the knuckle and the second
// joint, then the thumb. Armoured and soft gloves share these pivots.
function gripHand({ paint, before }, hand, s, width, layer, fingers, cuff, release) {
  const surface=paint(hand)[layer];
  const tag=s>0 ? 'l' : 'r';
  for (let i=0; i<4; i++) {
    const t=i-1.5, y=t*.047, tip=.953+.047*Math.cos(i-1.75);
    const spine=[
      [s*.087,y,.019,.033,.049], [s*.045,y,.083,.032,.046],
      [-s*.016*tip,y,.095,.031,.041],[-s*.061*tip,y,.041,.029,.033],
    ].map(p=>p.map(v=>v*width));
    const options={axis:[0,1,0],start:Math.PI/4};
    if (!release) {
      surface.tube(fingers,spine,4,options);
      continue;
    }
    const jointAt=(parent,name,p)=>joint(parent,name+'_'+tag+'_'+i,p[0],p[1],p[2]);
    const local=(rows,at)=>rows.map(p=>p.map((v,k)=>k<3?v-at[k]:v));
    const first=jointAt(hand,'finger',spine[0]);
    const base=local(spine.slice(0,2),spine[0]);
    const middle=jointAt(first,'knuckle',base[1]);
    paint(first)[layer].tube(fingers,base,4,{...options,caps:false});
    paint(middle)[layer].tube(fingers,local(spine.slice(1),spine[1]),4,options);
    before.push(q=>{
      const spread=release(q,s);
      first.rotation.y=s*.648*spread;
      first.rotation.x=-.108*t*spread;
      middle.rotation.y=s*1.176*spread;
    });
  }
  const thumb=release ? joint(hand,'thumb_'+tag,-s*.008*width,.102*width,-.05*width) : null;
  (thumb ? paint(thumb)[layer] : surface).tube(fingers,[
    [-s*.008,.102,-.05,.052],[-s*.072,.091,-.016,.049],
    [-s*.092,.047,.047,.036],[-s*.064,.021,.064,.023],
  ].map(p=>p.map((v,k)=>v*width-(thumb && k<3 ? thumb.position.getComponent(k) : 0))),5);
  if (thumb) before.push(q=>thumb.rotation.x=-.951*release(q,s));
  paint(hand).metal.tube(cuff,[[s*.107,-.07,-.056,.014],[s*.127,.008,-.01,.019],
    [s*.103,.071,.035,.014]].map(p=>p.map(x=>x*width)),4);
}

// For open palms local +Y is the palm normal, +Z points along the
// fingers. Cup the fingertips under a spell, then fan them at release.
function palmUp({ paint, before }, hand, s, width, layer, fingers) {
  const tag=s>0 ? 'l' : 'r';
  for(let i=0; i<4; i++){
    const t=i-1.5;
    const tip=[.166,.198,.211,.193][i];
    const knuckle=joint(hand,'finger_'+tag+'_'+i,s*t*.047*width,0,.055*width);
    paint(knuckle)[layer].tube(fingers,[
      [0,0,-.049,.03],[0,.012,.061,.028],
      [0,.021,tip-.051,.023],[0,.058,tip,.018],
    ].map(p=>p.map(v=>v*width)),5);
    before.push(q=>{
      const extend=q.surge+.49*q.strike+.31*q.loose;
      const curl=.085*q.breath+.119*q.step+.381*q.wind+.33*q.hurt+.35*q.down;
      knuckle.rotation.x=.067-.239*q.spell+.454*extend-curl*(1.12-.14*t);
      knuckle.rotation.y=s*t*(.123+.133*extend);
    });
  }
  const thumb=joint(hand,'thumb_'+tag,s*.068*width,.013*width,-.028*width);
  paint(thumb)[layer].tube(fingers,[[0,0,0,.047],[s*.051,.022,.047,.038],
    [s*.075,.067,.093,.027],[s*.071,.084,.13,.019]].map(p=>p.map(v=>v*width)),5);
  before.push(q=>thumb.rotation.y=s*(.21*q.spell+.198*q.strike-.244*q.wind-.347*q.down));
}

export function gloves(rig, {
  palm = boot, fingers = palm, cuff = brass, open = [], width = 1, armored = false, release,
} = {}) {
  for (const { hand, s } of rig.pair) {
    const { cloth } = rig.paint(hand);
    const layer = armored ? 'metal' : 'cloth';
    if (open.includes(s)) {
      cloth.oval(palm,0,0,-.006,.108*width,.067*width,.117*width,7,4);
      palmUp(rig, hand, s, width, layer, fingers);
    } else {
      cloth.oval(palm,s*.041*width,0,-.025*width,.085*width,.12*width,.104*width,7,4);
      gripHand(rig, hand, s, width, layer, fingers, cuff, release);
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
  const tail = fabricJoint(mantle,'cloak_hem',0,-length*.268,-.199);
  paint(mantle).bend = {
    child:tail,
    weight:(_,y)=>Math.min(1, Math.max(0, (-y/length-.21)/.691)),
  };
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
    section(.73,fabric),section(.89,fabric),section(.925,border),section(.964,border),section(.984,fabric),section(1,shade(fabric,.52))]);
  for(const s of sides) {
    const welt = [0,.17,.55,.73,.89,.978].map(t=>[...point(s,t),.019]);
    metal.tube(border,welt,4);
  }
  if (ornament) ornament(paint(mantle),point);
  before.push(({time,breath,walk,step,phase,spell,motion,down,bank,wind,strike,follow,hurt})=>{
    const run = phase*Math.PI*2;
    const trail = Math.sin(run-1.21)*step;
    const air = (1-down)*motion;
    // The shoulders carry a short, tight section. The heavier border
    // reaches full extension later, and twists against the torso's turn.
    mantle.rotation.set(
      lift + (.079 + .031*breath + .057*walk + .311*step + .18*spell + .097*hurt) * (1-down),
      .047*Math.sin(time*2.3)*air+.067*walk, .049*Math.sin(time*2.93)*air-.071*walk);
    tail.rotation.set(
      .051*Math.sin(time*2.3-.63)*air+.091*step+.084*step*Math.cos(2*run-.73)+.077*follow,
      .058*Math.sin(time*1.94-.72)*air+.089*trail+.129*wind-.117*strike,
      .047*Math.sin(time*2.93-.81)*air-.087*trail+.48*bank-.117*wind+.163*follow);
  });
  return mantle;
}
