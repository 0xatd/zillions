import {PLOT_KINDS} from './config.js';
import {assignCastleRoles,castleSiteStrategy} from './castle-site-strategy.js';
// Study-only colony fitting: NEVER flatten/clear the registered reference.
// These are Zillions playtest plots, not claims about WC3 building placement.
export function castleStudyPlots(map,site,version=2,distance=Math.hypot) {
  const N=map.size,cx=site.x,cz=site.z,taken=new Set(),streets=[];
  const key=(x,z)=>z*N+x;
  const reserve=(x,z,size,pad=1)=>{
    for(let zz=z-pad;zz<z+size+pad;zz++)for(let xx=x-pad;xx<x+size+pad;xx++)taken.add(key(xx,zz));
  };
  const plots=[{id:1,kind:'hq',x:cx-2,z:cz-2,size:4,cx,cz,tier:0,paid:0,branch:null}];
  reserve(cx-2,cz-2,4,2);
  // Reserve actual walkable paths from the HQ apron toward the outer pocket.
  // Source barriers stay intact; if a direction has no route, invent no gate.
  const start=[cx,cz+3],queue=[start],parents=new Map([[key(...start),null]]);
  for(let i=0;i<queue.length;i++) {
    const [x,z]=queue[i];
    for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
      const a=x+dx,b=z+dz,k=key(a,b);
      if(parents.has(k)||Math.hypot(a-cx,b-cz)>27||!map.isWalkable(a,b))continue;
      if(a>=cx-2&&a<cx+2&&b>=cz-2&&b<cz+2)continue;
      parents.set(k,key(x,z));queue.push([a,b]);
    }
  }
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    const targets=queue.filter(([x,z])=>Math.hypot(x-cx,z-cz)>18)
      .sort((a,b)=>(b[0]-cx)*dx+(b[1]-cz)*dz-((a[0]-cx)*dx+(a[1]-cz)*dz));
    if(!targets.length)continue;
    let k=key(...targets[0]),path=[];
    while(k!=null){const x=k%N,z=Math.floor(k/N);path.push([x+.5,z+.5]);reserve(x,z,1,1);k=parents.get(k);}
    path.reverse();for(let i=1;i<path.length;i++)streets.push([path[i-1],path[i]]);
  }
  const canFit=(x,z,size)=>{
    for(let dz=0;dz<size;dz++)for(let dx=0;dx<size;dx++)if(!map.isBuildable(x+dx,z+dz)||taken.has(key(x+dx,z+dz)))return false;
    // Camps/builders must have a walkable apron in the same local component.
    return parents.has(key(x-1,z))||parents.has(key(x+size,z))||parents.has(key(x,z-1))||parents.has(key(x,z+size));
  };
  // P18 has a single-cell neck between fitted buildings. Preserve a walking
  // route to each plot before placing the next one. This is a reservation of
  // EXISTING dry tiles, never a paved road or a carve through the source ridge.
  // Older layouts retain their original plot IDs and arrangement.
  function compactAccess(p,size) {
    const solid=(x,z)=>plots.some(b=>x>=b.x&&x<b.x+b.size&&z>=b.z&&z<b.z+b.size)
      ||(x>=p.x&&x<p.x+size&&z>=p.z&&z<p.z+size);
    const first=key(...start),q=[start],prev=new Map([[first,null]]);
    for(let i=0;i<q.length;i++){
      const [x,z]=q[i],k=key(x,z);
      if((x===p.x-1||x===p.x+size)&&z>=p.z&&z<p.z+size ||
         (z===p.z-1||z===p.z+size)&&x>=p.x&&x<p.x+size){
        const path=[];for(let j=k;j!=null;j=prev.get(j))path.push(j);return path;
      }
      for(const [dx,dz]of [[1,0],[0,1],[-1,0],[0,-1]]){
        const X=x+dx,Z=z+dz,K=key(X,Z);
        if(prev.has(K)||!parents.has(K)||solid(X,Z))continue;
        prev.set(K,k);q.push([X,Z]);
      }
    }
    return null;
  }
  const kinds=['camp_militia','camp_ranger','camp_sniper','house','farm','mill','house','farm','tower','tower','mine','house','farm','mill','tower','tower','house','farm'];
  const shoreline=version>=1&&site.referenceId==='P01';
  const ford=shoreline&&version>=2?castleSiteStrategy(map,site).primary:null;
  const gunReach=PLOT_KINDS.tower.tiers[0].range;
  if(shoreline){kinds.splice(kinds.indexOf('tower'),2);kinds.unshift('tower','tower');}
  for(const kind of kinds) {
    const size=kind.startsWith('camp_')?3:2,candidates=[];
    for(let z=cz-22;z<=cz+22;z++)for(let x=cx-22;x<=cx+22;x++) {
      const d=distance(x+size/2-cx,z+size/2-cz);if(d>22||d<6||!canFit(x,z,size))continue;
      const ideal=kind==='tower'?17:kind.startsWith('camp_')?10:13;
      const shorePost=shoreline&&plots.length<=2;
      let score=shorePost?distance(x+size/2-(cx+(plots.length===1?-5:5)),z+size/2-(cz+10)):Math.abs(d-ideal);
      if(shorePost&&ford){
        // Both legal, dry shoulders must cover the actual traversable ford
        // sample. Never adjust terrain, weapon range or route reservations.
        const X=x+size/2,Z=z+size/2,dx=X-ford.x-.5,dz=Z-ford.z-.5;
        if(Math.hypot(dx,dz)>=gunReach)score+=100;
        if((plots.length===1?dx:-dx)>=0)score+=30;
      }
      candidates.push({x,z,score});
    }
    candidates.sort((a,b)=>a.score-b.score||a.z-b.z||a.x-b.x);
    let p=candidates[0];
    if(site.referenceId==='P18') {
      p=null;
      for(const c of candidates){const route=compactAccess(c,size);if(!route)continue;
        p=c;for(const k of route)taken.add(k);break;
      }
    }
    if(!p)continue;
    plots.push({id:plots.length+1,kind,x:p.x,z:p.z,size,cx:p.x+size/2,cz:p.z+size/2,tier:0,paid:0,branch:null});reserve(p.x,p.z,size);
  }
  plots[0].plan={key:'terrain-study',label:'Terrain-fitted study',blurb:'Existing ground is preserved.',facing:0,reach:22,gates:[],streets,entrances:null,perimeters:[],natural:0,naturalShare:0,inner:false,outerWorks:0};
  return version>=1?assignCastleRoles(map,site,plots):plots;
}
