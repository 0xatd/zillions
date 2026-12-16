import * as THREE from 'three';
import { surface, glaze, avenue, wetStone } from './scene-env-paint.js';
import { riverbanks } from './scene-water.js';
import { Masonry } from '../briarford-stone.js';
import { TAU, shade } from '../captains/sculpt.js';

// Cosmetic noise belongs to the field, not the battle's random stream.
export function randomPaint(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const seasons = {
  city:   { turf:'#43535b', road:'#846c5c', paving:'#565771', leaf:0x69ad2f, haze:0x37364f, sun:0xe1deef, sky:0xb6d2ff, fire:true, rain:true },
  wood:   { turf:'#426852', road:'#a4835f', paving:'#69655e', leaf:0x95be56, haze:0x28545a, sun:0xffe9a5, sky:0xb8e4ff },
  market: { turf:'#886948', road:'#c69e72', paving:'#a38975', leaf:0xbd7338, haze:0x664955, sun:0xffdfac, sky:0xcfe4fb },
  vale:   { turf:'#557450', road:'#ac9067', paving:'#776e70', leaf:0xd6a043, haze:0x586882, sun:0xfff1bf, sky:0xc6e2ff },
  ash:    { turf:'#644546', road:'#9d7057', paving:'#66555c', leaf:0xbf5632, haze:0x612f45, sun:0xffb383, sky:0xcfceff, fire:true },
  dawn:   { turf:'#717257', road:'#c6a575', paving:'#97878a', leaf:0xf5bb52, haze:0x856270, sun:0xffdeab, sky:0xffe4ee },
};

// A chapter has its own weather and landmarks within the act palette.
// Ford depths are cosmetic: the flooded shallows are open to every unit.
const chapters={
  1: {ford:[16,6.46]},
  2: {rain:false,fire:false,turf:'#4e686e',sun:0xa8bfd5,sky:0xcce6ff,ford:[28,11]},
  3: {rain:false,fire:false,turf:'#756953',sun:0xffc185,sky:0xc6d5ea,ford:[23,14]},
  4: {rain:false,fire:false,turf:'#476466',sun:0xffe6c6,sky:0xaddafe,ford:[25,14],standard:'wheel'},
  5: {rain:false,sun:0xffbb8c,ford:[27,7],lot:'belfry'},
  7: {turf:'#517858',lot:'birch'},
  8: {turf:'#274a47',road:'#707157',sun:0x92c7ff,sky:0xa3bafa,standard:'lantern'},
  9: {turf:'#344946',road:'#79654e',sun:0xbab7e3,sky:0x9facdd,lot:'orchard',leaf:0xd9a626},
  10:{turf:'#788054',sun:0xffd18a,lot:'orchard',leaf:0xdeaf36},
  11:{road:'#dcc6a0',ford:[30,7]},
  12:{ford:[31,14],standard:'scales'},
  13:{ford:[27,7],turf:'#836256',sun:0xebbb9b},
  14:{turf:'#554448',road:'#86634c',paving:'#65515b',sun:0xffba79,sky:0x9c91b5,lot:'belfry'},
  15:{fire:true,turf:'#5b474d',sun:0xf3936b,sky:0x9996c8,lot:'archive'},
  16:{ford:[31,8]},
  18:{sun:0xffbc7e,turf:'#726e48'},
  19:{rain:true,arena:true,turf:'#45615f',road:'#79706b',sky:0xabb4e9,sun:0xbdd2f9},
  20:{sun:0xffcc7d,paving:'#cfb891'},
  21:{ford:[28,14],leaf:0x77a485,lot:'city',fire:false,turf:'#425766',road:'#82786a',paving:'#726a73',sun:0xffcca4},
  22:{ford:[28,21],leaf:0x67949e,lot:'city',fire:false,turf:'#364f58',road:'#6c6769',sun:0xafd8ea},
  23:{lot:'belfry',leaf:0x5aa49a,fire:false,standard:'bell',turf:'#37465d',road:'#506777',sky:0x71b9de,sun:0x80c7f3},
  24:{arena:true,lot:'belfry',fire:false,turf:'#32374e',leaf:0x78a0ad,road:'#526377',paving:'#3a3b59',sun:0xa6b1db,sky:0xa4dcff},
  25:{ford:[32,10],leaf:0x6e9f84,turf:'#534d5e',road:'#87777a',lot:'city',fire:false,sun:0xedbc99},
  26:{ford:[28,10]},
  27:{lot:'scaffold'},
  28:{ford:[30,7]},
  29:{arena:true,ford:[17,25],turf:'#54666d',road:'#93877d',sky:0xb1cce7,sun:0xe9d5b7},
  30:{lot:'city',ford:[23,9],sun:0xefcca0},
};

export function seasonFor(mission) {
  return {...(seasons[mission.biome] || seasons.city),...chapters[mission.id]};
}

function paving(ctx, rand, x, z, width, depth, height) {
  ctx.fillStyle = '#1a18294c';
  ctx.fillRect(x,z,width,depth);
  for (let row=0; row*height<depth; row++) {
    const step = 1.67*height;
    const y = z + row*height;
    for (let i=row%2 ? -.5 : 0; i*step<width; i++) {
      const left = x+Math.max(0,i*step);
      const w = Math.min(x+width,left + step*(i<0 ? .5 : 1))-left;
      ctx.fillStyle = rand()>.12 ? 'rgba(255,233,185,'+(.07+rand()*.15)+')' : '#1b1a2436';
      ctx.fillRect(left+.023,y+.017,w-.042,height-.05);
      ctx.fillStyle = '#fff1c929';
      ctx.fillRect(left+.023,y+.017,w*.86,.04);
    }
  }
}

// The eight swept rays repeat the gold sun over the River Gate. Burnish
// only one edge so the inlay sits beneath movement and ability circles.
function plaza(ctx,x,z,r) {
  ctx.save();
  ctx.translate(x,z);
  ctx.scale(r,r);
  for(const [radius,w,fill,stroke] of [
    [1,.051,'#18235182','#271f43a6'],[.967,.027,'#0d667e4f','#ffc65fad'],
    [.851,.036,'#4f2a4554','#8d6235be'],[.807,.016,'#4c445452','#f8d374b0'],
    [.296,.044,'#0d606bb7','#ffca69ad'],[.211,.014,'#045a6958','#362542d4'],
  ]) {
    ctx.beginPath();
    ctx.arc(0,0,radius,0,TAU);
    ctx.fillStyle=fill;
    ctx.fill();
    ctx.lineWidth=w;
    ctx.strokeStyle=stroke;
    ctx.stroke();
  }
  for(let i=0;i<8;i++) {
    const tip=i%2?.632:.767;
    ctx.beginPath();
    ctx.moveTo(-.101,.312);
    ctx.lineTo(.043,.573);
    ctx.lineTo(.195,tip);
    ctx.lineTo(.116,.329);
    ctx.closePath();
    ctx.fillStyle='#e69832b3';
    ctx.fill();
    ctx.strokeStyle='#5d2642ac';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-.101,.312);
    ctx.lineTo(.041,.58);
    ctx.lineTo(.195,tip);
    ctx.lineTo(.009,.335);
    ctx.closePath();
    ctx.fillStyle='#ffe896a1';
    ctx.fill();
    ctx.fillRect(-.032,.88,.064,.067);
    ctx.rotate(TAU/8);
  }
  ctx.restore();
}

