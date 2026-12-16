import {fabricJoint, joint, shade, sides, TAU, blend} from '../captains/sculpt.js';
import {figure, ease} from '../captains/rig.js';
import {boots, gloves, sleeves, tunic} from '../captains/tailor.js';
import {face, lock} from '../captains/faces.js';
import {greaves} from './scene-actors-regalia.js';

export const black=0x101625, iron=0x344452, pewter=0x8295a1, gild=0xc28843, gilt=0xf1c778;
export const hide=0x552f20, skin=0xcd875e, bright=0xffebaf;

export function dress(key,{foe=false,heavy=false,shirt=iron,hem=black,bracer=hide,trim=gild,scale=1.23,width=heavy?1.247:1}={}) {
  const rig=figure(key,foe,{
    scale,hip:1.016,stance:heavy?.225:key==='sniper'?.205:.155,span:.298*width,
    shoulder:.522,neck:.899,upper:.403,fore:.415,step:.484,thigh:.465,shin:.447,
  });
  rig.head.position.z=.071;
  if(key==='sniper')greaves(rig);
  else boots(rig,{trousers:black,upper:heavy?iron:0x51382f,toe:heavy?pewter:0x503229,
    cuff:trim,shin:heavy?iron:0x392b2a,armor:heavy,width});
  sleeves(rig,{shirt:heavy?black:0x453635,bracer,trim,width,armor:heavy});
  gloves(rig,{palm:heavy?iron:0x583725,fingers:heavy?pewter:skin,cuff:trim,
    width,armored:heavy,release:heavy?undefined:(q,s)=>s<0?q.spell+.58*q.loose:0});
  tunic(rig,{shirt,hem,sash:0x402b24,edge:trim,plate:heavy,width,length:heavy?.361:.286});
  const coat=rig.paint(rig.body);
  for(const s of sides) {
    const tab=coat.cloth;
    tab.stack(hide,[[-.117,.081,.048,.137,s*.256*width,0x251f22],[.049,.098,.068,.135,s*.259*width],
      [.1,.093,.066,.134,s*.258*width,0x7e4e32]],7);
    coat.metal.oval(trim,s*.268*width,.017,.2,.022,.019,.015,6,3);
  }
  coat.cloth.tube(hide,[[-.33*width,.537,.143,.061,.029],[-.19*width,.438,.255,.06,.035],
    [.068,.235,.223*width,.054,.031],[.27*width,.09,.155*width,.058,.024]],6,{axis:[1,1,0]});
  return rig;
}

// A second joint weights the lower half. Stitched in bind space, the
// gold selvage follows the broken hem exactly, including during falls.
export function mantle(rig,{fabric,shadow,edge=gild,width=.629,length=1.456,wind=.18,split=.177}) {
  const root=fabricJoint(rig.body,'cloak-yoke',0,.548,-.144);
  const tail=fabricJoint(root,'cloak-hem',0,-.641,-.304);
  const panel=rig.paint(root);
  panel.bend={child:tail,weight:(_x,y)=>ease(-.362,-1.17,y)};
  const cloth=panel.cloth;
  const n=26;
  const row=(t,band)=>Array.from({length:n+1},(_,i)=>{
    const k=i/n,u=k*2-1,a=u*1.23;
    const w=(.635+.365*Math.sin(t*1.71))*width;
    const crease=Math.cos(k*29.17+.33*t)*.83+.17*Math.sin(k*66);
    const ripple=crease*(.071+.043*t);
    const tear=i%5===1?.156:i%3===1?.049:0;
    const notch=(i===13?split:tear+.039*Math.cos(8*k))*t**4;
    const color=band || blend(shadow,fabric,.56+.357*crease+.083*Math.cos(i*3.1416));
    return [w*Math.sin(a)+wind*t*t+ripple*u*.315,-t*length+notch+.129*Math.abs(u)*t,
      -.12-.249*t-.163*t*t+.297*(1-Math.cos(a))+ripple,color];
  });
  cloth.patch(fabric,[row(0),row(.189),row(.346),row(.543),row(.781),row(.913),row(.932,edge),
    row(.949,shadow),row(.964,gild),row(.976),row(1)]);
  for(const s of sides) {
    const index=s===1?n:0;
    const selvedge=Array.from({length:10},(_,j)=>{
      const [x,y,z]=row(j/9)[index];
      return [x,y,z,.009];
    });
    cloth.tube(edge,selvedge,4);
  }
  rig.before.push(q=>{
    const flutter=q.motion*Math.sin(q.time*3.73+.84*q.walk);
    const travel=q.step;
    root.rotation.set(.134+.32*travel+.173*q.spell+.065*flutter,
      -.061+.133*q.walk+.051*flutter,.093*flutter+.069*q.hurt);
    tail.rotation.set(.088+.34*travel+.218*q.surge+.143*flutter,
      .203*q.walk+.157*flutter,.087*q.walk+.126*flutter);
  });
  return root;
}

