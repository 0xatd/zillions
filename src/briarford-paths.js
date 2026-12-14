import * as THREE from 'three';
import { makeRNG } from './utils.js';

// Cracked setts follow the worn centre of each road. Keep the broad edges
// quiet and leave targeting rings and the whole playable width unobstructed.
// Everything, including the last blade of grass, is one static draw.
export function briarfordPaths(map) {
  const pos=[], rgb=[], tone=new THREE.Color();
  const random=makeRNG(514018);
  const pick = colors => colors[Math.floor(random()*colors.length)];
  const warm = [0xb89270,0xc29b76,0xab8461,0xba967a,0xc1a289];
  const cold = [0xa59482,0x978d82,0xb59e80,0xc2ab8d,0xa79787];
  const soil = [0x80694c,0x796149,0x866850,0x946f51];
  const leaf = [0x648944,0x92a33f,0x577935,0x7e9541];
  const stone = [0x888073,0x777565,0x7e765f];
  const tau = Math.PI*2;
  function dot(p,k) {
    pos.push(p[0], p[1], p[2]);
    rgb.push(tone.r*k,tone.g*k,tone.b*k);
  }
  function tri(a,b,c,color,k=1,kb=k,kc=k) {
    tone.setHex(color);
    dot(a,k);dot(b,kb);dot(c,kc);
  }
  function tile(x,z,angle,w,d,colors,wear) {
    const co=Math.cos(angle), si=Math.sin(angle);
    const at=(u,v,h)=>{
      const a=x+u*co-v*si,b=z+v*co+u*si;
      return [a,map.groundY(a,b)+h,b];
    };
    // Chip one corner. The sun catches only two edges, even on Low.
    const c = pick(colors), h=.039+random()*.019;
    const shape = [[-.92,-1],[-1,.72],[-.71,1],[.93,.9],[.97,-.64],[.69,-.95]];
    const outer=[], inner=[];
    for (const [dx,dz] of shape) {
      const u=w*.5*(dx+(random()-.5)*wear);
      const v=d*.5*(dz+(random()-.5)*wear);
      outer.push(at(u,v,.012)); inner.push(at(u*.9,v*.9,h));
    }
    for(let i=0;i<6;i++) {
      const j = (i+1)%6;
      const scale = i<3 ? .64 : 1.13;
      tri(outer[i],outer[j],inner[i],c,scale);
      tri(inner[i],outer[j],inner[j],c,scale);
      if(i && i<5) tri(inner[0],inner[i],inner[j],c,1.038,1-.018*i,1);
    }
  }
  function lane(a,b,span,palette) {
    const [x,z]=a, dx=b[0]-x, dz=b[1]-z;
    const angle=Math.atan2(dz,dx), co=Math.cos(angle), si=Math.sin(angle);
    const length=Math.hypot(dx,dz);
    for(let row=-2;row<=2;row++) {
      const edge=Math.abs(row)===2;
      let edgeX=.26*random();
      while (edgeX<length-.32) {
        const w = Math.min(length-edgeX,.47+random()*.52);
        const along = edgeX+w*.5;
        const t = along/length;
        const side=(row*(.49+span*.1)+.06*Math.sin(along*1.22)+.05*random());
        const k = .4+Math.sin(t*3.8+row)*.11;
        const absent = random() < (edge ? k+.32 : k-.2);
        const px=x+co*along-si*side, pz=z+si*along+co*side;
        if (!absent) {
          const chip = edge ? .34 : .118;
          const size = edge ? w*(.36+.52*random()) : w;
          tile(px,pz,angle+chip*(random()-.5),size,edge ? .25+random()*.26 : .47+random()*.079,palette,chip);
        } else if (random()<.6) {
          const size=.08+.12*random();
          const v=map.groundY(px,pz)+.02;
          tri([px-size,v,pz],[px,v,pz+size*.66],[px+size,v,pz-size*.44],pick(soil),1,1,.86);
        }
        edgeX += w+.04;
      }
    }
  }
  function tuft(x,z,size,flower) {
    const count=4+Math.floor(random()*4);
    const p=(a,r,h) => {
      const px=x+size*r*Math.cos(a), pz=z+size*r*Math.sin(a);
      return [px, map.groundY(px,pz)+size*h, pz];
    };
    for(let i=0;i<count;i++){
      const a=(i+random()*.4)*tau/count, b=p(a-.48,.24,0), c=p(a+.48,.24,0);
      const mid=p(a,.62,.74),tip=p(a+.21,.96,1+random()*.67);
      const shade=pick(leaf);
      tri(b,mid,c,shade,.37,.86,.43);
      tri(c,mid,tip,shade,.74,1,1.49);
    }
    if(flower) {
      const bud=p(.42,.52,1.48);
      tri(p(0,.1,0),bud,p(1.9,.15,.14),0x456b35);
      for(let i=0;i<5;i++) {
        const a=i*tau/5;
        const petal=t=>[bud[0]+size*.45*Math.cos(t),bud[1]+size*.19,bud[2]+size*.45*Math.sin(t)];
        tri(bud,petal(a),petal(a-1.12),flower,.69,1.4,1.23);
      }
    }
  }
  for(const side of [-1,1]){
    lane([40+side*5.02,40.5],[40+side*22.05,40.5],1,warm);
    for(const sign of [-1,1]){
      lane([40+side*20.3,40.5+3.21*sign],[40+side*5.92,40.5+sign*15.73],0,sign<0?cold:warm);
      if(side<0 && sign<0) lane([40,40.5+sign*5.05],[40,40.5+sign*11.99],0,cold);
      // A few tangled banks, flowering in irregular groups. Leave the fork
      // open where the northern and southern approaches meet the main road.
      for(let i=0; i<16; i++) {
        const x=40+side*(5.47+i*.84+random()*.41);
        const z=40.5+sign*(2.85+random()*1.71);
        const flower=pick(sign<0 ? [0xbabafa,0xf9c2e5,0xf1e3c8] : [0xffcb70,0xe88f66,0xf1c480]);
        const n=1+Math.floor(random()*4);
        for(let j=0;j<n;j++) {
          const px=x+(random()-.5)*1.31,pz=z+(random()-.5)*.6;
          // Clear the flat grass beside Crossroads for its field improvement.
          if (Math.hypot(px-34.84,pz-44.12)<1.38) continue;
          if (random()<.18) tile(px,pz,random()*tau,.44,.35,stone,.63);
          else tuft(px,pz,.107+.166*random(),random()>.68 ? flower : 0);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.name='briarford-paths';
  mesh.receiveShadow=true;
  return mesh;
}
