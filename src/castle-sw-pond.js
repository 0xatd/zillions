// November 28 source correction. The six high-resolution screenshots and early
// overlapping pans reveal connected stepped landforms absent from the minimap
// classes. Bounds are registered approximations, NOT recovered WC3 vertices.
import { TILE } from './config.js';

// These short rock faces are visible on otherwise green minimap ground. Keep
// the western entrance between the two faces OPEN. Never replace source water.
export const CASTLE_SW_POND_FACES = [
 {id:'sw-pond-west-upper-face',time:360,height:2.6,
  polygon:[[.143,.554],[.151,.558],[.152,.568],[.146,.577],[.139,.577],[.145,.567]],
  note:'Northern abutment of the west entry, screenshot08-17-09 and early200/360. No player towers traced.'},
 {id:'sw-pond-west-lower-face',time:360,height:2.6,
  polygon:[[.141,.591],[.148,.591],[.153,.606],[.167,.619],[.162,.625],[.145,.612]],
  note:'South abutment and stepped southwest drop. Gap at v.578–.590 is the entrance, not a cliff.'},
 {id:'sw-annex-south-face',time:340,height:2.25,
  polygon:[[.196,.662],[.208,.668],[.225,.671],[.231,.667],[.236,.671],[.229,.679],[.206,.675],[.192,.669]],
  note:'Rock face below the three income buildings; preserve the east-side low approach.'},
 {id:'sw-waterfront-east-upper-face',time:382,height:2.5,
  polygon:[[.122,.635],[.139,.642],[.153,.654],[.157,.667],[.150,.669],[.146,.656],[.133,.648],[.118,.642]],
  note:'East edge of the northern waterfront shelf; lower route lies east. Break before the ramp farther south.'},
 {id:'sw-waterfront-east-lower-face',time:390,height:2.5,
  polygon:[[.169,.704],[.176,.709],[.182,.711],[.177,.719],[.168,.713],[.168,.706],[.158,.700]],
  note:'Southern mill terrace east/south drop. Open east ramp at v.674–.703 is deliberately excluded.'},
];
export const CASTLE_SW_POND_RELIEF = [
 {id:'sw-played-pond-floor',time:180,kind:'shelf',height:2.3,
  polygon:[[.15,.552],[.183,.55],[.218,.559],[.239,.578],[.233,.611],[.211,.63],[.168,.622],[.147,.605],[.145,.584]],
  note:'Third played-base floor around pond. Early180/200 and late screenshot establish broad usable floor; pond remains water.'},
 {id:'sw-pond-west-lower-step',time:360,kind:'shelf',height:1.15,
  polygon:[[.113,.551],[.141,.554],[.146,.571],[.136,.583],[.139,.602],[.129,.61],[.112,.594],[.104,.575]],
  note:'Lower grassy approach west of the played shelf, distinct from its higher floor. Shared grader forms entrance slope.'},
 {id:'sw-pond-north-back',time:360,kind:'ridge',height:2.6,
  polygon:[[.145,.549],[.194,.549],[.228,.551],[.243,.571],[.232,.576],[.217,.558],[.185,.554],[.145,.559]],
  note:'Existing wooded north/east boundary becomes rock-backed; no new northern closure.'},
 {id:'sw-income-annex-floor',time:340,kind:'shelf',height:1.9,
  polygon:[[.195,.632],[.218,.628],[.247,.637],[.257,.654],[.241,.668],[.224,.674],[.205,.669],[.192,.657]],
  note:'Three-income-building annex southeast of main base, not a round duplicate founding pad.'},
 {id:'sw-income-annex-north-edge',time:340,kind:'ridge',height:2.2,
  polygon:[[.191,.624],[.225,.622],[.249,.633],[.252,.643],[.234,.638],[.208,.635],[.195,.644]],
  note:'Wooded northern edge in screenshot08-16-52; existing barriers only.'},
 {id:'sw-waterfront-low-step',time:382,kind:'shelf',height:1.1,
  polygon:[[.047,.627],[.079,.628],[.105,.646],[.131,.67],[.151,.692],[.181,.712],[.187,.727],[.168,.724],[.139,.707],[.115,.685],[.088,.659],[.059,.65]],
  note:'Continuous lower coastal bench follows the diagonal river. Water is excluded, not filled.'},
 {id:'sw-waterfront-upper-terrace',time:382,kind:'shelf',height:2.2,
  polygon:[[.073,.63],[.106,.628],[.13,.639],[.149,.653],[.154,.673],[.173,.691],[.177,.713],[.165,.715],[.144,.699],[.123,.679],[.102,.66],[.082,.652]],
  note:'Connected long upper grassy terrace across screenshots08-17-30/38/42, not scattered rock props.'},
 {id:'sw-waterfront-river-rock',time:390,kind:'ridge',height:1.5,
  polygon:[[.05,.633],[.065,.635],[.095,.662],[.118,.686],[.146,.709],[.174,.725],[.169,.733],[.137,.713],[.108,.688],[.081,.66],[.052,.65]],
  note:'Stepped low rock on the river-facing boundary; only existing forest/rock cells.'},
 {id:'sw-mill-east-outcrop',time:396,kind:'ridge',height:2.65,
  polygon:[[.207,.674],[.223,.679],[.229,.696],[.218,.708],[.203,.698],[.198,.683]],
  note:'Separate rock mass across the low eastern road, visible in08-17-42. Never bridge the road to the terrace.'},
 ...CASTLE_SW_POND_FACES.map(f=>({...f,kind:'ridge'})),
];

