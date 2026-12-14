import * as THREE from 'three';
import { TILE } from './config.js';
import { makeRNG } from './utils.js';
import { TAU, sides } from './captains/sculpt.js';
import { canopy, foliage, cedar, oak, thicket } from './briarford-trees.js';

const firs=[0x477f70,0x567d68,0x62956c,0x417367,0x355f5c];
const orchard=[0xd89937,0xe7b03b,0xde8d32,0xc3713a,0xd98935];
const spring=[0x80aa59,0x84b85a,0x528e5a,0x77ae5e,0x659554];
const gorse=[0xbda449,0x98aa51,0x7aa44f,0xa3a340,0x99a650];

// Do not overhang a lane or build a wall in front of the player. Clip
// *growth*, never a navigation cell. From a normal camera the closest
// walkable spot to the north sets the height limit on a crown.
function fit(map,x,z,r,h) {
  let limit=r+.09;
  for(let v=Math.floor(z)-5;v<=z+r;v++) for(let u=Math.floor(x)-4;u<=x+4;u++) {
    if(!map.isWalkable(u,v)) continue;
    const dx=Math.max(0,Math.abs(x-u-.5)-.5);
    const dz=Math.max(0,Math.abs(z-v-.5)-.5);
    limit=Math.min(limit,Math.sqrt(dx*dx+dz*dz));
  }
  r=Math.min(r,limit-.08);
  for(let u=Math.floor(x)-3;u<=x+3;u++) {
    const dx=Math.max(0,Math.abs(x-u-.5)-.5);
    for(let v=Math.floor(z);v>=z-6;v--) {
      if(!map.isWalkable(u,v)) continue;
      const reach=z-v;
      if(dx>.66*r+.335*reach) continue;
      const ahead=Math.max(reach-1,(dx-.66*r)/.335);
      h=Math.min(h,Math.max(.245,1.03*ahead-.31*r+.18));
      break;
    }
  }
  return [r,h];
}

export function briarfordWood(map) {
  const root=new THREE.Group();
  root.name='briarford-woods';
  const pines=[], trees=[], low=[];
  const rng=makeRNG(map.seed*151+91), pick=list=>list[Math.floor(rng()*list.length)];
  function plant(kind,x,z,radius,height,colour) {
    const [r,h]=fit(map,x,z,radius,height);
    if(r<.22 || (kind!==low && (h<1.02 || r<.43))) return;
    const size=kind===pines ? Math.min(h,r*4.27) : h;
    kind.push({x,z,y:map.groundY(x,z)-.062,r,h:size,turn:rng()*TAU,tint:pick(colour)});
  }

  for (const side of sides) {
    const x=u=>side===-1 ? u : map.size-u;
    // Golden upland orchard beside North Ridge. Narrow dark cedars break
    // the foliage line where it reaches the sea behind the keeps.
    for(const [u,z,r,h] of [
      [9.48,28.35,1.36,3.86],[12.31,26.39,1.34,3.73],[11.78,29.57,.96,3.2],
      [22.43,24.66,1.19,3.3],[23.55,24.41,1.76,4.55],[24.57,25.05,.89,2.8],
      [23.88,15.72,1.39,4.14],[27.31,15.71,1.31,3.86],[33.86,15.92,.92,2.54],
    ]) plant(trees,x(u),z,r,h,orchard);
    for(const [u,z,r,h] of [
      [8.09,28.5,.8,3.45],[10.02,26.16,1.16,3.9],[11.04,27.37,1.13,4.61],
      [13.35,28.37,.65,2.58],[9.96,29.93,.91,2.5],[12.11,24.82,.88,2.86],
      [22.32,23.32,.84,2.17],[22.72,25.35,.83,2.68],[25.18,24.57,.81,2.6],
      [22.21,16.06,.76,2.67],[24.73,14.43,1.1,4.82],[25.77,15.54,1.19,4.94],
      [26.68,14.62,.99,4.51],[28.74,15.3,.88,3.28],[29.5,16.06,.74,2.74],
      [30.56,15.48,1.06,4.43],[31.9,15.65,.77,2.38],[33.32,15.04,.71,3.25],
      [35.17,15.69,.91,2.17],[36.6,15.11,.97,3.12],[39.02,15.92,.73,2.51],
    ]) plant(pines,x(u),z,r,h,firs);
    // The floodplain is lusher and lower. Protect the long sightline
    // from the path hugging the southern map edge.
    for(const [u,z,r,h] of [
      [8.93,52.65,1.42,2.53],[10.03,53.46,1.34,3.64],[11.65,54.86,1.53,4.3],
      [12.87,52.94,1.14,2.68],[12.64,55.25,.98,4.5],[10.96,52.07,.92,1.87],
      [21.67,57.85,.88,2.82],[23.73,58.77,1.37,3.61],[24.28,57.38,1.23,2.73],
      [22.65,59.21,.91,2.9],[22.92,57.51,1.01,2.4],[25.08,58.72,.78,2.51],
    ]) plant(trees,x(u),z,r,h,spring);
    for (const [u,z,r,h] of [
      [10.03,54.62,.84,2.88],[12.07,53.98,.94,4.4],[9.13,53.6,.71,3.17],
      [22.43,58.39,.87,3.67],[25.07,58.39,.67,2.87],
    ]) plant(pines,x(u),z,r,h,firs);
    for(let i=0;i<10;i++) {
      const u=22.57+1.76*i, z=(i===1||i===2||i===7||i===8) ? 66.46 : 65.72;
      const p=i%3===0;
      plant(p?pines:trees,x(u),z,.83+rng()*.46,1.58+rng()*1.18,p?firs:spring);
    }
  }

  // A skirt of brambles marks every exposed forest edge, even where
  // narrow ground cannot support a larger tree.
  const isTree=(x,z)=>map.tiles[map.idx(x,z)]===TILE.FOREST;
  for(let z=1;z<map.size-1;z++) for(let x=1;x<map.size-1;x++) {
    if(!isTree(x,z)) continue;
    // Ivy, pinnacles and the carved reverse slope already fill these cells.
    if(x>=28 && x<52 && z>=28 && z<34) continue;
    const edge=!isTree(x+1,z)||!isTree(x-1,z)||!isTree(x,z+1)||!isTree(x,z-1);
    if(!edge && rng()>.11) continue;
    const tint=z<=35 && rng()<.57 ? gorse : rng()<.78 ? spring : firs;
    const push=.23+.28*rng();
    const u=x+.5+(isTree(x+1,z)-isTree(x-1,z))*push+.43*(rng()-.5);
    const v=z+.5+(isTree(x,z+1)-isTree(x,z-1))*push+.43*(rng()-.5);
    if(!isTree(Math.floor(u),Math.floor(v))) continue;
    const size=.67+rng()*.67;
    plant(low,u,v,size,.43+rng()*.88,tint);
  }
  const leaves=foliage();
  root.add(canopy('sun-oaks',oak(),trees,true,leaves),canopy('river-cedars',cedar(),pines,true,leaves),
    canopy('brambles',thicket(),low,false,leaves));
  return root;
}
