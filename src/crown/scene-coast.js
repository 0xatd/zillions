import * as T from 'three';
import { Stonework, oak, ash, brass, gold, glass } from '../briarford-heraldry.js';
import { sides, TAU } from '../captains/sculpt.js';
import { palms, hull } from './film-ship.js';
import { fireside, spring, plots } from './settlement.js';

const black=0x0c1029,oil=0x192044,sheen=0x445478,jade=0x00806c,leaf=0x9ac839;
const berry=0xbc1948,cream=0xffe187;
export const coastPalette={haze:0x398580,sky:0xcffbe8,sun:0xffe79c,accent:0xff8833};

export function monolith(a,x,z,h,w) {
  a.drum(x,z,[[-.2,w*1.2,black],[.42,w*1.2,sheen],[.6,w,oil],[h*.7,w*.81,black],
    [h*.82,w*.88,sheen],[h*.84,w*.93,jade],[h*.88,w*.93,oil],[h,w*.75,black]],4);
  for(const s of sides)a.block(jade,x+s*w*.46,.72,z+w*.95,w*.14,h*.43,.083);
}

// Eyne's foundations are cut from a single dark mineral. The slick blue
// edges and gold slit pupils read even with the camera high overhead.
export function frog() {
  const a=new Stonework();
  for(let i=0;i<3;i++)a.block(i===1?sheen:black,0,i*.42,0,10-i,.43,6-i*.42,0,.11);
  a.oval(black,0,3.5,-.68,3.8,2.84,2.62,12);
  a.oval(oil,0,3.18,.5,2.8,1.88,2.16,12);
  a.stack(black,[[4,2.42,2.35,.23],[4.69,3.6,2.92,.54,0,sheen],[4.87,3.86,3.12,.51],
    [5.04,3.92,3.13,.51,0,jade],[5.24,3.86,3.15,.51,0,oil],[6.49,2.86,2.43,.36],
    [6.92,1.74,1.68,.12,0,sheen]],14);
  for(const s of sides) {
    a.oval(oil,s*3.29,2.53,-.96,1.6,1.56,1.99);
    a.oval(black,s*2.53,6.28,1,1.47,1.46,1.36);
    a.oval(sheen,s*2.54,6.39,1.4,1.37,1.26,1.33);
    a.oval(black,s*2.53,6.52,1.87,1.35,1.04,1.17);
    a.oval(glass,s*2.54,6.61,2.3,1.08,.75,.91,10);
    a.oval(black,s*2.54,6.69,3.14,.68,.18,.16);
    a.oval(black,s*.63,5.68,3.16,.22,.22,.28);
    a.tube(oil,[[s*2.76,4.42,1,.79],[s*3.42,2.64,1.26,.68],[s*2.53,1.47,2.34,.53]]);
    for(let i=-1;i<=1;i++) {
      const x=s*(2.57+.66*i);
      a.tube(black,[[s*2.59,1.5,2.32,.32],[x,1.38,2.99,.184],[x,1.14,3.58,.28]]);
      a.oval(sheen,x,1.12,3.59,.34,.21,.31);
    }
    for(let i=0;i<4;i++)a.oval(i%2?brass:gold,s*(.32+i*.49),3.04+i*.25,2.77-.19*i,.31,.32,.3);
  }
  a.oval(jade,0,2.43,2.85,.63,.82,.42,6,3);
  return a.finish('The black frog');
}

function fan(a,x,z,size,flower) {
  for(let i=0;i<7;i++) {
    const t=i*2.4+x;
    const c=flower&&i<3?berry:i%2?0x066753:0x237f37;
    const p=(r,h,w)=>[x+size*(r*Math.cos(t)+w*Math.sin(t)),size*h,z+size*(r*Math.sin(t)-w*Math.cos(t))];
    a.facet(c,[p(0,-.05,0),p(.41,.55,.24),p(.87,.66+.28*Math.cos(i),0),p(.41,.55,-.24)],
      p(.44,.66,0).concat(flower&&i<3?0xff9f31:leaf));
  }
}