export function collar(rig,base,edge,span=1,brooch=true) {
  const {cloth,metal}=rig.paint(rig.body);
  for(let k=0;k<3;k++){
    const c=shade(base,.774+k*.175), rise=k*.085;
    const w=(.518-k*.084)*span;
    const fold=(p,a,i)=>{
      p[1]+=.055*Math.sin(a+.88*k)-.139*Math.cos(a)**4-.141*Math.max(0,Math.cos(a))-.052*(i===0?1:0);
      p[3]=shade(p[3],.86+.21*Math.sin(a*5-.6*k));
    };
    cloth.stack(c,[[.529+rise,w*.99,.358,-.021,0,shade(c,.54)],
      [.549+rise,w,.358,-.022,0,k===0?edge:c],[.574+rise,w*.99,.361,-.029],
      [.642+rise,w*.897,.313,-.066,0,shade(c,1.26)],
      [.69+rise,w*.63,.254,-.048,0,shade(c,.64)]],19,{warp:fold});
  }
  if(!brooch)return;
  const x=.362*span;
  metal.tube(gild,[[x,.483,.149,.117],[x,.493,.307,.128,.127,gilt],
    [x,.499,.321,.109,.109,0x91532e],[x,.5,.33,.091,.091,gild]],13);
  for(let i=0;i<10;i++){
    const a=i*TAU/10;
    metal.tube(gilt,[[x,.5,.335,.012],[x+.091*Math.sin(a),.5+.091*Math.cos(a),.336,.006]],4);
  }
  metal.oval(bright,x,.496,.341,.044,.041,.021,8,4);
}

export function plates(rig,base,trim,w=.276) {
  for (const {s,arm} of rig.pair) {
    const m=rig.paint(arm).metal;
    for(let k=0;k<3;k++){
      const y=-.264+.113*k, r=w*(.867+.085*k);
      const c=shade(base,.724+.16*k);
      m.stack(c,[[y,r,.89*r,0,0,black],[y+.021,r*1.035,r,0,0,trim],
        [y+.046,r,r],[y+.152,.81*r,.82*r,0,0,shade(c,1.47)],
        [y+.216,.392*r,.396*r,0,0,shade(c,1.96)]],11,
        {warp(p,a){p[1]+=.051*s*Math.sin(a)+.032*Math.cos(a*3);}});
      for(const sign of sides)m.oval(gilt,s*.544*r,y+.067,sign*r*.844,.018,.018,.018,5,3);
    }
  }
}

