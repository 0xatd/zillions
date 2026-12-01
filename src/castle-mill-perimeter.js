// The scout sees the same footprint that can later be restored. The mesh
// is only a marker: collision starts after the simulation accepts payment.
import {appendMillGates} from './castle-wall-walk.js';
import {appendQuietLineGates} from './castle-north-ravine.js';
export function syncMillPerimeter(a,T,vision,ravine=false){
 const g=a.game;
 if(!(ravine?g.ravineSections:g.millSections)||!a.terrain)return;
 const show=g.phase==='found'||g.map.sites[g.site]?.referenceId===(ravine?'P06':'P09');
 const key=ravine?'ravinePerimeter':'millPerimeter';let group=a.terrain.userData[key];
 if(!show&&!group)return;
 if(!group){
  group=new T.Group();a.terrain.add(group);a.terrain.userData[key]=group;
  const stone=new T.MeshStandardMaterial({color:0x83786c,roughness:.96}),brick=new T.MeshStandardMaterial({color:0x654b40,roughness:.96});
  for(const p of (ravine?appendQuietLineGates(g.map.sites.find(s=>s.referenceId==='P06'),[{id:0}],true):appendMillGates([{id:0}],true)).slice(1)){
   const section=new T.Group();section.userData.name=p.name;group.add(section);
   for(const [x,z] of p.tiles){
    const y=g.map.groundY(x+.5,z+.5),across=p.wardTiles[0][1]===p.wardTiles[1][1];
    for(let i=0;i<3;i++){
     const off=(i-1)*.32,H=(p.arch.length?[.51,.14,.28]:[.62,1.09,.84])[i];
     const b=new T.Mesh(new T.BoxGeometry(across?.31:.77,H,across?.77:.31),i===1?brick:stone);
     b.position.set(x+.5+(across?off:0),y+H/2,z+.5+(across?0:off));b.rotation.y=(i-1)*.08;b.castShadow=true;section.add(b);
    }
   }
  }
 }
 group.visible=show;if(!show)return;
 for(const section of group.children){const p=g.plots.find(v=>v.ruinSection&&v.name===section.userData.name),v=section.children[0].position;
  section.userData.plotId=p?.id;section.visible=!p?.tier&&vision.some(s=>Math.hypot(s.x-v.x,s.z-v.z)<s.radius);
 }
}
