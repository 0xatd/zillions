// Northwest-only additions to the source-registered terrain study.
// u points east and v south. Bounds are estimated from the main view and its
// minimap camera box; heights are Zillions art units, not recovered WC3 units.
// Feed these through applyCastleRelief: ridge polygons may retype existing
// barriers ONLY. They must never close the visible paths between these forms.
import { TILE } from './config.js';

// The minimap's dark West Waygate icon was classified as a lake. The main view
// at 3967.921 shows dry grass under the waygate and its surrounding tree ring.
// Correct only water-classified cells inside the directly visible platform;
// keep every forest barrier and all shoreline outside this polygon unchanged.
export const CASTLE_NW_SURFACE_CORRECTIONS = [{
  id: 'nw-waygate-dry-platform', time: 3967.921, from: TILE.WATER, to: TILE.GRASS,
  polygon: [[.157,.39],[.195,.392],[.215,.41],[.225,.44],[.211,.466],[.177,.463],[.148,.444],[.145,.412]],
  note: 'Visible grass platform, not water. The waygate minimap icon is not surface evidence.',
}];

const contains = (u,v,p) => {
  let result=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [x,y]=p[i],[xx,yy]=p[j];
    if((y>v)!==(yy>v)&&u<(xx-x)*(v-y)/(yy-y)+x)result=!result;
  }
  return result;
};
// Call after raster classification and before applyCastleRelief / site fitting.
export function applyCastleNwSurfaceCorrections(map) {
  const N=map.size,H=N-4,W=H*190/238,left=(N-W)/2;
  map.referenceNwSurface ??= new Uint8Array(N*N);
  for(let z=2;z<N-2;z++)for(let x=Math.ceil(left);x<left+W;x++){
    const k=z*N+x,u=(x+.5-left)/W,v=(z+.5-2)/H;
    for(const f of CASTLE_NW_SURFACE_CORRECTIONS)if(map.tiles[k]===f.from&&contains(u,v,f.polygon)){
      map.tiles[k]=f.to;map.elev[k]=.43;map.referenceNwSurface[k]=1;
    }
  }
}

export const CASTLE_NW_RELIEF = [
  {
    id: 'nw-coastal-bluff', time: 917.571, kind: 'ridge', height: 2.7,
    polygon: [[.164,.084],[.18,.079],[.198,.083],[.219,.076],[.231,.089],[.217,.111],[.192,.108],[.177,.097]],
    note: 'Tree-topped rock spur south of the north shore path, also visible during the reverse pan at 1614.571. Keep the coastal path north of it open.',
  },
  {
    id: 'nw-channel-west-spur', time: 925.571, kind: 'ridge', height: 3.1,
    polygon: [[.064,.151],[.077,.153],[.085,.17],[.09,.186],[.086,.211],[.071,.22],[.059,.207],[.067,.187]],
    note: 'Narrow north-south rock finger west of the pale recessed channel. Complements, rather than replaces, the earlier channel and east-bank relief.',
  },
  {
    id: 'nw-coast-approach-west-wall', time: 6393.463, kind: 'ridge', height: 2.85,
    polygon: [[.049,.105],[.071,.108],[.084,.102],[.101,.103],[.111,.115],[.102,.13],[.077,.132],[.057,.122]],
    note: 'Stepped wooded cliff west of the northbound coastal approach. The route between the west and east rock masses stays at its existing width.',
  },
  {
    id: 'nw-coast-approach-east-wall', time: 6393.463, kind: 'ridge', height: 3.2,
    polygon: [[.158,.081],[.177,.084],[.185,.098],[.179,.109],[.199,.12],[.203,.141],[.183,.141],[.169,.122],[.149,.113]],
    note: 'Two stepped wooded masses east of the coastal approach, visibly taller than the lane. Exact ledge count and height remain estimates.',
  },
  {
    id: 'nw-waygate-platform', time: 3967.921, kind: 'shelf', height: 1.05,
    polygon: [[.176,.399],[.195,.398],[.205,.41],[.212,.422],[.211,.435],[.224,.448],[.215,.459],[.199,.446],[.181,.444],[.166,.432],[.167,.414]],
    note: 'Tree-enclosed grass platform around the visibly labeled West Waygate. Its south/southeast throat and north opening remain open; no teleport mechanic is inferred.',
  },
  {
    id: 'nw-waygate-west-drop', time: 3967.921, kind: 'ridge', height: 2.6,
    polygon: [[.153,.399],[.168,.402],[.172,.417],[.168,.435],[.181,.444],[.176,.452],[.156,.442],[.145,.421]],
    note: 'Dark rocky outer edge west/southwest of the waygate platform. Retype only existing blocked cells; the adjacent hamlet and northern lane remain passable.',
  },
];

// Evidence annotations, not runtime rewards, scripted spawns, or new base flags.
export const CASTLE_NW_OBSERVATIONS = [
  { id: 'nw-docks', time: 6403.463, u: .08, v: .06, kind: 'shore-landmark',
    note: 'Dock buildings and shallow shoreline observed. Combat here does not prove a spawn origin. No new water crossing or elevation inferred.' },
  { id: 'nw-waygate', time: 3967.921, u: .187, v: .426, kind: 'named-landmark',
    note: 'West Waygate label is visible. Geometry only; pairing and travel rules not recovered.' },
  { id: 'nw-fenced-plots', time: 3960.921, u: .262, v: .423, kind: 'plot-area',
    note: 'Fenced plots and a rocky southern drop visible. Resource type, income and exact build footprint not verified.' },
  { id: 'nw-west-edge-clearing', time: 6373.463, u: .04, v: .326, kind: 'open-clearing',
    note: 'Fenced plots on the map-edge side, branching grass paths toward east/north. Flatness is visible; no new hill or enclosing wall justified.' },
];
