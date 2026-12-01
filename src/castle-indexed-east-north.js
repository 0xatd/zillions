// Indexed November 28 screenshots: connected center-north/eastern landforms.
// u east / v south on the 190x238 minimap. Heights are relative art units.
// No spawn rules, resource yield, player tower collision or water reclassification.
import { TILE } from './config.js';

const source=(group,file)=>`${group}/${file}.png`;
const CN='09-alex-built-center-north',E='10-alex-built-east-of-mideast';
const ravine=source(CN,'ccd-center-north-base-and-ravine-lane-04_12-58-13');
const grid=source(CN,'ccd-center-north-tower-grid-02_12-58-10');
const cove=source(CN,'ccd-center-north-forward-tower-cove-09_12-58-19');
const east=source(E,'ccd-east-mideast-base-and-east-approach-07_13-15-54');
const village=source(E,'ccd-east-mideast-east-house-village-14_13-28-59');
const center=source('07-enemy-spawn-map-center','ccd-enemy-spawn-map-center-attackers-01_13-05-35');

// These are the visible rock faces, not the full projected shadow of a tall
// cliff. Narrow faces leave each independently traced approach open. A continuous
// face may cross grass-classified minimap pixels: that is a deliberate correction.
export const CASTLE_INDEXED_EAST_NORTH_FACES = [
 {id:'indexed-cn-cleft-west-face',source:ravine,height:3.65,
  polygon:[[.603,.215],[.611,.218],[.614,.233],[.621,.248],[.618,.263],[.621,.278],[.614,.286],[.607,.271],[.610,.252],[.603,.236]],
  note:'Continuous wooded lip east of the built base; no shortcut across the cleft.'},
 {id:'indexed-cn-cleft-east-face',source:ravine,height:3.15,
  polygon:[[.632,.210],[.641,.213],[.646,.232],[.641,.249],[.649,.262],[.644,.278],[.636,.280],[.639,.263],[.632,.25],[.636,.232]],
  note:'Stepped opposite bank, separate from the low dark cleft and eastern open camp.'},
 {id:'indexed-cn-south-cove-face',source:cove,height:2.95,
  polygon:[[.539,.322],[.552,.322],[.565,.328],[.583,.327],[.599,.332],[.605,.338],[.595,.343],[.579,.337],[.562,.339],[.548,.333],[.54,.333]],
  note:'Grass-topped south-facing coastal wall; actual water boundary stays with hydrology.'},
 {id:'indexed-central-camp-east-face',source:center,height:2.65,
  polygon:[[.416,.392],[.424,.394],[.43,.408],[.429,.425],[.439,.439],[.438,.45],[.43,.447],[.422,.431],[.423,.414],[.418,.403]],
  note:'Tiered continuous eastern wall of recessed camp; southern exit is outside footprint.'},
 {id:'indexed-east-upper-south-face',source:east,height:3.1,
  polygon:[[.684,.275],[.699,.277],[.71,.285],[.724,.283],[.741,.287],[.747,.296],[.739,.300],[.724,.291],[.710,.293],[.698,.285],[.683,.283]],
  note:'Upper defended shelf southern brow; raised crossing gap handled separately.'},
 {id:'indexed-east-inset-north-face',source:east,height:2.6,
  polygon:[[.754,.249],[.766,.247],[.782,.251],[.795,.257],[.797,.268],[.789,.272],[.787,.261],[.774,.257],[.759,.258]],
  note:'North/east horseshoe wall around inset fenced plot, not a closed circular pad.'},
 {id:'indexed-east-inset-west-face',source:east,height:2.65,
  polygon:[[.751,.256],[.759,.260],[.758,.274],[.766,.281],[.764,.287],[.753,.283],[.749,.269]],
  note:'Short west step of inset plot. Southern mouth remains open to lower east route.'},
 {id:'indexed-east-route-spine',source:east,height:2.5,
  polygon:[[.798,.263],[.809,.263],[.816,.269],[.816,.281],[.825,.286],[.823,.294],[.812,.289],[.808,.278],[.798,.274]],
  note:'Wooded rock spine between inset plot and the broad eastern grass approach.'},
 {id:'indexed-east-village-south-face',source:village,height:2.5,
  polygon:[[.684,.333],[.696,.338],[.712,.34],[.723,.345],[.737,.344],[.747,.35],[.742,.356],[.725,.351],[.712,.348],[.695,.347],[.683,.341]],
  note:'Village terrace drops south to lower route; settlement structures are metadata only.'},
];

