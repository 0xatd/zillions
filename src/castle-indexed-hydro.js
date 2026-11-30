// Source-derived hydrology from CCD screenshot groups 02 and 05 (2026-11-28).
// u/v are normalized minimap coordinates, north at v=0. Bounds and heights are
// registered adaptations, not recovered Warcraft mesh coordinates.
import { ISLAND_SHORE, ISLAND_GROVE, inIslandWindow } from './castle-island-shore.js';
import { TILE, TILE_INFO } from './config.js';

const islandSource='05/ccd-north-bay-open-water-rocks-02_12-35-40.png';
const fortressSource='02/ccd-mid-east-river-fortress-overview-02_11-52-30.png';
const shoreSource='02/ccd-mid-east-river-fortress-shore-04_11-52-40.png';
const sideSource='02/ccd-mid-east-river-fortress-west-angle-03_11-52-38.png';
export const CASTLE_HYDRO_ANCHORS = Object.freeze({
 islandFloor:[.329,.045], islandMouth:[.329,.077], islandStrip:[.329,.099], islandShore:[.329,.122],
 fortressFloor:[.578,.359], fortressNorthApproach:[.554,.329], fortressLowerTongue:[.608,.413],
 easternShallowApproach:[.652,.423], waterfallLip:[.636,.3635], waterfallPool:[.635,.383],
});

// Explicit surface ownership, in painting order: the main channel, then dry
// shelves, then isolated deep pools. No untagged bay water becomes traversable.
export const CASTLE_HYDRO_SURFACES = [
 {id:'north-island-sand',kind:'sand',source:'05/ccd-north-bay-island-towers-overview-03_12-35-42.png',polygon:ISLAND_SHORE,
  note:'Open oval island beach and curved south-facing mouth; clip 10 shows no dry islet to its southeast.'},
 {id:'north-island-shallow-strip',kind:'shallow',source:islandSource,
  polygon:[[.320,.074],[.337,.074],[.340,.079],[.338,.086],[.335,.095],[.336,.102],[.340,.111],[.345,.119],[.339,.124],[.319,.125],[.317,.119],[.322,.110],[.323,.101],[.321,.093],[.317,.084]],
  note:'Only narrow south-facing submerged approach is traversable. Alex confirms deep water on both sides.'},
 {id:'mideast-channel-shallows',kind:'shallow',source:fortressSource,
  polygon:[[.505,.323],[.529,.325],[.552,.330],[.578,.329],[.604,.334],[.630,.340],[.649,.360],[.660,.386],[.663,.411],[.656,.434],[.637,.447],[.605,.450],[.579,.441],[.554,.434],[.533,.417],[.516,.395],[.503,.374],[.498,.346]],
  note:'Pale channel bed with ground units; dry shelves and deep lower pools override this enclosing footprint below.'},
 {id:'mideast-main-peninsula',kind:'grass',source:fortressSource,
  polygon:[[.548,.332],[.569,.337],[.591,.333],[.612,.339],[.627,.349],[.632,.361],[.624,.372],[.627,.383],[.615,.395],[.592,.397],[.574,.390],[.552,.395],[.535,.382],[.530,.366],[.539,.352]],
  note:'Broad irregular upper grass floor, not a rectangular tower grid. Northern neck remains dry.'},
 {id:'mideast-lower-tongue',kind:'grass',source:shoreSource,
  polygon:[[.605,.386],[.617,.390],[.631,.395],[.638,.408],[.635,.426],[.622,.436],[.608,.432],[.595,.437],[.580,.429],[.578,.416],[.586,.406],[.598,.401]],
  note:'Connected southern/eastern defended tongue, clearly distinct from upper floor and outer shallows.'},
 // Clip 04 +10s: water falls FROM a rock-and-tree back into a small
 // enclosed pool. The previous broad shallow-channel stamp put the lip
 // two units above walkable water and made the entire bank a submerged ford.
 {id:'mideast-pool-bank',kind:'grass',source:'clip04 +10s; group02 overview02',
  polygon:[[.621,.357],[.639,.355],[.651,.363],[.655,.375],[.652,.391],[.645,.398],[.632,.400],[.622,.395],[.617,.384],[.616,.370]],
  note:'Dry walkable southern/eastern apron around the lower pool; outer channel still open.'},
 {id:'mideast-fall-headwall',kind:'bedrock',source:'clip04 +10s; group02 overview02',
  polygon:[[.625,.354],[.634,.349],[.644,.353],[.651,.360],[.651,.368],[.646,.372],[.641,.369],[.630,.366],[.625,.364]],
  note:'Blocked rock carries the high fall lip; not a floating sheet above a walkable floor.'},
 {id:'mideast-fall-east-evergreens',kind:'forest',source:'clip04 +10s; group02 overview02',
  polygon:[[.647,.365],[.652,.362],[.655,.366],[.655,.376],[.653,.382],[.649,.385],[.648,.380],[.650,.375]],
  note:'Dense tree strip alongside the eastern pool edge; southern margin stays open.'},
 {id:'mideast-waterfall-pool',kind:'deep',source:sideSource,
  polygon:[[.629,.365],[.643,.367],[.649,.377],[.645,.389],[.634,.393],[.624,.386],[.624,.375]],
  note:'Dark-blue receiving pool below the eastern waterfall. Not the pale walkable river approach.'},
 {id:'mideast-southwest-pool',kind:'deep',source:sideSource,
  polygon:[[.551,.390],[.571,.391],[.588,.397],[.589,.407],[.578,.415],[.559,.416],[.546,.409],[.541,.399]],
  note:'Blue inlet between upper floor and lower defended tongue; preserve the east-side land neck.'},
];