export function shelter(key) {
  const a=new Stonework();
  a.drum(0,0,[[0,2.1,oak],[.37,1.94,ash],[.52,1.96,brass]],6);
  if(key==='well') {
    a.drum(0,0,[[.53,1.43,oil],[1.14,1.64,sheen],[1.22,1.72,brass],[1.34,1.71,gold],
      [1.36,1.41,cream],[1.31,1.33,oil],[1.28,1.27,0x008cab],
      [1.29,.88,0x24d5ca],[1.30,.41,0x7cfce4]],16);
    for(let i=0;i<8;i++) {
      const t=i*TAU/8,x=Math.sin(t),z=Math.cos(t);
      a.tube(brass,[[x*1.49,.5,z*1.49,.1],[x*1.66,1.21,z*1.66,.13]]);
      a.oval(i%2?oak:gold,x*1.56,1.38,z*1.56,.14,.12,.14);
    }
  } else if(key==='stone')monolith(a,0,0,4,1.38);
  else {
    const high=key==='beacon'?3.7:key==='net'?1.65:2.36;
    for(const s of sides)for(const t of sides)a.block(oak,s*1.27,.51,t, .28,high,.28);
    a.block(ash,0,high-.51,0,3.28,.66,2.58);
    a.drum(0,0,[[high,2.17,brass],[high+.21,2.26,cream],[high+.36,2.23,key==='balm'?berry:jade],
      [high+1.32,1,0x102454],[high+1.6,.37,gold]],6);
    // Raised corner ribs and bronze pendants catch the rim light from above.
    for(let i=0;i<6;i++) {
      const dx=Math.sin((i+.5)*TAU/6),dz=Math.cos((i+.5)*TAU/6);
      a.tube(gold,[[.18*dx,high+1.66,.18*dz,.12],[dx,high+1.48,dz,.096],
        [dx*1.96,high+.74,dz*1.96,.094],[dx*2.71,high+.66,dz*2.71,.142],
        [dx*2.82,high+.99,dz*2.82,.02]]);
      a.oval(glass,dx*2.48,high+.05,dz*2.48,.16,.27,.16);
    }
    for(const s of sides) {
      a.block(brass,s*1.28,.66,1,.41,.24,.41);
      a.block(cream,s*1.17,.53,0,.09,high-.6,1.75);
    }
    if(key==='balm') {
      a.block(cream,0,1.37,1.36,1.15,.35,.2);
      a.block(cream,0,1,1.37,.35,1.18,.22);
    }
    if(key==='net')for(let i=-2;i<=2;i++)a.tube(ash,[[i*.8,0,1.71,.31],[i*.83,2.1,2,.03]]);
    if(key==='beacon')a.oval(glass,0,high+1.93,0,.48,.79,.48);
    if(key==='stairs')for(let i=0;i<6;i++)a.block(ash,-1.7+i*.5,.42+i*.28,1.37,.59,.24,1.11);
  }
  return a.finish(key);
}

// The center of the carved medallion in shore.webp is at (50%,72.4%).
// Anchor the art to the playable fire, with the moss edge behind the palms.
// The low-poly bank below still reaches the surf if the texture is missing.
function courtyard(world,image) {
  const texture=new T.Texture(image);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  const depth=55;
  const floor=new T.Mesh(new T.PlaneGeometry(56,depth),new T.MeshLambertMaterial({map:texture}));
  floor.name='Eyne causeway';
  floor.receiveShadow=true;
  floor.rotation.x=-Math.PI/2;
  floor.position.set(fireside.x,-.022,fireside.z-depth*.224);
  world.add(floor);
}