export function castleSwContains(u,v,p) {
 let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [x,y]=p[i],[xx,yy]=p[j];if((y>v)!==(yy>v)&&u<(xx-x)*(v-y)/(yy-y)+x)yes=!yes;
 }return yes;
}
// Filmed low dirt lane east of the coastal terrace. This corrects a narrow
// strip of forest-classified minimap pixels, not an automatic reachability cut.
export const CASTLE_SW_POND_ROUTES = [
 {id:'sw-waterfront-east-lane',time:390,width:1.5,
  points:[[.157,.644],[.17,.663],[.183,.682],[.193,.7],[.214,.718]],
  note:'Lower dirt route shared by08-17-30/38/42. Narrow centerline registration; exact original width unresolved.'},
 {id:'sw-waterfront-entry',time:390,width:1.5,
  points:[[.157,.695],[.174,.696],[.19,.698]],
  note:'Open eastern approach to the mill terrace; do not close it with a ridge.'},
];
function nearRoute(x,z,points,radius) {
 for(let i=1;i<points.length;i++){
  const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
  if(Math.hypot(x-ax-t*dx,z-az-t*dz)<=radius)return true;
 }return false;
}
export function applyCastleSwPondFaces(map) {
 const N=map.size,H=N-4,W=H*190/238,L=(N-W)/2;
 map.referenceSwFace=new Uint8Array(N*N);
 map.referenceSwRoute=new Uint8Array(N*N);
 for(let z=2;z<N-2;z++)for(let x=Math.ceil(L);x<L+W;x++){
  const k=z*N+x;if(map.tiles[k]===TILE.WATER)continue;
  const u=(x+.5-L)/W,v=(z+.5-2)/H;
  for(let i=0;i<CASTLE_SW_POND_FACES.length;i++)if(castleSwContains(u,v,CASTLE_SW_POND_FACES[i].polygon)){
   map.tiles[k]=TILE.MOUNTAIN;map.elev[k]=.43;map.referenceSwFace[k]=i+1;break;
  }
  for(let i=0;i<CASTLE_SW_POND_ROUTES.length;i++){
   const f=CASTLE_SW_POND_ROUTES[i],points=f.points.map(([u,v])=>[L+u*W,2+v*H]);
   if(nearRoute(x+.5,z+.5,points,f.width)){
    // No water crossing or unrelated mountain removal. Reopen only the source
    // road's raster forest and our own approximate face where they overlap.
    if(map.tiles[k]===TILE.FOREST||map.referenceSwFace[k]){
     map.tiles[k]=TILE.PATH;map.elev[k]=.43;map.referenceSwRoute[k]=i+1;map.referenceSwFace[k]=0;
    }
   }
  }
 }
}
