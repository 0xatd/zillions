import { nodeRoute } from './lanes.js';

// Regional locations are authored adaptations, not recovered Warcraft spawn tiles.
// Only the three inland regions have recorded engagements; shore/north/east
// are Zillions interpretations of recorded landings and columns.
export const STRONGHOLDS = [
  {name:'The Ashen Anchorage', uv:[.09,.09], hp:2, type:'runner'},
  {name:'Cinderwatch Redoubt', uv:[.16,.20], hp:3, type:'spitter'},
  {name:'The Hollow Foundry', uv:[.40,.43], hp:3, type:'brute'},
  {name:'Crownfall Array', uv:[.70,.06], hp:5, type:'caller'},
  {name:'Briar Signal Nest', uv:[.66,.21], hp:4, type:'spitter'},
  {name:'Eastern Breachworks', uv:[.94,.46], hp:4, type:'sieger'},
  {name:'Westmere Crossing', uv:[.10,.52], hp:2, type:'runner'},
  {name:'The Broken Weir', uv:[.60,.48], hp:3, type:'spitter'},
  {name:'Kilnwatch', uv:[.30,.66], hp:3, type:'brute'},
  {name:'Reedfall Beacon', uv:[.76,.68], hp:3, type:'caller'},
  {name:'Saltwind Battery', uv:[.16,.87], hp:3, type:'sieger'},
  {name:'Blackfen Causeway', uv:[.57,.89], hp:2, type:'runner'},
];

// Never put a required objective on an island or on a selectable town lot.
export function fortressTiles(map){
  const n=map.size, accessible=new Uint8Array(n*n), queue=new Int32Array(n*n);
  const site=map.sites[0], start=(site.z|0)*n+(site.x|0);
  let tail=1; queue[0]=start;accessible[start]=1;
  for(let i=0;i<tail;i++){
    const k=queue[i],x=k%n,z=(k/n)|0;
    for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]){
      const a=x+dx,b=z+dz,j=b*n+a;
      if(map.inBounds(a,b)&&!accessible[j]&&map.isWalkable(a,b)){accessible[j]=1;queue[tail++]=j;}
    }
  }
  const h=n-4,w=h*190/238,left=(n-w)/2,used=[];
  for(const {uv:[u,v]} of STRONGHOLDS){
    const tx=left+u*w,tz=2+v*h; let best=null,score=Infinity;
    for(let i=0;i<tail;i++){
      const k=queue[i],x=k%n,z=(k/n)|0,d=(tx-x-.5)**2+(tz-z-.5)**2;
      if(d>=score||!map.isBuildable(x,z)||map.sites.some(s=>Math.hypot(s.x-x,s.z-z)<16)||used.some(([a,b])=>Math.hypot(a-x,b-z)<18))continue;
      if(![[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>map.isWalkable(x+a,z+b)))continue;
      best=[x,z];score=d;
    }
    if(!best)throw Error('Missing accessible Iron Rain stronghold');
    used.push(best);
  }
  return used;
}

// The local fronts launch together so a newly founded Keep can meet an actual
// attack. Distant regions retain their staggered slots and repeat cadence.
export function scheduleCastleOpening(nests, graph, cityGi) {
  const fronts = [];
  for (const nest of nests) {
    if (!nest.alive || nest.offMap) continue;
    const route = nodeRoute(graph, nest.gi, cityGi);
    if (!route) continue;
    const distance = route.slice(1).reduce((total, to, i) =>
      total + graph.cost.get(`${route[i]}:${to}`), 0);
    fronts.push({ nest, distance });
  }
  fronts.sort((a, b) => a.distance - b.distance || a.nest.id - b.nest.id);
  for (const [index, { nest }] of fronts.entries()) {
    nest.musterT = index < 2 ? 30 : 30 + (index - 1) * 28;
  }
  return fronts[0]?.nest;
}