function ground(world,g,shore) {
  if (shore) courtyard(world,shore);
  const a=new Stonework();
  const sand=[0xae7045,0xba7546,0xd19953,0xe5af5b],moss=[0x276652,0x2d7956,0x287256,0x39894e];
  const rows=[];
  for(let j=0;j<=31;j++) {
    const row=[];
    for(let i=0;i<=36;i++) {
      const x=4+i*2+.54*Math.cos(i*j+1),z=j===31?58.1:-4+j*2+.51*Math.sin(i*4+j);
      const trail=Math.min(Math.abs(x-40-3*Math.cos(z*.23)),Math.abs(z-41+2*Math.sin(x*.24)));
      const pick=trail<4 || z>48+2*Math.sin(x*.31)?sand:moss;
      row.push([x,-.077+.046*Math.sin(i*45+j),z,pick[(i*71+j*27+i*j)%4]]);
    }
    rows.push(row);
  }
  a.patch(sand[0],rows);
  a.block(0x177489,40,-1.21,68,130,1,23);
  a.block(sand[1],40,-1,54,82,.86,8);
  for(let i=1;i<=74;i++) {
    const x=i%2?12+2*Math.sin(i*24):68+2*Math.cos(i*17),z=(i*.52%1)*58;
    if(i<34)palms(a,x,z,5+2*Math.sin(i*5),x>40?.24:-.25);
    fan(a,x,z,2.3,i%3===0);
    a.oval(0x154344,x,-.07,z,2.8,1.62,2.1);
    if(i%2===0)palms(a,3+i,3+3*Math.sin(i),7+2*Math.cos(i),.16);
  }
  for(let i=0;i<16;i++)monolith(a,10+i*4,2-i%5,5+8*Math.abs(Math.sin(i*47)),1.8);
  for(const [x,z,w] of [[23,32,1.85],[53,29,2.1],[31,17,1.56],[61,16,2.1]]) {
    monolith(a,x,z,4.2,w);
    fan(a,x-w,z+w,1.74,true);
    palms(a,x+.84,z-.73,5.31,.37);
  }
  for(const b of g.brush)for(let i=0;i<11;i++)fan(a,b.x+2*Math.sin(i*2.4),b.z+2*Math.cos(i*2.4),1.27,false);
  for(let i=0;i<223;i++) {
    const x=40+25*Math.cos(i*37),z=32+23*Math.sin(i*33);
    if(Math.abs(x-40)<6 || Math.abs(z-42)<5)continue;
    if(i%4===0)fan(a,x,z,.54+i%7*.094,i%3===0);
    else a.oval(i%2?0x377255:0x796045,x,0,z,.37,.136,.25,6,3);
  }
  a.drum(spring.x,spring.z,[[-.2,2.72,oil],[.2,2.5,sheen],[.22,2.24,0x09537e],
    [.23,1.96,0x00c4cc],[.24,1.49,0x1bdae7],[.25,.95,0x0687b7],[.26,.41,0x054587]],20);
  for(let i=0;i<12;i++) {
    const x=Math.cos(i*TAU/12),z=Math.sin(i*TAU/12);
    const h=.34+.12*Math.sin(i*13);
    a.oval(i%2?oil:sheen,spring.x+x*2.49,.19,spring.z+z*2.49,.55,h,.5);
    if(i%3===0)fan(a,spring.x+x*2.68,spring.z+z*2.68,1.19,i%2===0);
    a.oval(oil,40+x*1.33,.13,43+z*1.33,.4,.35,.38);
    a.tube(oak,[[40+x,.22,43+z,.25],[40,1.28,43,.14]]);
  }
  for(let i=0;i<230;i++) {
    const z=10+(i*13.45)%47,x=16+(i*7.31)%48;
    const trail=Math.min(Math.abs(x-40-3*Math.cos(z*.23)),Math.abs(z-41+2*Math.sin(x*.24)));
    if((trail<3.2 || z>50) && !shore) {
      a.oval(i%2?0xbe894e:0xe1a966,x,-.014,z,.52+.19*Math.cos(i),.055,.33,6,3);
    } else if(trail>=3.2 && z<=50)fan(a,x,z,.28+.168*Math.cos(i*71),i%8===0);
  }
  a.oval(glass,40,.53,43,.86,.56,.86);
  world.add(a.finish('The copper coast'));
}

export function coastScene(world,g,lights,sun,paint={}) {
  const place=(node,x,z,y=0)=>{
    node.position.set(x,y,z);
    world.add(node);
    return node;
  };
  ground(world,g,paint.shore);
  place(frog(),40,10.73);
  const wreck=place(hull(),23,60,-.14);
  wreck.rotation.set(.34,.15,-.18);
  wreck.scale.setScalar(1.87);
  lights.push({...fireside,y:1.26,size:1.01});
  const piles=g.coast.piles.map(({x,z})=>{
    const a=new Stonework();
    for(const [y,d] of [[.33,.33],[.33,-.33],[.9,0]]) {
      a.tube(oak,[[-1.3,y,d,.36],[1.3,y,d,.36]],8);
      for(const s of sides)a.oval(cream,1.31*s,y,d,.06,.3,.3);
    }
    for(const s of sides)a.block(gold,s*.72,0,0,.17,1.24,1.48);
    return place(a.finish('Driftwood'),x,z);
  });
  const keys=[...g.mission.houses,g.mission.job].slice(0,3);
  const homes=keys.map((key,i)=>place(shelter(key),...plots[i]));
  const foam=new Stonework();
  for(let i=0;i<39;i++)foam.oval(i%3?0x9bffec:0x4fcacf,i*2,-.12,.33*Math.sin(i*47),1.46,.16,.49);
  const wave=place(foam.finish('Tide'),0,58.5);
  return {buildings:[],update(state,dt,t) {
    const c=state.coast;
    wave.position.z=58.54+.45*Math.sin(t*1.58);
    sun.intensity=c.storm?.79:2.11;
    sun.color.setHex(c.storm?0x839fff:coastPalette.sun);
    for(const pile of piles)pile.visible=c.wood<state.total && c.piles.some(p=>p.x===pile.position.x && p.z===pile.position.z);
    for(const [i,home] of homes.entries()) {
      const up=i<state.mission.houses.length || c.built;
      home.visible=up || c.work>0;
      home.scale.y=up?1:Math.max(.04,c.work);
    }
  }};
}