export const CASTLE_HYDRO_RELIEF = [
 {id:'indexed-island-low-beach',kind:'shelf',height:.32,polygon:CASTLE_HYDRO_SURFACES[0].polygon,source:islandSource,note:'Low sandy island, not a high fortress plateau.'},
 {id:'indexed-mideast-upper-floor',kind:'shelf',height:2.1,polygon:CASTLE_HYDRO_SURFACES[3].polygon,source:fortressSource,note:'Upper grass platform over the shallow channel.'},
 {id:'indexed-mideast-lower-floor',kind:'shelf',height:1.25,polygon:CASTLE_HYDRO_SURFACES[4].polygon,source:shoreSource,note:'Lower tongue joins upper floor through the eastern neck.'},
];

// Connected polyline faces are renderer input, not decorative mountain props.
// Open north neck and eastern/southern ramp intervals are intentionally absent.
export const CASTLE_HYDRO_CLIFFS = [
 {id:'mideast-west-brow',source:fortressSource,top:2.1,bottom:.04,
  points:[[.541,.350],[.532,.365],[.537,.379],[.551,.391],[.572,.386]],width:.004,
  note:'Continuous grass-topped west cliff; ramp north of its first point remains open.'},
 {id:'mideast-upper-south-brow',source:sideSource,top:2.1,bottom:-.45,
  points:[[.551,.391],[.568,.389],[.586,.395],[.599,.395]],width:.003,
  note:'South-facing upper wall above pool. Stops before the land neck.'},
 {id:'mideast-tongue-south-brow',source:shoreSource,top:1.25,bottom:.04,
  points:[[.585,.424],[.595,.433],[.608,.429],[.622,.432]],width:.003,
  note:'Low irregular southern rock lip, leaves the eastern sloping approach open.'},
];
export const CASTLE_HYDRO_RAMPS = [
 {id:'mideast-north-neck',source:fortressSource,points:[[.554,.321],[.556,.337],[.560,.350]],width:.010,low:.04,high:2.1,
  confidence:'estimated approach; exact pitch not recoverable from stills'},
 {id:'mideast-eastern-tongue-ramp',source:shoreSource,points:[[.650,.431],[.638,.424],[.625,.416]],width:.009,low:.04,high:1.25,
  confidence:'estimated low route at open eastern tongue; do not interpret as an exact Warcraft ramp'},
];
export const CASTLE_HYDRO_WATER = [
 {id:'north-bay',polygon:[[.25,0],[.41,0],[.41,.13],[.25,.13]],surfaceY:.02,shallowBedY:-.10,deepBedY:-.65},
 {id:'mideast-shallows',polygon:CASTLE_HYDRO_SURFACES[2].polygon,surfaceY:.10,shallowBedY:-.04,deepBedY:-.65},
];
export const CASTLE_HYDRO_WATERFALLS = [
 {id:'mideast-fall',source:fortressSource,lip:[[.630,.362],[.642,.365]],foot:[[.629,.378],[.642,.382]],topY:2.0,bottomY:.10,
  note:'Steep eastern cascade into explicit deep pool; visual water sheet does not create a walkable connection.'},
];