export const CASTLE_INDEXED_EAST_NORTH_FLOORS = [
 {id:'indexed-cn-base-core',source:grid,height:2.15,
  polygon:[[.509,.236],[.541,.229],[.574,.232],[.598,.247],[.602,.268],[.584,.284],[.553,.282],[.533,.270],[.510,.263]],
  note:'Broad irregular built grass floor between wooded fingers, not a founding circle.'},
 {id:'indexed-cn-eastern-camp-floor',source:ravine,height:1.45,
  polygon:[[.650,.234],[.675,.228],[.696,.242],[.696,.263],[.678,.277],[.651,.270]],
  note:'Lower approach east of the cleft, distinct from the higher built floor.'},
 {id:'indexed-cn-cove-landward-step',source:cove,height:1.35,
  polygon:[[.501,.307],[.518,.302],[.535,.310],[.54,.325],[.529,.34],[.511,.337],[.50,.324]],
  note:'Small low landward pocket at the cove; leave river cells untouched.'},
 {id:'indexed-central-camp-floor',source:center,height:.55,
  polygon:[[.376,.395],[.401,.391],[.415,.404],[.42,.428],[.411,.449],[.39,.454],[.378,.433]],
  note:'Recessed dirt/grass attack-camp clearing; no units or spawn timer created.'},
 {id:'indexed-east-upper-floor',source:east,height:2.55,
  polygon:[[.673,.241],[.696,.234],[.723,.236],[.741,.249],[.745,.271],[.731,.283],[.708,.279],[.687,.274],[.674,.26]],
  note:'Connected upper defended shelf, with room behind the cliff lip.'},
 {id:'indexed-east-inset-floor',source:east,height:1.15,
  polygon:[[.762,.261],[.775,.258],[.786,.266],[.787,.28],[.779,.289],[.768,.286],[.76,.276]],
  note:'Inset resource-plot floor below the upper shelf; plot yield remains unknown.'},
 {id:'indexed-east-lower-approach',source:east,height:.6,
  polygon:[[.830,.258],[.854,.256],[.871,.274],[.866,.300],[.844,.313],[.819,.305],[.824,.289]],
  note:'Broad lower eastern grass approach wraps around the separate wooded spine.'},
 {id:'indexed-east-village-floor',source:village,height:1.75,
  polygon:[[.680,.307],[.703,.302],[.728,.310],[.747,.327],[.74,.343],[.715,.344],[.696,.337],[.679,.328]],
  note:'Timber-house village floor, connected but distinct from earlier upper shelf.'},
];

// Centerlines traced along visible dirt/ramp openings. Radius is in world tiles,
// not a guessed WC3 width. No unrelated mountains/deep water are cut for pathfinding.
export const CASTLE_INDEXED_EAST_NORTH_ROUTES = [
 {id:'indexed-cn-north-entrance',source:grid,width:1.8,
  points:[[.564,.209],[.56,.22],[.567,.237],[.57,.255]],note:'North dirt entrance through wooded fingers.'},
 {id:'indexed-cn-south-loop',source:source(CN,'ccd-center-north-tower-funnel-05_12-58-15'),width:2,
  points:[[.51,.274],[.534,.288],[.558,.296],[.581,.291],[.605,.293],[.624,.297],[.65,.292]],note:'Open lower junction around cleft end, not a cut through its central wall.'},
 {id:'indexed-east-inset-south-entry',source:east,width:1.6,
  points:[[.775,.279],[.78,.293],[.798,.305],[.821,.307],[.842,.3]],note:'Southern mouth of inset plot joins lower east approach around wooded outcrop.'},
 {id:'indexed-east-outer-lane',source:source(E,'ccd-east-mideast-towers-and-path-18_13-29-03'),width:2,
  points:[[.855,.25],[.865,.272],[.86,.296],[.848,.315],[.829,.329],[.812,.35]],note:'Winding eastern lower road; explicitly separate from shelf top.'},
 {id:'indexed-village-east-approach',source:village,width:1.8,
  points:[[.708,.327],[.734,.33],[.76,.343],[.787,.35],[.812,.35]],note:'Visible village street joins open east approach rather than cutting south cliff.'},
];

// Keep relative-height basins ahead of shelves and true faces last.
export const CASTLE_INDEXED_EAST_NORTH_RELIEF = [
 {id:'indexed-cn-cleft-floor',source:ravine,kind:'basin',height:.08,
  polygon:[[.617,.209],[.632,.211],[.636,.232],[.631,.25],[.638,.266],[.632,.283],[.621,.282],[.624,.264],[.62,.251],[.624,.231]],
  note:'Low dark cleft between banks. This does not imply the cleft floor is walkable.'},
 ...CASTLE_INDEXED_EAST_NORTH_FLOORS.map(f=>({...f,kind:f.id==='indexed-central-camp-floor'?'basin':'shelf'})),
 ...CASTLE_INDEXED_EAST_NORTH_FACES.map(f=>({...f,kind:'ridge'})),
];

