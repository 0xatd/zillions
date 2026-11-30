import {splitWardSections} from './castle-wall-walk.js';
// Authored geology for the Quiet Line, NOT a claim about original elevations.
// Aligned to P06's registered centre, not an inferred or relocated WC3 spawn.
import {TILE} from './config.js';
export function gradeQuietLine(map){
 const N=map.size,h=N-4,w=h*190/238,cx=Math.round((N-w)/2+.5618421052631579*w),cz=Math.round(2+.2657563025210084*h);
 map.quietLineCenter={x:cx,z:cz};
 for(let dz=-26;dz<=25;dz++)for(let dx=-27;dx<=23;dx++){
  const x=cx+dx,z=cz+dz,k=map.idx(x,z),v=map.tiles[k];
  if(v===TILE.WATER||v===TILE.SHALLOW)continue;
  const bowl=Math.exp(-((dx+1)**2/255+(dz+1)**2/161));
  const west=Math.exp(-((dx+12)**2/192+(dz-.40*dx-15)**2/19));
  const towers=Math.exp(-((dz+15)**2/26+(dx-1)**2/240));
  const east=Math.exp(-((dx-15)**2/17+(dz+4)**2/179));
  if((v===TILE.FOREST||v===TILE.MOUNTAIN)&&Math.max(west,towers,east)>.32){
   map.tiles[k]=TILE.MOUNTAIN;
   map.ledgeH[k]+=Math.max(4.6*west,5.2*towers,4.8*east)*(1+.11*Math.cos(dx*.53+dz*.27));
  }else if(map.isWalkable(x,z)){
   // Central headquarters bench grades down toward both approach mouths.
   map.ledgeH[k]+=1.48*bowl;
  }
 }
}
// Surveyed foundations, specified as offset from the registered post and width.
// Smooth their stone bench before the ordinary ramp grader, not by making
// surrounding cliffs passable. No building appears until paid for.
export function fitSignalBenches(map){
 const s=map.quietLineCenter; if(!s)return;
 // Relax twice because a later neighboring apron may lower the earlier pass.
 for(let pass=0;pass<3;pass++)for(const [cx,cz,size] of [[0,0,4],[-6.5,-7.5,3],[6.5,-7.5,3],[-7.5,6.5,3],[-5,-12,2],[5,-12,2],[-12,-5,2],[12,-5,2],[-13,0,2],[-15,-8,2],[8,15,2],[13,0,2],[0,13,2],[-11,7,2],[11,7,2],[-13,-11,2],[-17,-1,2],[-2,-13,2],[-10,-8,2]]){
  const x=s.x+cx-size/2,z=s.z+cz-size/2;
  let top=Infinity,ok=true;
  for(let i=0;i<size;i++)for(let j=0;j<size;j++){ok&&=map.isBuildable(x+i,z+j);top=Math.min(top,map.ledgeH[map.idx(x+i,z+j)]);}
  if(!ok)continue;
  // Lowest approach that can reach this pad at the permitted rise sets the
  // level for its entire foundation. Existing clear openings remain unchanged.
  for(let j=-12;j<size+12;j++)for(let i=-12;i<size+12;i++){
    const d=Math.max(-i,0,i-size+1)+Math.max(-j,0,j-size+1);
    if(!d||!map.isWalkable(x+i,z+j))continue;
    top=Math.min(top,map.ledgeH[map.idx(x+i,z+j)]+.22*d)
  }
  for(let i=0;i<size;i++)for(let j=0;j<size;j++)map.ledgeH[map.idx(x+i,z+j)]=top;
 }
}

// Candidate build line only. The simulation must explicitly opt into these
// cells as individually paid, destructible sections; never bake them into rock.
export function quietLineDefenseBlueprint(site){
 if(site?.referenceId!=='P06')return [];
 const runs=[['signal-cut',-2,-17,1,0,3,1],['convoy-road',-20,-8,0,1,10,4],['east-saddle',14,5,0,1,8,3]];
 return runs.flatMap(([ward,x,z,dx,dz,n,door])=>Array.from({length:n},(_,i)=>({ward,x:site.x+x+i*dx,z:site.z+z+i*dz,kind:(i===door||i===door+1)?'gate':'wall'})))
}

export function appendQuietLineGates(site,plots,individual=false){
 const cells=quietLineDefenseBlueprint(site);
 for(const [ward,name,dx,dz] of [['signal-cut','High Signal Gate',0,1],['convoy-road','Convoy Road Gate',1,0],['east-saddle','Switchback Gate',-1,0]]){
  const run=cells.filter(c=>c.ward===ward);if(!run.length)continue;
  const tiles=run.map(c=>[c.x,c.z]),arch=run.filter(c=>c.kind==='gate').map(c=>[c.x,c.z]),gate=arch[0],[x,z]=gate;
  const wallWalk=run.filter(c=>c.kind==='wall').map(c=>[c.x,c.z,dx,dz]);
  plots.push({id:1+Math.max(...plots.map(p=>p.id)),kind:'wall',role:'rampart',name,x,z,size:1,cx:x+.5,cz:z+.5,anchor:gate,tiles,gate,arch,wallWalk,tier:0,paid:0,branch:null});
 }
 return individual?splitWardSections(plots,3):plots;
}