export function castleHydroContains(u,v,polygon) {
 let inside=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const [x,y]=polygon[i],[a,b]=polygon[j];
  if((y>v)!==(b>v)&&u<(a-x)*(v-y)/(b-y)+x)inside=!inside;
 }
 return inside;
}
export function castleHydroPoint(u,v,size) {
 const H=size-4,W=H*190/238,L=(size-W)/2;
 return [Math.floor(L+u*W),Math.floor(2+v*H)];
}
function lineDistance(u,v,points) {
 let d=Infinity;
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,e]=points[i],dx=c-a,dz=e-b;
  const t=Math.max(0,Math.min(1,((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz)));
  d=Math.min(d,Math.hypot(u-a-t*dx,v-b-t*dz));
 }return d;
}

// Must run after source-raster classification, before common relief and site
// fitting. Require a real wet/walkable/nonbuildable tile from integration. We
// explicitly refuse the old 'make it dry PATH' workaround.
export function applyCastleIndexedHydroSurface(map,{shallowTile=TILE.SHALLOW}={}) {
 if(!Number.isInteger(shallowTile)||!TILE_INFO[shallowTile]?.walk||TILE_INFO[shallowTile]?.build||shallowTile===TILE.WATER)
  throw new Error('Indexed hydrology requires a dedicated walkable, nonbuildable SHALLOW tile');
 const N=map.size,H=N-4,W=H*190/238,L=(N-W)/2;
 map.referenceHydroSurface=new Uint8Array(N*N);
 map.referenceHydroCliff=new Uint8Array(N*N);
 map.referenceIslandRecoveredSea=new Set();
 map.referenceShallow=new Uint8Array(N*N);
 map.referenceWaterY=new Float32Array(N*N);map.referenceWaterY.fill(NaN);
 for(let z=2;z<N-2;z++)for(let x=Math.ceil(L);x<L+W;x++){
  const k=z*N+x,u=(x+.5-L)/W,v=(z+.5-2)/H;
  // Clear the jagged northwest/east raster pixels only in the filmed island
  // window. The primary shoreline and the explicit ford are stamped next.
  if(inIslandWindow(u,v)){
   if(map.tiles[k]!==TILE.WATER&&!castleHydroContains(u,v,ISLAND_SHORE)
      &&!castleHydroContains(u,v,CASTLE_HYDRO_SURFACES[1].polygon))map.referenceIslandRecoveredSea.add(k);
   map.tiles[k]=TILE.WATER;map.elev[k]=.12;
  }
  for(let i=0;i<CASTLE_HYDRO_SURFACES.length;i++){
   const f=CASTLE_HYDRO_SURFACES[i];if(!castleHydroContains(u,v,f.polygon))continue;
   if(f.existingLandOnly&&(map.tiles[k]===TILE.WATER||map.tiles[k]===TILE.FOREST||map.tiles[k]===TILE.MOUNTAIN))continue;
   map.tiles[k]=f.kind==='shallow'?shallowTile:f.kind==='deep'?TILE.WATER:f.kind==='sand'?TILE.SAND:f.kind==='bedrock'?TILE.MOUNTAIN:f.kind==='forest'?TILE.FOREST:TILE.GRASS;
   map.elev[k]=f.kind==='deep'?-.35:f.kind==='shallow'?.18:.43;
   map.referenceHydroSurface[k]=i+1;map.referenceShallow[k]=f.kind==='shallow'?1:0;
  }
  // The persistent northeastern stand is clearly present before and after the
  // south tower rows. Only its dense core is impassable; keep a clear apron.
  if(map.referenceHydroSurface[k]===1 && castleHydroContains(u,v,ISLAND_GROVE))map.tiles[k]=TILE.FOREST;
  for(let i=0;i<CASTLE_HYDRO_CLIFFS.length;i++){
   const f=CASTLE_HYDRO_CLIFFS[i];
   if(lineDistance(u,v,f.points)>f.width)continue;
   // Preserve the low channel and pools; face collision lies on dry shelf.
   if(map.tiles[k]!==TILE.GRASS)continue;
   map.tiles[k]=TILE.MOUNTAIN;map.elev[k]=.43;map.referenceHydroCliff[k]=i+1;
  }
  if(map.tiles[k]===shallowTile||map.tiles[k]===TILE.WATER){
   for(const f of CASTLE_HYDRO_WATER)if(castleHydroContains(u,v,f.polygon))map.referenceWaterY[k]=f.surfaceY;
  }
 }
 map.referenceHydroWaterfalls=CASTLE_HYDRO_WATERFALLS;
}

