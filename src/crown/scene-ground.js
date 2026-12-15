import * as THREE from 'three';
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
  city:   { turf:'#43535b', road:'#846c5c', paving:'#565771', leaf:0x78a15f, haze:0x37364f, sun:0xe1deef, sky:0xb6d2ff, fire:true, rain:true },
  wood:   { turf:'#426852', road:'#a4835f', paving:'#69655e', leaf:0x95be56, haze:0x28545a, sun:0xffe9a5, sky:0xb8e4ff },
  market: { turf:'#886948', road:'#c69e72', paving:'#a38975', leaf:0xbd7338, haze:0x664955, sun:0xffdfac, sky:0xcfe4fb },
  vale:   { turf:'#557450', road:'#ac9067', paving:'#776e70', leaf:0xd6a043, haze:0x586882, sun:0xfff1bf, sky:0xc6e2ff },
  ash:    { turf:'#644546', road:'#9d7057', paving:'#66555c', leaf:0xbf5632, haze:0x612f45, sun:0xffb383, sky:0xcfceff, fire:true },
  dawn:   { turf:'#717257', road:'#c6a575', paving:'#97878a', leaf:0xf5bb52, haze:0x856270, sun:0xffdeab, sky:0xffe4ee },
};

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

function plaza(ctx, x, z, r) {
  ctx.save();
  ctx.translate(x,z);
  ctx.strokeStyle='#34233780';
  ctx.fillStyle='#ccae8333';
  for (const radius of [r, r-.42, r-.66, .64]) {
    ctx.lineWidth = radius===r ? .23:.09;
    ctx.beginPath();
    ctx.arc(0,0,radius,0,TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.strokeStyle='#e3ba6799';
  ctx.lineWidth=.08;
  ctx.beginPath();
  ctx.arc(0,0,r-.08,0,TAU);
  ctx.stroke();
  for (let i=0;i<32;i++) {
    ctx.fillStyle='#29203265';
    ctx.fillRect(-.025,r-.4,.05,.29);
    if(i%4===0) {
      ctx.fillStyle='#71432780';
      ctx.beginPath(); ctx.moveTo(0,.3); ctx.lineTo(.26,.84);
      ctx.lineTo(0,r-(i%8===0?.69:1.16)); ctx.lineTo(-.26,.84);
      ctx.fill(); ctx.stroke();
    }
    ctx.rotate(TAU/32);
  }
  ctx.restore();
}

function landscape(g,p,rand) {
  // Paint lanes at world scale once per mission. Fine scuffs and seams
  // mipmap with the paving, without coplanar meshes or texture requests.
  const canvas = document.createElement('canvas');
  const scale = 26;
  canvas.width=80*scale;
  canvas.height=64*scale;
  const ctx = canvas.getContext('2d',{alpha:false});
  ctx.scale(scale,scale);
  const wash = (x,z,r,c) => {
    const gradient = ctx.createRadialGradient(x,z,0,x,z,r);
    gradient.addColorStop(0,c);
    gradient.addColorStop(1,c.slice(0,7)+'00');
    ctx.fillStyle=gradient;
    ctx.fillRect(x-r,z-r,2*r,2*r);
  };
  ctx.fillStyle=p.turf;
  ctx.fillRect(0,0,80,64);
  for(let i=0;i<420;i++) {
    wash(rand()*80,rand()*64,.7+rand()*5.5,rand()<.5?'#221b387a':'#c2ab6638');
  }
  const hold = g.mission.kind==='hold';
  const siege = g.mission.kind==='siege';
  const wall = g.wallZ ?? (hold?38:20);
  const bend = (z,i) => Math.sin(z*.247+i*.61)*Math.sin(z*.11+i)*(hold||siege?1.2:2.54);
  const road = (x,i) => {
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
  const square = (x,z,w,d) => {
    ctx.fillStyle=p.paving;ctx.fillRect(x,z,w,d);
    paving(ctx,rand,x,z,w,d,.53);
  };
  if (hold||siege) {
    square(0,hold?wall:0,80,hold?64-wall:wall);
    for (const lane of g.lanes) {
      const z=hold?wall-5:wall+5;
      wash(lane,z,6,p.road+'fc');
      plaza(ctx,lane,z,3.05);
      ctx.fillStyle='#b6996e38';ctx.fillRect(lane-2.3,hold?wall:0,4.6,hold?64-wall:wall);
      for(const x of [lane-2.26,lane+2.16]) {
        ctx.fillStyle='#26182e70';ctx.fillRect(x-.15,hold?wall:0,.38,hold?64-wall:wall);
        ctx.fillStyle='#efc07387';ctx.fillRect(x,hold?wall:0,.095,hold?64-wall:wall);
      }
    }
    plaza(ctx,g.lanes[1],hold?wall+5.6:wall-5.6,4.1);
  } else {
    if(g.mission.biome==='market') {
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
  for (let i=0;i<25000;i++) {
    const x=rand()*80, z=rand()*64;
    ctx.fillStyle=rand()>.51?'#2219282c':'#f0d58020';
    ctx.fillRect(x,z,.04+rand()**3*.42,.035+rand()**3*.2);
  }
  for (const bush of g.brush) wash(bush.x,bush.z,bush.r*1.39,'#142b26de');
  for (const s of g.structures) {
    if (s.kind==='wall') {ctx.fillStyle='#262033a3';ctx.fillRect(s.x-s.w/2,s.z-1.18,s.w,2.36);}
    else {
      wash(s.x,s.z,Math.max(s.w,s.d)*1.1,'#171421d9');
      if(s.kind==='house' || s.kind==='tower') {
        for(let i=0;i<84;i++) {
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
    for(let j=0;j<375;j++) {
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
    for (let j=0;j<212;j++) {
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
        ctx.globalCompositeOperation='screen';
        wash(x,z,3.81,'#f96a2656');
        for(let j=0;j<126;j++) {
          const f=rand();
          ctx.fillStyle = 'rgba(255,148,53,'+(.192*(1-f))+')';
          ctx.fillRect(x+rand()*(.73+f)-.53-f*.94,z+f*6.5,rand()*.66,.042+rand()*.076);
        }
        ctx.globalCompositeOperation='source-over';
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

// Group foliage by patch. The low core leaves actors readable inside
// concealment and its raised outer leaves mark the reveal boundary.
export function reeds(a,rand,x,z,r,leaf) {
  const count=Math.ceil(10*r*r+18*r);
  for(let i=0;i<count;i++) {
    const theta=rand()*TAU;
    const f=i<24*r ? .76+rand()*.21:Math.sqrt(rand())*.85;
    const u=x+Math.sin(theta)*f*r, v=z+Math.cos(theta)*f*r;
    const h=(.33+.56*rand())*(.62+f*.46);
    const c=shade(leaf,.48+rand()*.74);
    for(let j=0;j<4;j++) {
      const s=j*2.27+theta, w=.056+rand()*.09;
      const dx=Math.cos(s)*w,dz=Math.sin(s)*w;
      const top=[u+dz*2,h*(1-.12*j),v-dx*2,shade(c,1.58)];
      a.triangle(c,[u-dx,0,v-dz,shade(c,.16)],[u+dx,0,v+dz,shade(c,.16)],top);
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
    const x=edge?40+d*(42.35+offset):-18+rand()*116;
    const z=edge?rand()*83-10:32+d*(37+offset);
    if(offset<2) a.rock(rand,x,-.62,z,1+rand(),1+rand()*1.8,1.8,p.fire?0x564450:0x696469);
    if(rand()<.76)tree(x,z);
  }
  for(let i=0;i<420;i++) {
    const edge=i%2===0;
    const d=i%4>1?1:-1;
    const x=edge?40+d*40.42:rand()*80;
    const z=edge?rand()*64:32+d*32.44;
    a.rock(rand,x,-.87,z,.6+rand()*.53,.71+rand()*.53,.64+rand()*.4,0x646073);
  }
  return a.mesh('crown-riverbank');
}

export function paintLand(world,g,p) {
  const rand=randomPaint(g.mission.id*34797);
  world.add(landscape(g,p,rand), borders(g,p,rand));
  const river=new THREE.Mesh(new THREE.PlaneGeometry(260,220),new THREE.MeshLambertMaterial({color:0x235461}));
  river.position.set(40,-.68,32);
  river.rotation.x=-Math.PI/2;
  world.add(river);
  const plants = new Masonry();
  for(const {x,z,r} of g.brush) reeds(plants,rand,x,z,r,p.leaf);
  // Scattered to the sides of the worn avenues.
  for(let i=0;i<1850;i++) {
    const x=rand()*80,z=rand()*64;
    if (g.lanes.some(lane=>Math.abs(lane-x)<3.3)) continue;
    if ((g.mission.kind==='hold'&&z>g.wallZ-1)||(g.mission.kind==='siege'&&z<g.wallZ+1)) continue;
    const c=shade(p.leaf,.45+rand()*.58);
    const flower = rand()<.14;
    for(let j=-2;j<3;j++) {
      plants.triangle(c,[x+j*.04,0,z,shade(c,.22)],[x+j*.04+.073,0,z,shade(c,.36)],
        [x+j*.14,.13+rand()*.26,z+rand()*.19,flower&&j===0?0xffbc5e:c]);
    }
  }
  world.add(plants.mesh('crown-thicket',false,'foliage'));
}
