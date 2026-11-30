// Rock tiles beside the graded switchback road get the same stone as their
// neighbours, but as a flat cap a hair above the tile top (cliff-art.js
// buildCliffCrown). Before, every such tile was skipped and showed a bare,
// untextured block top beside the kerb behind the gate; raising a full crest
// there would read as an obstruction across the only climb onto the plateau.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
const {GameMap}=await import('../src/map.js');
const {buildCliffCrown}=await import('../src/cliff-art.js');
const {tileCorners}=await import('../src/terrace-mesh.js');
const {LEVELS,TILE}=await import('../src/config.js');

const barrow=LEVELS.find(l=>l.id===4); // Barrow Hills: cliff-bound crescent sites with a graded road

test('buildCliffCrown: a rock tile beside the ramp is capped flat at its own top, never bare and never a crest',()=>{
  const m=new GameMap(barrow.seed,barrow.theme,{size:barrow.size,nests:barrow.nests});
  const N=m.size,cw=N+1,cornerH=new Float32Array(cw*cw);
  for(let z=0;z<=N;z++)for(let x=0;x<=N;x++)cornerH[z*cw+x]=m.cornerHeight(x,z);
  const tileCH=tileCorners(m,cornerH,cw);
  const root=buildCliffCrown(m,tileCH);
  const mesh=root.children.find(o=>o.isMesh);
  assert.ok(mesh,'the crown mesh exists');
  const p=mesh.geometry.getAttribute('position');
  // Interior vertices of each tile (strictly inside its square): the centre of each
  // tile triangle. Corner vertices sit on tile lines shared with neighbours and
  // skirt feet hang 0.04 below the top, so neither is a clean read of the cap.
  const inside=new Map();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),tx=Math.floor(x),tz=Math.floor(z);
    if(x===tx||z===tz||x===tx+1||z===tz+1)continue;
    const k=tz*N+tx;(inside.get(k)||inside.set(k,[]).get(k)).push(y);
  }
  let rampTiles=0,crestTiles=0,skipped=0;
  for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){
    const k=z*N+x;
    if(m.tiles[k]!==TILE.MOUNTAIN||m.ledgeW[k]<.999)continue;
    if((tileCH.cut&&tileCH.cut[k]>=0)||(tileCH.clipOn&&tileCH.clipOn[k])){skipped++;continue;} // clipped rock: its lowered half is not a crest
    const b=k*4,c1=(tileCH[b]+tileCH[b+2]+tileCH[b+1])/3,c2=(tileCH[b+1]+tileCH[b+2]+tileCH[b+3])/3,topMax=Math.max(tileCH[b],tileCH[b+1],tileCH[b+2],tileCH[b+3]);
    const ys=inside.get(k)||[];
    const ramp=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]].some(([dx,dz])=>m.swRoad[(z+dz)*N+x+dx]);
    if(ramp){
      rampTiles++;
      assert.ok(ys.length>=2,`ramp-side rock tile ${x},${z} is capped, not bare (${ys.length} interior vertices)`);
      for(const y of ys)assert.ok(Math.abs(y-(c1+.03))<1e-3||Math.abs(y-(c2+.03))<1e-3,`ramp-side tile ${x},${z} is a flat cap at its own top + 0.03, got y=${y.toFixed(3)} for tile corners ${tileCH[b].toFixed(3)}..${topMax.toFixed(3)}`);
    }else if(ys.length){
      crestTiles++;
      for(const y of ys)assert.ok(y>topMax+.05,`a crest tile away from the ramp (${x},${z}) rises above its top, got y=${y.toFixed(3)} for top ${topMax.toFixed(3)}`);
    }
  }
  assert.ok(rampTiles>0,'Barrow Hills has unclipped rock tiles beside its switchback');
  assert.ok(crestTiles>rampTiles,'most crest tiles are away from the ramp and keep the raised silhouette');
  mesh.geometry.dispose();mesh.material.dispose();
});

// An edge shared by two like tiles (crest+crest, cap+cap) must not grow a face.
// The first cut only suppressed cap+cap edges, so every internal crest edge was
// welded with a vertical strip: the Barrow Hills crown jumped from 8,214 to
// 15,738 triangles and its normals were dragged into a grid pattern.
test('buildCliffCrown: edges shared by two crest tiles (or two caps) carry no skirt; the crown stays lean',()=>{
  const m=new GameMap(barrow.seed,barrow.theme,{size:barrow.size,nests:barrow.nests});
  const N=m.size,cw=N+1,cornerH=new Float32Array(cw*cw);
  for(let z=0;z<=N;z++)for(let x=0;x<=N;x++)cornerH[z*cw+x]=m.cornerHeight(x,z);
  const root=buildCliffCrown(m,tileCorners(m,cornerH,cw));
  const mesh=root.children.find(o=>o.isMesh),g=mesh.geometry;
  const tris=(g.index?g.index.count:g.getAttribute('position').count)/3;
  // main before the caps: 8,214; the caps and their hairline edges add ~3,900.
  assert.ok(tris<=12200,`crown has ${tris} triangles; internal crest edges are growing skirts again`);
  const p=g.getAttribute('position'),n=g.getAttribute('normal');
  let checked=0,minY=1;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),tx=Math.floor(x),tz=Math.floor(z),k=tz*N+tx;
    if(x===tx||z===tz||x===tx+1||z===tz+1)continue; // tile lines: corners and skirt feet
    if(m.tiles[k]!==TILE.MOUNTAIN||m.ledgeW[k]<.999)continue;
    if(Math.abs((x%1)-.5)>.25||Math.abs((z%1)-.5)>.25)continue; // triangle centres only
    checked++;minY=Math.min(minY,n.getY(i));
  }
  assert.ok(checked>500,`read ${checked} interior crest vertices`);
  assert.ok(minY>.9,`an interior crest vertex points sideways (normal Y ${minY.toFixed(3)}): a welded skirt is bending the normals`);
  mesh.geometry.dispose();mesh.material.dispose();
});