// Run after the shared relief pass. This owns wet-bed heights and the explicit
// cliff tops; do not let the common shelf MAX operation lift shallow water into
// dry ground. Renderer must read referenceWaterY separately from bed height.
export function applyCastleIndexedHydroHeights(map) {
 if(!map.referenceHydroSurface)throw new Error('Apply hydrology surfaces before hydrology heights');
 const N=map.size,H=N-4,W=H*190/238,L=(N-W)/2;
 for(let z=2;z<N-2;z++)for(let x=Math.ceil(L);x<L+W;x++){
  const k=z*N+x,u=(x+.5-L)/W,v=(z+.5-2)/H;
  if(map.referenceShallow[k]){
   map.ledgeH[k]=v<.13?-.10:-.04;map.ledgeW[k]=1;
  }else if(map.referenceHydroSurface[k] && CASTLE_HYDRO_SURFACES[map.referenceHydroSurface[k]-1].kind==='bedrock'){
   map.ledgeH[k]=2.0;map.ledgeW[k]=1;
  }else if(map.referenceHydroCliff[k]){
   map.ledgeH[k]=CASTLE_HYDRO_CLIFFS[map.referenceHydroCliff[k]-1].top;map.ledgeW[k]=1;
  }else if(map.referenceHydroSurface[k]===1){
   // The indexed island is a beach, not a generic raised PATH patch.
   map.ledgeH[k]=.32;map.ledgeW[k]=1;
  }
 }
 // Smooth only traversable wet/dry connections, never the cliff silhouette.
 // Integration can replace this with its shared ramp compiler; retain the
 // explicit <=.22 grade so a shoreline doesn't become a vertical actor step.
 for(let pass=0;pass<24;pass++){
  let changed=false;
  for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){
   const k=z*N+x;if(!map.referenceHydroSurface[k]||!map.isWalkable(x,z))continue;
   let h=map.ledgeH[k];
   for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]])if(map.isWalkable(x+dx,z+dz))h=Math.min(h,map.ledgeH[k+dz*N+dx]+.22);
   if(h<map.ledgeH[k]-1e-6){map.ledgeH[k]=h;changed=true;}
  }if(!changed)break;
 }
}
