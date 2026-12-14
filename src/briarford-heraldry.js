// Shared ashlar profiles and heraldry. Buildings keep normal raycasting
// for targeting, flags cast no shadows and decorative trim costs no draws.
import * as THREE from 'three';
import { TAU, shade } from './captains/sculpt.js';
import { Masonry } from './briarford-stone.js';
import { environmentMaterial } from './environment-art.js';

export const earth=0x423040, iron=0x253141, granite=0x626372;
export const stone=0xb09a84, cut=0xd5c2a1, sun=0xf2ddaf, white=0xffefbc;
export const oak=0x73412e, ash=0xb1794e, gold=0xeeb748, brass=0xae682a;
export const glass=shade(0xffd46a,1.62);
export const flat={flat:true};

export function house(foe) {
  return foe
    ? {cloth:0xef3c4f,shadow:0x832b49,roof:0x703959,slate:0x3a223b,rune:0xff5a62,glint:0xffbd80}
    : {cloth:0x12b4b8,shadow:0x135565,roof:0x256785,slate:0x15304b,rune:0x22ddcf,glint:0xbfffe4};
}

// A vertical drawing plane on a wall. Positive relief is outward.
export function facing(x,z,a=0,d=0) {
  const ca=Math.cos(a),sa=Math.sin(a);
  return (u,y,v,c)=>[x+ca*u+sa*(v+d),y,z-sa*u+ca*(v+d),c];
}

export class Stonework extends Masonry {
  finish(name) {
    const material=environmentMaterial('building',{vertexColors:true,side:THREE.DoubleSide});
    // Lanterns, glass and the sun embroidery use overbright pigments.
    // Catch the glow on vertical faces, including the low-light side.
    const paint=material.onBeforeCompile;
    material.onBeforeCompile=shader=>{
      paint(shader);
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        float lamp=smoothstep(1.05,1.87,vColor.r);
        totalEmissiveRadiance+=vec3(.38,.236,.071)*lamp;
      `);
    };
    material.customProgramCacheKey=()=>'briarford-limestone';
    const mesh=new THREE.Mesh(this.geometry(),material);
    mesh.name=name;
    mesh.castShadow=mesh.receiveShadow=true;
    return mesh;
  }

  // The radius of a drum is to the flat face, not the corners.
  drum(x,z,profiles,n=8) {
    const k=1/Math.cos(Math.PI/n);
    this.stack(stone,profiles.map(([y,r,c])=>[y,r*k,r*k,z,x,c]),n,{flat:true,start:Math.PI/n});
  }

  // Half dimensions with a cut corner. Each profile gives height,
  // change in half width, facing stone, and optionally change in depth.
  course(x,z,w,d,chamfer,profiles) {
    this.patch(stone,profiles.map(([y,u,c,v=u])=>{
      const r=w+u,s=d+v,k=Math.min(chamfer,r*.42,s*.42);
      return [[-r+k,s],[r-k,s],[r,s-k],[r,-s+k],[r-k,-s],
        [-r+k,-s],[-r,-s+k],[-r,s-k]].map(([i,j])=>[x+i,y,z+j,c]);
    }),{closed:true,caps:true,flat:true});
  }

  window(at,y,w,h) {
    const frame=(r,base,height,f,c)=>{
      const top=base+height;
      const point=(u,v)=>at(u,v,f);
      this.facet(c,[point(-r,base),point(r,base),point(r,top-.21*height),
        point(0,top),point(-r,top-.21*height)],at(0,base+height*.51,f+.012));
    };
    frame(w*.62,y-.046,h+.11,.013,cut);
    frame(w*.5,y,h,.027,iron);
    frame(w*.24,y+h*.14,h*.73,.047,glass);
  }

  // A sun is repeated on cloth, both gate keystones and the two towers.
  crest(at,y,w,f) {
    const glint=shade(white,2.2), rim=shade(gold,1.9);
    const point=(r,t,c)=>at(Math.sin(t)*r*w,y+Math.cos(t)*r*w,f,c);
    for(let i=0;i<8;i++) {
      const t=i*TAU/8;
      this.triangle(rim,point(.38,t-.48),point(i%2 ? .7 : 1,t,glint),point(.38,t+.48));
    }
    this.facet(glint,Array.from({length:8},(_,i)=>point(.44,i*TAU/8)),at(0,y,f+.017));
  }

  banner(at,top,w,h,paint) {
    const cloth=shade(paint.cloth,1.3);
    const clothEdge=(size,y,tip,d,c)=>[
      at(-size,y,d),at(size,y,d),at(size,y-h*.8,d),
      at(0,tip,d+.018),at(-size,y-h*.8,d),
    ].map((p,i)=>[...p.slice(0,3),i===1 || i===2 ? shade(c,.73) : c]);
    this.facet(gold,clothEdge(w*.5,top,top-h,.043,gold),at(0,top-h*.42,.066));
    this.facet(cloth,clothEdge(w*.423,top-.033,top-h+.074,.085,cloth),at(0,top-h*.47,.12,cloth));
    this.crest(at,top-h*.43,w*.36,.126);
  }
}
