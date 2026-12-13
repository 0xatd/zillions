import * as THREE from 'three';

// Two neutral, repeating swatches. Mipmaps average the fine threads and
// polishing marks out at the play camera. No image fetches or random state.
const cloth = new Uint8Array(128 * 128 * 4);
const brass = new Uint8Array(cloth.length);
let ready = false;

function swatches() {
  const tau = Math.PI * 2;
  for (let j=0; j<128; j++) for (let i=0; i<128; i++) {
    const x=i/128*tau, y=j/128*tau;
    const offset=(j*128+i)*4;
    const nap = Math.sin(12*x+5*y+.68*Math.cos(3*y)) * .54
      + Math.cos(7*y-2*x+Math.sin(3*x)) * .46;
    const thread = Math.sin(36*y+Math.sin(x*8))*Math.sin(28*x+.31*Math.cos(y*3));
    const mottling = Math.sin(7*x-12*y+Math.sin(x*3)) * Math.sin(5*x+11*y);
    const stroke = Math.cos(31*y-5*x+.72*Math.sin(4*x))*.57 + .43*Math.cos(23*y-4*x);
    const scratch = Math.max(0,Math.sin(19*x+25*y)*Math.sin(5*x-6*y))**18;
    const silk = 219 + 7*nap + 8*thread + 6*mottling;
    const gilt = 217 + 7*stroke + 6*nap + 7*mottling + 24*scratch;
    for (let k=0;k<3;k++) {
      cloth[offset+k]=Math.round(silk);
      brass[offset+k]=Math.min(255,Math.round(gilt));
    }
    cloth[offset+3]=brass[offset+3]=255;
  }
  ready=true;
}

export function paintGrain(material, metal) {
  if (!ready) swatches();
  const grain = new THREE.DataTexture(metal ? brass : cloth,128,128);
  grain.generateMipmaps = true;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.magFilter = THREE.LinearFilter;
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.needsUpdate = true;
  material.map = grain;
  material.color.setScalar(metal ? 1.17 : 1.16);
  material.addEventListener('dispose', () => grain.dispose());
}

// Small contact shadows between overlapping plates, locks and garment folds.
// Bake only the ambient tint once in the rest pose. Animated silhouettes,
// sun and ground shadow remain driven by the current pose in the renderer.
const grid = new Uint8Array(68*68*68);
const voxel = (x,y,z) => ((x+34)|0) + 68*((y+8)|0) + 4624*((z+34)|0);
const rays = [];
for(let i=0;i<16;i++) {
  const y=(i+.5)/8-1, w=Math.sqrt(1-y*y);
  rays.push([Math.cos(i*2.39996)*w,y,Math.sin(i*2.39996)*w]);
}

export function contactTint(node) {
  const surfaces=node.children.filter(o=>o.isMesh&&!o.material.isMeshBasicMaterial);
  grid.fill(0);
  const scale=18;
  for (const { geometry } of surfaces) {
    const v=geometry.attributes.position.array, idx=geometry.index.array;
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
      grid[voxel(v[a]*scale,v[a+1]*scale,v[a+2]*scale)] = 1;
      grid[voxel((v[a]+v[b]+v[c])*6,(v[a+1]+v[b+1]+v[c+1])*6,(v[a+2]+v[b+2]+v[c+2])*6)] = 1;
    }
  }
  for (const { geometry } of surfaces) {
    const p=geometry.attributes.position.array, n=geometry.attributes.normal.array;
    const rgb=geometry.attributes.color.array;
    for(let i=0;i<p.length;i+=3) {
      const x=p[i]*scale,y=p[i+1]*scale,z=p[i+2]*scale;
      let occlusion=0;
      for (let j=0;j<rays.length;j++){
        const r=rays[j], u=r[0],v=r[1],w=r[2];
        const cosine=u*n[i]+v*n[i+1]+w*n[i+2];
        if (cosine<.1) continue;
        if (grid[voxel(x+u*1.26,y+v*1.26,z+w*1.26)]) occlusion+=cosine;
        else if (grid[voxel(x+u*2.34,y+v*2.34,z+w*2.34)]) occlusion+=cosine*.62;
      }
      const shade=Math.min(.46,occlusion*.113);
      rgb[i]*=1-shade;
      rgb[i+1]*=1-shade;
      rgb[i+2]*=1-shade*.77;
    }
  }
}