export const CASTLE_INDEXED_EAST_NORTH_LANDMARKS = [
 {id:'indexed-east-raised-crossing',kind:'raised-crossing',source:east,
  endpoints:[[.696,.294],[.721,.274]],width:2.4,deckHeight:2.45,
  note:'Visible arched stone crossing joins upper sides. Deck/underpass renderer required; do not use a flat dirt replacement. Ownership/buildability not established.'},
 {id:'indexed-east-inset-resource-pocket',kind:'fenced-plot',source:east,point:[.774,.272],resourceValue:null,
  note:'Enclosed lower plot is visible; fence is not automatically collision.'},
 {id:'indexed-east-village',kind:'settlement',source:village,point:[.715,.324],
  note:'Fixed-looking house cluster in footage; use futuristic structural vocabulary, do not copy models or player towers.'},
 {id:'indexed-central-camp',kind:'camp-observation',source:center,point:[.400,.42],
  note:'Attackers visible in screenshot. No claim that a still proves unit creation or exact timing.'},
];

export function castleIndexedEastNorthContains(u,v,polygon){
 let yes=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const[a,b]=polygon[i],[c,d]=polygon[j];
  if((b>v)!==(d>v)&&u<(c-a)*(v-b)/(d-b)+a)yes=!yes;
 }return yes;
}
function nearRoute(x,z,points,radius){
 for(let i=1;i<points.length;i++){
  const[a,b]=points[i-1],[c,d]=points[i],dx=c-a,dz=d-b,l=dx*dx+dz*dz;
  const t=l?Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l)):0;
  if(Math.hypot(x-a-t*dx,z-b-t*dz)<=radius)return true;
 }return false;
}

export function applyCastleIndexedEastNorthSurface(map){
 const N=map.size,H=N-4,W=H*190/238,L=(N-W)/2;
 map.referenceIndexedEastNorthFace=new Uint8Array(N*N);
 map.referenceIndexedEastNorthFloor=new Uint8Array(N*N);
 map.referenceIndexedEastNorthRoute=new Uint8Array(N*N);
 const routes=CASTLE_INDEXED_EAST_NORTH_ROUTES.map(f=>({...f,world:f.points.map(([u,v])=>[L+u*W,2+v*H])}));
 for(let z=2;z<N-2;z++)for(let x=Math.ceil(L);x<L+W;x++){
  const k=z*N+x;if(map.tiles[k]===TILE.WATER)continue;
  const u=(x+.5-L)/W,v=(z+.5-2)/H;
  // Clear only dry forest-classified pixels inside observed grassy interior.
  // Existing rock isn't erased by a broad floor projection.
  for(let i=0;i<CASTLE_INDEXED_EAST_NORTH_FLOORS.length;i++)if(castleIndexedEastNorthContains(u,v,CASTLE_INDEXED_EAST_NORTH_FLOORS[i].polygon)){
   if(map.tiles[k]===TILE.FOREST){map.tiles[k]=TILE.GRASS;map.elev[k]=.43;}
   map.referenceIndexedEastNorthFloor[k]=i+1;break;
  }
  for(let i=0;i<CASTLE_INDEXED_EAST_NORTH_FACES.length;i++)if(castleIndexedEastNorthContains(u,v,CASTLE_INDEXED_EAST_NORTH_FACES[i].polygon)){
   map.tiles[k]=TILE.MOUNTAIN;map.elev[k]=.43;map.referenceIndexedEastNorthFace[k]=i+1;break;
  }
  for(let i=0;i<routes.length;i++)if(nearRoute(x+.5,z+.5,routes[i].world,routes[i].width)){
   // Source-traced openings beat uncertain projected face tips. Do not erase
   // unrelated pre-existing rock or reclassify water to force connectivity.
   if(map.tiles[k]!==TILE.MOUNTAIN||map.referenceIndexedEastNorthFace[k]){
    map.tiles[k]=TILE.PATH;map.elev[k]=.43;map.referenceIndexedEastNorthRoute[k]=i+1;map.referenceIndexedEastNorthFace[k]=0;
   }
  }
 }
 map.referenceIndexedEastNorthLandmarks=CASTLE_INDEXED_EAST_NORTH_LANDMARKS;
}
