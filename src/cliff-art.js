// Shared cliff crown: exposed stone remains readable even when the outward
// vertical face points away from the gameplay camera. Uses the SAME clipped
// tile geometry as terrain; no new collision, ramp or raised walkable tile.
import * as THREE from 'three';
import { biomeKit } from './world-art-kit.js';
import { TILE } from './config.js';
import { tileTris } from './terrace-mesh.js';
import { environmentMaterial } from './environment-art.js';

export function buildCliffCrown(map,tileCH) {
  const group=new THREE.Group();group.name='cliff-crown-kit';
  if(!tileCH||!map.ledgeW)return group;
  const positions=[],edges=new Map(),N=map.size,profile=map.referenceStudy?{...biomeKit(map).cliffs,lift:.045,relief:.025}:biomeKit(map).cliffs;
  const crest=([x,z,y])=>[x,y+profile.lift+profile.relief*Math.sin(x*.63+z*.41)+profile.relief*.58*Math.sin(z*1.13-x*.39),z];
  // A graded-ramp neighbour gets the same stone, but as a flat cap a hair
  // above its tile: the crest must never read as an obstruction across the
  // only climb onto a plateau, yet a bare tile top beside the kerb reads as
  // an untextured plane behind the gate.
  const flat=([x,z,y])=>[x,y+.03,z];
  const key=v=>v.map(n=>n.toFixed(4)).join(',');
  const emit=(a,b,c)=>positions.push(...a,...b,...c);
  for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){
    const k=z*N+x;if(map.tiles[k]!==TILE.MOUNTAIN||map.ledgeW[k]<.999)continue;
    // Leave graded ramp edges open and quiet.
    let ramp=false;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(map.swRoad?.[(z+dz)*N+x+dx])ramp=true;
    const raised=ramp?flat:crest;
    for(const tri of tileTris(map,tileCH,x,z)){
      const h=map.heightAt(x,z);
      if(tri.some(v=>v[2]<h-.5))continue; // the lowered half of a clipped rock is not its crest
      const top=tri.map(raised),center=[0,0,0];
      for(const v of top)for(let a=0;a<3;a++)center[a]+=v[a]/3;

      for(let i=0;i<3;i++){
        emit(top[i],top[(i+1)%3],center);
        const a=tri[i],b=tri[(i+1)%3],ak=key(a),bk=key(b),edge=ak<bk?`${ak}|${bk}`:`${bk}|${ak}`;
        // 0: skirt down to the tile top at a crest edge; 1: a flat cap's own
        // edge (a hairline skirt); 2: shared by two like tiles, no skirt.
        const e=edges.get(edge);
        if(e===undefined)edges.set(edge,{a,b,kind:ramp?1:0});
        // Two like tiles (crest+crest or cap+cap) share the edge with no face;
        // only where a crest meets a flat cap does a skirt hang between them.
        else e.kind=(e.kind===1)===!!ramp?2:0;
      }
    }
  }
  for(const {a,b,kind} of edges.values()){
    if(kind===2)continue;
    const A=[a[0],a[2]-.04,a[1]],B=[b[0],b[2]-.04,b[1]];
    const at=kind===1?flat(a):crest(a),bt=kind===1?flat(b):crest(b);
    emit(A,B,bt);emit(A,bt,at);
  }
  if(!positions.length)return group;
  // Weld shared vertices before computing normals: the crest is a broad rock
  // mass, not a repeating quilt of independently shaded tile triangles.
  const unique=[],indices=[],vertices=new Map();
  for(let i=0;i<positions.length;i+=3){
    const p=positions.slice(i,i+3),id=p.map(n=>n.toFixed(4)).join(',');
    if(!vertices.has(id)){vertices.set(id,unique.length/3);unique.push(...p);}indices.push(vertices.get(id));
  }
  // The grass crown rolls into an exposed mineral lip. Reuse the real welded
  // topological perimeter; interior triangle seams are not geological seams.
  const rockRim=new Set();
  if(map.referenceStudy)for(const {a,b,kind} of edges.values())if(kind!==2)for(const v of [a,b])rockRim.add(key((kind===1?flat:crest)(v)));
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(unique,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  if(map.referenceStudy){
    const colors=[],grass=new THREE.Color(map.colorOf(TILE.GRASS)).multiplyScalar(.85);
    const rock=new THREE.Color(0x889382),moss=grass.clone().lerp(new THREE.Color(0x637b50),.38);
    for(let i=0;i<unique.length;i+=3){
      const x=unique[i],y=unique[i+1],z=unique[i+2],n=(Math.sin(x*1.18+z*.41)+Math.cos(z*.73-x*.41)+2)*.25;
      const c=moss.clone().lerp(grass,n);
      if(rockRim.has(key([x,y,z])))c.lerp(rock,.28+.46*n);
      colors.push(c.r,c.g,c.b);
    }
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  }
  const material=environmentMaterial(map.referenceStudy?'foliage':'rock',{vertexColors:!!map.referenceStudy,color:map.referenceStudy?0xffffff:new THREE.Color(map.colorOf(TILE.MOUNTAIN)).lerp(new THREE.Color(profile.tint),.42),side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geometry,material);mesh.name='exposed-cliff-crown';mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  return group;
}
