import {gradeCaisson} from './castle-pearl-bell.js';
import {gradeSaddle} from './castle-empty-saddle.js';
import {gradeDescent} from './castle-ninth-descent.js';
import {gradeGiant} from './castle-painted-giant.js';
import {gradeViolet} from './castle-violet-stair.js';
import {gradeBell} from './castle-bellwether.js';
import {gradeRotary} from './castle-rotary-yard.js';
import {gradeFace} from './castle-unfinished-face.js';
import {gradeWing} from './castle-letterwing.js';
import {gradeHearth} from './castle-harts-table.js';
import {gradeJar} from './castle-rain-jar.js';
import {gradeKilns} from './castle-red-kilns.js';
import {gradeDial} from './castle-night-dial.js';
import {gradeGrip} from './castle-last-grip.js';
import {gradeAssembly} from './castle-last-assembly.js';
import {gradeLung} from './castle-blue-lung.js';
import {gradeWhale} from './castle-lantern-whale.js';
import {gradeLoom} from './castle-mourning-loom.js';
import {gradeSiphon} from './castle-siphon-crown.js';
import {gradeStarlingFold} from './castle-starling-fold.js';
import {gradeEmberVault} from './castle-ember-vault.js';
import {gradeKeel} from './castle-hollow-keel.js';
import {gradeStormglass} from './castle-stormglass.js';
import {gradeLedger} from './castle-white-ledger.js';
import {gradeOrchard} from './castle-amber-orchard.js';
import {gradeStormHarp} from './castle-stormharp.js';
import {gradeCut} from './castle-counterweight-cut.js';
import {gradeQuietLine,fitSignalBenches} from './castle-north-ravine.js';
import { gradeWesternMillBench } from './castle-mill-haulroad.js';
import { CASTLE_HYDRO_RELIEF } from './castle-indexed-hydro.js';
import { CASTLE_INDEXED_WEST_SOUTH_RELIEF } from './castle-indexed-west-south.js';
import { CASTLE_INDEXED_EAST_NORTH_RELIEF } from './castle-indexed-east-north.js';
// Relative relief traced from registered main-camera views. Horizontal bounds
// are estimates inside the camera footprint; heights are art units, NOT WC3
// recovered heights. No random noise or inferred world-wide terracing.
import { TILE } from './config.js';
import { CASTLE_SW_POND_RELIEF } from './castle-sw-pond.js';
import { CASTLE_DETAIL_NE } from './castle-detail-ne.js';
import { CASTLE_NW_RELIEF } from './castle-detail-nw.js';
import { CASTLE_DETAIL_SE } from './castle-detail-se.js';
import { CASTLE_DETAIL_SW } from './castle-detail-sw.js';
export const CASTLE_RELIEF = [
 {id:'southern-base-shelf',time:820,kind:'shelf',height:1.8,polygon:[[.745,.922],[.79,.91],[.832,.938],[.837,.994],[.76,.994]],note:'Sandy played-base floor above lower west terrain; northern access retained.'},
 {id:'southern-east-wall',time:820,kind:'ridge',height:4.1,polygon:[[.824,.917],[.864,.927],[.875,.997],[.83,.997]],note:'Tall cliff east of first played base; only already-blocked cells retyped.'},
 {id:'se-stepped-spine',time:3997.9,kind:'ridge',height:3.8,polygon:[[.641,.673],[.665,.671],[.686,.69],[.729,.691],[.73,.708],[.678,.706],[.651,.693]],note:'Grass-topped stepped rock spine north of second base; lower south/east lane remains open.'},
 {id:'se-base-floor',time:1930,kind:'shelf',height:1.15,polygon:[[.625,.711],[.666,.705],[.71,.726],[.699,.764],[.641,.769],[.619,.742]],note:'Occupied clearing between raised ridges, lower than north spine.'},
 {id:'western-clearing',time:3960.9,kind:'shelf',height:1.65,polygon:[[.231,.393],[.276,.386],[.302,.411],[.287,.435],[.235,.438],[.217,.419]],note:'West-central clearing above southern cliff drop; north approach graded.'},
 {id:'western-south-drop',time:3960.9,kind:'ridge',height:3.1,polygon:[[.23,.431],[.272,.432],[.313,.419],[.332,.433],[.304,.451],[.259,.454],[.23,.445]],note:'Rocky wooded rim below/south of western clearing; impassable raster only.'},
 {id:'crossing-ravine',time:5347.9,kind:'basin',height:.08,polygon:[[.515,.67],[.549,.672],[.58,.695],[.572,.727],[.538,.737],[.519,.714]],note:'Visible sunken dark channel under arched crossing; surface uncertain, existing material/access retained, no guessed bridge.'},
 {id:'crossing-banks',time:5347.9,kind:'shelf',height:1.35,polygon:[[.505,.666],[.555,.655],[.598,.675],[.604,.721],[.578,.745],[.522,.743],[.499,.706]],note:'Raised channel banks around observed ravine. Existing water excluded.'},
 {id:'north-resource-shelf',time:1609.6,kind:'shelf',height:1.55,polygon:[[.624,.071],[.66,.065],[.68,.083],[.678,.111],[.646,.123],[.624,.103]],note:'Fenced plot visible on raised ground east of recessed channel; resource type/value not established.'},
 {id:'north-resource-edge',time:1609.6,kind:'ridge',height:2.5,polygon:[[.614,.068],[.632,.073],[.641,.105],[.63,.126],[.613,.119],[.616,.096]],note:'Visible rock edge west of fenced plot; only existing barriers retyped.'},
 {id:'east-resource-floor',time:876.6,kind:'shelf',height:1.3,polygon:[[.811,.378],[.85,.372],[.891,.387],[.892,.421],[.85,.43],[.816,.413]],note:'Tree-framed clearing containing plot outlines, with lower winding lane along south/east. Fog obscures exact perimeter.'},
 {id:'east-resource-north-rim',time:876.6,kind:'ridge',height:2.7,polygon:[[.807,.369],[.855,.361],[.884,.376],[.884,.393],[.847,.385],[.808,.387]],note:'Northern tree-backed stone rim of eastern clearing.'},
 {id:'southwest-resource-outcrop',time:2300.9,kind:'ridge',height:2.4,polygon:[[.389,.611],[.411,.613],[.418,.632],[.405,.646],[.386,.637]],note:'Raised rocky tree outcrop northwest of visible fenced plots; clearing remains low and open.'},
 {id:'northwest-channel',time:6390,kind:'basin',height:.09,polygon:[[.083,.169],[.108,.174],[.116,.198],[.103,.224],[.087,.223],[.092,.196]],note:'Narrow recessed pale channel west of grassy approach; surface/water uncertain, access retained.'},
 {id:'northwest-east-bank',time:6390,kind:'shelf',height:1.2,polygon:[[.11,.174],[.149,.173],[.177,.195],[.163,.221],[.123,.225],[.108,.204]],note:'Eastern bank with hero beside tree line, connected south/east lane. Not an original ramp-angle measurement.'},
 ...CASTLE_DETAIL_NE,
 ...CASTLE_NW_RELIEF,
 ...CASTLE_DETAIL_SE,
 ...CASTLE_DETAIL_SW,
 ...CASTLE_SW_POND_RELIEF,
 ...CASTLE_INDEXED_WEST_SOUTH_RELIEF,
 ...CASTLE_INDEXED_EAST_NORTH_RELIEF,
 ...CASTLE_HYDRO_RELIEF,
];
const inside=(x,y,p)=>{let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes;}return yes;};
export function applyCastleRelief(map) {
 const N=map.size,height=N-4,width=height*190/238,left=(N-width)/2;
 const bounds=CASTLE_RELIEF.map(f=>[Math.min(...f.polygon.map(p=>p[0])),Math.max(...f.polygon.map(p=>p[0])),Math.min(...f.polygon.map(p=>p[1])),Math.max(...f.polygon.map(p=>p[1]))]);
 map.ledgeH=new Float32Array(N*N);map.ledgeW=new Float32Array(N*N);
 map.referenceRelief=new Uint8Array(N*N);
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const k=z*N+x,t=map.tiles[k];let h=map._naturalHeight(k,t);
  const u=(x+.5-left)/width,v=(z+.5-2)/height;
  for(let i=0;i<CASTLE_RELIEF.length;i++){
   const b=bounds[i];if(u<b[0]||u>b[1]||v<b[2]||v>b[3])continue;
   const f=CASTLE_RELIEF[i];if(!inside(u,v,f.polygon))continue;
   if(f.kind==='basin'){
    if(t===TILE.WATER)map.elev[k]=-.35;
    else if(t!==TILE.MOUNTAIN)h=Math.min(h,f.height);
    map.referenceRelief[k]=i+1;
   }else if(t!==TILE.WATER){
    if(f.kind==='ridge'){
     // Retype barriers, never wall off an observed opening or path.
     if(t!==TILE.FOREST&&t!==TILE.MOUNTAIN)continue;
     map.tiles[k]=TILE.MOUNTAIN;h=Math.max(h,f.height);
    }else if(t!==TILE.MOUNTAIN){
     if(map.referenceRelief[k] && CASTLE_RELIEF[map.referenceRelief[k]-1].kind==='basin')continue;
     h=Math.max(h,f.height);
    }
    map.referenceRelief[k]=i+1;
   }
  }
  map.ledgeH[k]=h;map.ledgeW[k]=1; // water neighbors also need a closed cliff skirt
 }
 gradeQuietLine(map);fitSignalBenches(map);
 gradeCaisson(map);gradeSaddle(map);gradeDescent(map);gradeGiant(map);gradeViolet(map);gradeBell(map);gradeRotary(map);gradeLung(map);gradeWhale(map);gradeLoom(map);gradeSiphon(map);gradeStarlingFold(map);gradeEmberVault(map);gradeStormglass(map);gradeWesternMillBench(map);gradeCut(map);gradeKeel(map);gradeAssembly(map);gradeGrip(map);gradeDial(map);gradeKilns(map);gradeFace(map);gradeWing(map);gradeHearth(map);gradeJar(map);gradeStormHarp(map);gradeOrchard(map);gradeLedger(map);
 // Graded approaches: never leave a vertical height discontinuity between
 // two traversable cells. Lower only the patch's outer skirt; do not create
 // new paths or erase barriers. 0.22 units/tile is the study's adaptation,
 // not a measured original ramp pitch. A minimum envelope converges quickly.
 for(let pass=0;pass<16;pass++){
  let changed=false;
  for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){
   if(!map.isWalkable(x,z))continue;const k=z*N+x;let h=map.ledgeH[k];
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(map.isWalkable(x+dx,z+dz))h=Math.min(h,map.ledgeH[k+dz*N+dx]+.22);
   if(h<map.ledgeH[k]-1e-6){map.ledgeH[k]=h;changed=true;}
  }
  if(!changed)break;
 }
}
