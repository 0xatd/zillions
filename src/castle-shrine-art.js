// Original Zillions industrial counterpart to the low round structure visible
// in source group 06 / clip 20. Flush plating preserves the walkable clearing.
// Solid side fittings are installed ONLY on pre-existing impassable terrain.
import * as THREE from '../vendor/three.module.js';
export function buildInlandShrine(group,map,cx,cz,fit,materials){
 const {hull,dark,amber}=materials;
 const part=(geometry,material,x,y,z)=>{
  const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.receiveShadow=true;
  group.add(m);return m;
 };
 // Independent short plates hug ground height; no full floating raised disk.
 const n=12,r=1.22;
 for(let j=0;j<n;j++){
  const a=(j+.5)*Math.PI*2/n,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
  if(!map.isWalkable(Math.floor(x),Math.floor(z)))continue;
  part(new THREE.BoxGeometry(.27,.035,.53),j%3===0?amber:hull,x,map.groundY(x,z)+.028,z).rotation.y=-a;
 }
 // A low fixed hub with three radial conduits reads as a derelict device,
 // not an empty selection circle or glowing unit-spawn portal.
 if(map.isWalkable(Math.floor(cx),Math.floor(cz))){
  const y=map.groundY(cx,cz);
  part(new THREE.CylinderGeometry(.75,.79,.034,8),dark,cx,y+.022,cz);
  part(new THREE.CylinderGeometry(.37,.45,.018,6),hull,cx,y+.047,cz);
 }
 for(let j=0;j<3;j++){
  const a=j*2*Math.PI/3+.3,x=cx+.9*Math.cos(a),z=cz+.9*Math.sin(a);
  if(map.isWalkable(Math.floor(x),Math.floor(z)))
   part(new THREE.BoxGeometry(.54,.025,.13),hull,x,map.groundY(x,z)+.025,z).rotation.y=-a;
 }
 for(const side of [-1,1]){
  const p=fit(cx,cz+side*3.3,2,1,1);if(!p)continue;
  const [x,z]=p,y=map.groundY(x,z);
  part(new THREE.CylinderGeometry(.38,.46,.38,6),dark,x,y+.20,z).castShadow=true;
  part(new THREE.BoxGeometry(.52,.66,.39),hull,x,y+.67,z).castShadow=true;
  part(new THREE.BoxGeometry(.42,.09,.40),amber,x,y+.90,z);
 }
}