function landscape(g,p,rand,paint) {
  // Paint lanes at world scale once per mission. Fine scuffs and seams
  // mipmap with the paving, without coplanar meshes or texture requests.
  const canvas = document.createElement('canvas');
  const scale = paint.moss||paint.road ? 34:26;
  canvas.width=80*scale;
  canvas.height=64*scale;
  const ctx = canvas.getContext('2d',{alpha:false});
  ctx.scale(scale,scale);
  const moss=surface(ctx,paint.moss,12.8,17);
  const cobble=surface(ctx,paint.road,13.5,-4);
  const city=surface(ctx,paint.road,11.5,10);
  const strokes=randomPaint(g.mission.id*28511);
  const wash = (x,z,r,c) => {
    const gradient = ctx.createRadialGradient(x,z,0,x,z,r);
    gradient.addColorStop(0,c);
    gradient.addColorStop(1,c.slice(0,7)+'00');
    ctx.fillStyle=gradient;
    ctx.fillRect(x-r,z-r,2*r,2*r);
  };
  ctx.fillStyle=p.turf;
  ctx.fillRect(0,0,80,64);
  if(moss)glaze(ctx,moss,.91);
  for(let i=0;i<420;i++) {
    wash(rand()*80,rand()*64,.7+rand()*5.5,rand()<.5?'#221b387a':'#c2ab6638');
  }
  const hold = g.mission.kind==='hold';
  const siege = g.mission.kind==='siege';
  const wall = g.wallZ ?? (hold?38:20);
  const bend = (z,i) => {
    const approach=p.ford?Math.min(1,Math.max(0,Math.abs(z-p.ford[0])-p.ford[1]/2)*.19):1;
    return Math.sin(z*.247+i*.61)*Math.sin(z*.11+i)*(hold||siege?1.2:2.54)*approach;
  };
  const road = (x,i) => {
    if(cobble) {
      avenue(ctx,cobble,x,z=>bend(z,i),strokes);
      return;
    }
    ctx.beginPath();
    for(let z=-1;z<=65;z+=.4)ctx.lineTo(x+bend(z,i),z);
    for(const [w,c] of [[6.6,'#30212716'],[6,'#321a2133'],[5.38,p.road+'44'],[4.82,p.road+'94'],[3.95,p.road+'a2']]) {
      ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
    }
    for(const side of [-1,1]) {
      for(let j=0;j<540;j++) {
        const z=rand()*64;
        const d=rand()-.5;
        ctx.fillStyle = rand()<.55?'#30203227':'#ebce851c';
        ctx.fillRect(x+bend(z,i)+side*(1.12+2.2*d*d*d),z,.06+rand()*.19,rand()*.83);
      }
      for(let j=0;j<275;j++) {
        const z=rand()*64;
        ctx.fillStyle = rand()<.55?'#241e3039':'#f1d18124';
        ctx.fillRect(x+bend(z,i)+side*(2.41+rand()*1.24),z,.03+rand()*.36,.04+rand()*.4);
      }
    }
  };
  g.lanes.forEach(road);
  // The wagon leaves two wheel tracks between beacons. A new segment
  // connects each pair of lanes, including when the order is reversed.
  if(g.route?.length) {
    for(const dx of [-.746,.746]) {
      ctx.beginPath();
      ctx.moveTo(40+dx,45);
      for(const point of g.route)ctx.lineTo(point.x+dx,point.z);
      for(const [w,c] of [[2.36,'#bca58236'],[.22,'#211d2451'],[.046,'#e7c4876a']]) {
        ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();
      }
    }
    for(const point of g.route)plaza(ctx,point.x,point.z,1.61);
  }
  const square = (x,z,w,d) => {
    ctx.fillStyle=p.paving;ctx.fillRect(x,z,w,d);
    if(city)glaze(ctx,city,.88,x,z,w,d);
    else paving(ctx,rand,x,z,w,d,.53);
  };
  if (hold||siege) {
    square(0,hold?wall:0,80,hold?64-wall:wall);
    for (const lane of g.lanes) {
      const z=hold?wall-5:wall+5;
      wash(lane,z,6,p.road+(cobble?'68':'fc'));
      ctx.save();
      if(cobble)ctx.globalAlpha=.66;
      plaza(ctx,lane,z,3.05);
      ctx.fillStyle='#b6996e38';ctx.fillRect(lane-2.3,hold?wall:0,4.6,hold?64-wall:wall);
      for(const x of [lane-2.26,lane+2.16]) {
        ctx.fillStyle='#26182e70';ctx.fillRect(x-.15,hold?wall:0,.38,hold?64-wall:wall);
        ctx.fillStyle='#efc07387';ctx.fillRect(x,hold?wall:0,.095,hold?64-wall:wall);
      }
      ctx.restore();
    }
    plaza(ctx,g.lanes[1],hold?wall+5.6:wall-5.6,4.1);
  } else {
    if(p.arena) {
      wash(40,14,15,p.paving+'ff');
      plaza(ctx,40,14,10.8);
      plaza(ctx,40,14,4.84);
    }
    if(g.mission.id===14||g.mission.id===23) {
      square(0,0,80,64);
      for(const x of g.lanes) {
        ctx.fillStyle='#0c283f40';
        ctx.fillRect(x-2.6,0,5.2,64);
        ctx.fillStyle='#dfb65d83';
        ctx.fillRect(x-2.57,0,.094,64);
        ctx.fillRect(x+2.54,0,.094,64);
      }
    } else if(g.mission.biome==='market') {
      square(0,20,80,4); square(0,39,80,4);
    }
    for (const item of g.structures) {
      if (item.kind==='post') {
        wash(item.x,item.z,item.r+2.8,p.road+'ff');
        plaza(ctx,item.x,item.z,item.r);
      } else if(item.kind==='keep') {
        square(item.x-item.w*.8,item.z-item.d*.8,item.w*1.6,item.d*1.6);
      }
    }
  }
  if(city) {
    for(let i=0;i<175;i++) {
      wash(strokes()*80,strokes()*64,1+strokes()*5,i%3?'#0b2b354d':'#db9a492d');
    }
  }
  for (let i=0;i<(city?290:15400);i++) {
    const x=rand()*80, z=rand()*64;
    ctx.fillStyle=rand()>.51?'#2219282c':'#f0d58020';
    ctx.fillRect(x,z,.04+rand()**3*.42,.035+rand()**3*.2);
  }
  for (const bush of g.brush) {
    wash(bush.x,bush.z,bush.r*1.38,'#0c3532ed');
    for(let j=0;j<31;j++) {
      const t=j*TAU/31,r=bush.r*(.68+.266*strokes());
      wash(bush.x+r*Math.sin(t),bush.z+r*Math.cos(t),.65+strokes(),j%3?'#092722ab':'#7bb94240');
    }
  }
  for (const s of g.structures) {
    if (s.kind==='wall') {
      for(let j=0;j<8;j++) {
        const pad=.26*j;
        ctx.fillStyle='#13152921';
        ctx.fillRect(s.x-s.w/2-.09,s.z-1.18-pad,s.w+.18,2.36+pad*2);
      }
    }
    else {
      wash(s.x,s.z,Math.max(s.w,s.d)*1.1,'#171421d9');
      if(s.kind==='house' || s.kind==='tower') {
        for(let i=0;i<21;i++) {
          const r=rand()*1.87 + Math.min(s.d,s.w)*.5, a=rand()*TAU;
          ctx.fillStyle=rand()>.43?'#1e193754':'#efd69140';
          ctx.fillRect(s.x+Math.cos(a)*r,s.z+Math.sin(a)*r,.094+rand()*.325,.057+rand()*.173);
        }
      }
    }
  }
  if (p.fire) {
    for(let i=0;i<24;i++) {
      const z=rand()*64,x=rand()*80;
      wash(x,z,1.2+rand()*1.4,'#1b1928cc');
      wash(x,z,.4+rand()*.5,'#241725d4');
    }
  }
  // Break the dry track into trodden edges, rubble, rain channels and
  // patches of reflected fire interrupted by individual pavement slabs.
  for(const [i,x] of g.lanes.entries()) {
    for(let j=0;j<104;j++) {
      const z=rand()*64;
      if ((hold&&z>wall)||(siege&&z<wall)) continue;
      const u=x+bend(z,i)+(rand()>.5?-1:1)*(1.92+rand()*1.6);
      const w=.05+.36*rand(), h=(.18+rand()*.6)*w;
      ctx.fillStyle='#19162138';
      ctx.fillRect(u,z,w,h);
      ctx.fillStyle='#fae4bb44';
      ctx.fillRect(u,z-.037,w*.87,h*.51);
    }
  }
  if(p.rain) {
    for(let i=0;i<87;i++) {
      wetStone(ctx,strokes,80*strokes(),64*strokes(),.5+1.64*strokes(),.27+1.19*strokes(),'#90b9cc');
    }
    for (let j=0;j<43;j++) {
      const x=rand()*80,z=rand()*64;
      for(let i=0;i<19;i++) {
        ctx.fillStyle = i%3?'#8fbcda22':'#28193550';
        ctx.fillRect(x+rand()*.84,z+rand()*.52,rand()*.83,.057);
      }
    }
    for(const s of g.structures) {
      if(!['gate','tower','house'].includes(s.kind))continue;
      const offsets=s.kind==='gate'?[-2.72,2.72]:[0];
      for(const dx of offsets) {
        const x=s.x+dx,z=s.z+1;
        wash(x,z,3.81,'#f96a2656');
        for(let j=0;j<59;j++) {
          const f=rand();
          ctx.fillStyle = 'rgba(255,148,53,'+(.192*(1-f))+')';
          ctx.fillRect(x+rand()*(.73+f)-.53-f*.94,z+f*6.5,rand()*.66,.042+rand()*.076);
        }
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(80,64),
    new THREE.MeshLambertMaterial({map:texture}));
  mesh.rotation.x=-Math.PI/2;
  mesh.position.set(40,-.025,32);
  mesh.receiveShadow=true;
  mesh.name='crown-floor';
  return mesh;
}

// A folded leaf has three painted planes, from a cool root through a
// bright spine to the curled edge. All foliage shares a single draw.
function frond(a,x,z,angle,h,breadth,length,body,edge) {
  const u=Math.sin(angle),v=Math.cos(angle);
  const point=(d,y,w,c)=>[x+d*u*length+w*v*breadth,y*h,z+d*v*length-w*u*breadth,c];
  const root=point(0,0,0,0x062537),tip=point(.972,.908,.44,edge);
  const left=point(.326,.654,-1,body),spine=point(.296,.725,.116,edge);
  const right=point(.29,.571,.93,0x0e633e);
  const crest=point(.631,1,.107,edge),fold=point(.706,.829,.86,body);
  a.triangle(body,root,left,spine);
  a.triangle(body,root,spine,right);
  a.triangle(body,left,spine,crest);
  a.triangle(body,spine,right,fold);
  a.triangle(body,spine,fold,crest);
  a.triangle(body,crest,fold,tip);
}

export function reeds(a,rand,x,z,r,leaf) {
  const rim=Math.ceil(16*r),count=rim+Math.ceil(5.7*r*r);
  for(let i=0;i<count;i++) {
    const theta=TAU*(i+rand()*.72)/rim;
    const f=i<rim?.723+rand()*.102:Math.sqrt(rand())*.799;
    const u=x+Math.sin(theta)*f*r,v=z+Math.cos(theta)*f*r;
    const tuft=.981+.144*Math.cos(theta*5+u)+.103*Math.sin(theta*3);
    const h=(.807+.559*rand())*(.38+f*.746)*tuft;
    const warm=i<rim&&rand()<.33;
    const body=shade(warm?0x68a82a:rand()<.65?0x00825c:leaf,.635+.411*rand());
    const edge=shade(warm?0xb9df3c:rand()<.4?0x28bb88:0x65bb47,.691+.433*rand());
    for(let j=0;j<3;j++) {
      const length=Math.min(r*(1-f)+.208,.674+rand()*.441);
      frond(a,u,v,theta+2.06*j+rand()*.427,h*(1-j*.176),.233+rand()*.186,length,body,edge);
    }
    if(i<rim&&rand()<.156) {
      const top=Math.min(1.51,h*1.142);
      a.triangle(0x448125,[u-.046,0,v],[u+.046,0,v],[u,top,v]);
      for(let j=0;j<5;j++) {
        const t=TAU*j/5;
        a.triangle(0xff9e1f,[u,top-.034,v],[u+.136*Math.sin(t-.49),top,v+.136*Math.cos(t-.49)],
          [u+.208*Math.sin(t),top+.129,v+.208*Math.cos(t),0xfff392]);
      }
    }
  }
}

// Keep bank stones ankle-high. The flooded edge and the whole of the
// river remain open to commands, including away from the three bridges.
function shallows(a,g,p,rand) {
  const [level,width]=p.ford;
  for(let j=0;j<60;j++) {
    const bank=j%2?1:-1;
    const x=rand()*80, z=level+bank*(width*.5+.46*Math.sin(x*.536)+rand()*.537);
    if(g.lanes.some(lane=>Math.abs(lane-x)<3.51))continue;
    for(let i=0;i<3;i++) {
      const u=x+(rand()-.5)*1.41, v=z+(rand()-.5)*.435;
      const s=.122+rand()**2*.299;
      a.rock(rand,u,-.113,v,1.24*s,1.086*s,.973*s,0x596062,rand()>.67?0x739555:0);
      if(s<.2)continue;
      for(let k=-2;k<=2;k++) {
        const c=shade(p.leaf,.713+rand()*.549);
        a.triangle(c,[u+k*.08,0,v+s*bank],[u+k*.08+.064,.029,v+s*bank],
          [u+k*.231,.288+rand()*.371,v+bank*s*1.26,shade(c,1.28)]);
      }
    }
  }
}

function borders(g,p,rand) {
  const a=new Masonry();
  const tree=(x,z) => {
    const r=1+rand()*1.2,h=2.6+rand()*3;
    const tint=shade(p.leaf,.44+rand()*.76);
    a.stack(0x593431,[[0,.26,.26,z,x],[h,.11,.11,z,x]],6);
    for(let j=0;j<3;j++) {
      const w=r*(1-.17*j);
      const base=h*(.26+.21*j);
      a.stack(tint,[[base,w,w,z,x,shade(tint,.47)],[base+.38,w*.83,w*.83,z,x,tint],
        [base+h*.46,.04,.04,z,x,shade(tint,1.56)]],7,{flat:true});
    }
  };
  for(let i=0;i<242;i++) {
    const d=i%2?-1:1;
    const edge=i<114;
    const offset=rand()**2*22;
    const x=edge?40+d*(49.05+offset):-18+rand()*116;
    const z=edge?rand()*83-10:32+d*(41.15+offset);
    if(offset<2) a.rock(rand,x,-.62,z,1+rand(),1+rand()*1.8,1.8,p.fire?0x564450:0x696469);
    if(rand()<.76 && (edge || !g.lanes.some(lane=>Math.abs(x-lane)<2.91)))tree(x,z);
  }
  for(let i=0;i<420;i++) {
    const edge=i%2===0;
    const d=i%4>1?1:-1;
    const x=edge?40+d*40.42:rand()*80;
    const z=edge?rand()*64:32+d*32.44;
    if(!edge&&g.lanes.some(lane=>Math.abs(x-lane)<2.83))continue;
    a.rock(rand,x,-.87,z,.6+rand()*.53,.71+rand()*.53,.64+rand()*.4,0x646073);
  }
  return a.mesh('crown-riverbank');
}

export function paintLand(world,g,p,paint={}) {
  const rand=randomPaint(g.mission.id*34797);
  world.add(landscape(g,p,randomPaint(g.mission.id*2156),paint), borders(g,p,rand));
  const plants = new Masonry();
  for(const {x,z,r} of g.brush) reeds(plants,rand,x,z,r,p.leaf);
  // Scattered shoots echo the broad moss painted beside each avenue.
  for(let i=0;i<314;i++) {
    const x=rand()*80,z=rand()*64;
    if (g.lanes.some(lane=>Math.abs(lane-x)<3.3)) continue;
    if (p.ford && Math.abs(z-p.ford[0])<p.ford[1]/2+.3) continue;
    if (g.mission.id===14||g.mission.id===23) continue;
    if ((g.mission.kind==='hold'&&z>g.wallZ-1)||(g.mission.kind==='siege'&&z<g.wallZ+1)) continue;
    const body=shade(p.leaf,.61+rand()*.49);
    for(let j=0;j<3;j++)frond(plants,x,z,j*2.18+x,.16+rand()*.24,.162,.473,body,0x99cd34);
  }
  if(p.ford)shallows(plants,g,p,rand);
  world.add(plants.mesh('crown-thicket',false,'foliage'));
  return riverbanks(world,g,p);
}