export function portrait(rig,{elder=false,rogue=false,covered=false}={}) {
  const hair=elder?0xb9b0a0:rogue?0x161423:0x291e1f;
  const lit=elder?0xe2d8c2:rogue?0x302941:0x473228;
  rig.head.scale.setScalar(elder?.97:.919);
  rig.head.scale.y*=rogue?1.039:1.081;
  face(rig,{skin:elder?0xd78f6d:skin,brow:hair,iris:elder?0x80c5cd:0x87672e,
    age:elder?1.2:.25,square:elder?.973:rogue?.333:.643,
    arch:rogue?.13:.057,smile:rogue?.026:-.006,
    nose:1.15,bridge:1.12});
  const {cloth,metal}=rig.paint(rig.head);
  // Broken curls around a warm-lit parting. Leave the cheekbones and
  // forehead clear enough for the expression to survive a high camera.
  if (!covered) cloth.oval(hair,0,.131,-.081,.277,.225,.243,13,7);
  for(let i=0;i<18;i++) {
    const a=i*TAU/18+.09, x=Math.sin(a),z=Math.cos(a);
    const side=a<Math.PI?-1:1;
    const end=z>.53?(elder?.136:.086):-.184-(i%3)*.042;
    if (covered && z<.474) continue;
    lock(cloth,i%4===0?lit:hair,[
      [.09*x,.318,.071*z-.059,.052],
      [.197*x,.292+.036*Math.cos(3*a),.209*z-.059,covered?.052:.091],
      [.249*x,.184,.283*z-.074,.073,.058,i%3===0?lit:hair],
      [.263*x+side*.042,.082+.64*end,.279*z-.044,.04],
      [.237*x+.058*side,end,.272*z-.021,.007],
    ]);
  }
  if (!elder) {
    // Loose strands break up the line of the forehead. Nix wears his
    // hair brushed back on the side with the gold ring and old scar.
    for (let i=0;i<6;i++) {
      const x=i*.051-.139, y=.051*Math.sin(i*1.81), drift=rogue?.053:-.031;
      lock(cloth,i%3?hair:lit,[[x,.264,.086,.034],
        [x-.044,.212,.168,.044,.056],[x+.009,.186+y,.221,.034],
        [x+drift,.142+y,.235,.021],[x+drift*.67,.083+y,.254,.012],
        [x+drift*.26,.049+y,.243,.003]]);
    }
  }
  if (rogue) {
    metal.tube(gilt,Array.from({length:15},(_,i)=>[
      .277+.049*Math.cos(i*TAU/14),-.111+.072*Math.sin(i*TAU/14),.092,.013]),5);
    cloth.tube(0x853d37,[[.114,.146,.206,.004],[.141,.089,.209,.009],[.147,.068,.208,.006]],4);
    return;
  }
  for(const s of sides) {
    for(let i=0;i<4;i++) {
      const d=i/4;
      const x=s*(.23-.181*d), z=.104+.139*d;
      lock(cloth,hair,[[x,-.032-.163*d,z,.029],
        [x*.94,-.133-.053*d,z+.016,.031,.026,i===2?lit:hair],
        [x*.77,elder?-.304:-.221,z+.044,elder?.104:.029],
        [x*.546,elder?-.426-.095*d:-.253,z+.048,.008]]);
    }
    lock(cloth,hair,[[0,-.117,.243,.017],[s*.063,-.12,.231,.032],[s*.146,-.156,.194,.015]]);
  }
  if(elder){
    cloth.oval(hair,0,-.237,.176,.186,.157,.117,11,7);
    for(const s of sides) {
      for(let i=0;i<6;i++){
        const x=(.04+i*.033)*s, end=i*.021;
        lock(cloth,i%2?lit:hair,[[x,-.177,.197,.065],[x*1.15,-.255,.261,.067,.082],
          [x*.91,-.398+end,.332,.055,.048,lit],[x*.54,-.481+end,.311,.009]]);
        lock(cloth,i%2?hair:lit,[[s*.192,.101,-.056,.083],[s*(.253-.026*i),.049,-.179,.096],
          [s*(.293-.04*i),-.109,-.293,.103,.093,hair],[s*(.337-.059*i),-.373,-.34,.019]]);
      }
      const x=s*.111;
      const braid=joint(rig.head,'beard-braid',x,-.324,.256);
      const tuft=rig.paint(braid);
      for(let i=0;i<5;i++) {
        tuft.cloth.oval(i%2?lit:hair,s*.027*(i%2),-.051*i,.024*i,.072,.064,.071,7,4);
      }
      tuft.metal.stack(gilt,[[-.206,.051],[-.183,.084],[-.144,.082]],7,
        {warp(p){p[2]+=.08;}});
      rig.before.push(q=>braid.rotation.x=-.182-.177*q.step-.249*q.hurt+.051*q.breath);
    }
  }
}
