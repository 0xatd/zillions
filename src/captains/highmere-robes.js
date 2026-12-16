import {fabricJoint, joint, shade, sides, TAU, blend} from './sculpt.js';
import {figure, ease} from './rig.js';
import {gloves, sleeves, tunic} from './tailor.js';
import {amber, gold, light, ruby, jewel, greaves} from './highmere-regalia.js';

export const black=0x101625, iron=0x344452, pewter=0x8295a1, gild=0xc28843, gilt=0xf1c778;
export const hide=0x552f20, bright=0xffebaf;

export function dress(key,{foe=false,heavy=false,shirt=iron,hem=black,bracer=hide,trim=gild,scale=1.23,width=heavy?1.247:1}={}) {
  const rig=figure(key,foe,{
    scale,hip:1.016,stance:heavy?.243:.205,span:.298*width,
    shoulder:.522,neck:.899,upper:.403,fore:.415,step:.484,thigh:.465,shin:.447,
  });
  rig.head.position.z=.071;
  greaves(rig,heavy?iron:key==='danny'?0x331b50:0x57253a,trim,heavy?1.207:1);
  sleeves(rig,{shirt:heavy?black:0x453635,bracer,trim,width,armor:heavy});
  gloves(rig,{palm:heavy?iron:0x583725,fingers:heavy?pewter:0x682737,cuff:trim,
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
  const n=16;
  const row=(t,band)=>Array.from({length:n+1},(_,i)=>{
    const k=i/n,u=k*2-1,a=u*1.23;
    const w=(.635+.365*Math.sin(t*1.71))*width;
    const crease=Math.cos(k*23.77+.57*t)*.87+.13*Math.sin(k*41);
    const ripple=crease*(.071+.043*t);
    const tear=i%4===0?.172:i%2===0?-.047:.017;
    const notch=(i===n/2?split:tear+.032*Math.cos(6*k))*t**4;
    const color=band || blend(shadow,fabric,.56+.357*crease+.083*Math.cos(i*3.1416));
    return [w*Math.sin(a)+wind*t*t+ripple*u*.315,-t*length+notch+.129*Math.abs(u)*t,
      -.12-.249*t-.163*t*t+.297*(1-Math.cos(a))+ripple,color];
  });
  cloth.patch(fabric,[row(0),row(.269),row(.543),row(.782),row(.875),row(.916,edge),
    row(.967,edge),row(1,shadow)],{flat:true});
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

export function rubyPlate(rig,s,heater=false) {
  const red=0xc30336;
  const plate=joint(rig.body,'ruby-pauldron',s*.518,.536,.016,0,0,-s*.264);
  // A shallower guard on the shield side lets the heater slide up
  // over his shoulder on the run without catching the ruby.
  if(heater)plate.scale.set(.934,1,.704);
  rig.before.push(({down})=>plate.position.z=(heater?-.046:.016)+.068*ease(.49,.81,down));
  const {metal:m}=rig.paint(plate);
  m.stack(red,[[-.299,.374,.349,0,0,0x511332],[-.27,.461,.404,0,0,amber],
    [-.167,.471,.418,0,0,gold],[-.122,.443,.401,0,0,light],
    [-.081,.392,.371],[.162,.39,.364,0,0,0xea122a],[.253,.341,.306,0,0,amber],
    [.287,.302,.268,0,0,gold],[.328,.211,.192,0,0,0xee1442],[.364,.094,.078]],10,
    {flat:true,warp(p,a,i){p[1]+=.075*Math.cos(a*3)*(i<3?1:-1);}});
  for (const dir of sides) {
    const pin=joint(plate,'ruby',s*.187,.128,dir*.312,-.42,(dir<0?Math.PI:0)+dir*s*.419);
    const finish=rig.paint(pin);
    const rim=finish.metal;
    rim.facet(amber,[[0,.279,-.054],[.248,0,-.083],[0,-.304,-.045],[-.248,0,-.071]],
      [0,0,.061,light]);
    jewel(finish,ruby,.147,.062,4);
  }
}

export function orchidPlate(rig,s) {
  const plate=joint(rig.body,'orchid-pauldron',s*.417,.523,.016,0,0,-s*.23);
  const m=rig.paint(plate).metal;
  m.stack(0x493775,[[-.208,.273,.229,0,0,0x1e1434],[-.17,.299,.262,0,0,0x8e79b6],
    [-.082,.341,.332,0,0,0x41305f],[.057,.381,.271,0,0,0x9988b8],
    [.1,.371,.251,0,0,0xc3b6ec],[.142,.217,.179,0,0,0x493275]],8,
    {flat:true,warp(p,a,i){p[1]+=s*Math.sin(a)*(i>2?.111:-.044);}});
  for (const dir of sides) {
    m.facet(0x574988,[[s*.091,-.07,dir*.242],[s*.25,.108,dir*.149],
      [s*.447,.379,dir*.288],[s*.198,.048,dir*.291]],[s*.292,.102,dir*.292,0xe3d7ff]);
  }
}
