import {caissonStory} from './castle-pearl-bell.js';
import {saddleStory} from './castle-empty-saddle.js';
import {descentStory} from './castle-ninth-descent.js';
import {giantStory} from './castle-painted-giant.js';
import {violetStory} from './castle-violet-stair.js';
import {bellStory} from './castle-bellwether.js';
import {rotaryStory} from './castle-rotary-yard.js';
import {wickStory} from './castle-wick-oak.js';
import {prismStory} from './castle-prism-shelf.js';
import {heronStory} from './castle-heron-ferry.js';
import {lungStory} from './castle-blue-lung.js';
import {whaleStory} from './castle-lantern-whale.js';
import {loomStory} from './castle-mourning-loom.js';
import {siphonStory} from './castle-siphon-crown.js';
import {starlingStory} from './castle-starling-fold.js';
import {emberStory} from './castle-ember-vault.js';
import {ledgerStory} from './castle-white-ledger.js';
import {orchardStory} from './castle-amber-orchard.js';
import {stormglassStory} from './castle-stormglass.js';
import { applyCoastalRuinTerrain } from './castle-coastal-ruins.js';
import { DEFENDED_CASTLE_SITES, RECOVERED_BASE_PINGS, castleSiteName } from './castle-survey-sites.js';
import { applyCastleIndexedCrossing, gradeCastleIndexedJoins } from './castle-indexed-crossing.js';
import { applyCastleIndexedHydroSurface, applyCastleIndexedHydroHeights } from './castle-indexed-hydro.js';
import { applyCastleIndexedWestSouth, CASTLE_INDEXED_WEST_SOUTH_SITES } from './castle-indexed-west-south.js';
import { applyCastleIndexedEastNorthSurface } from './castle-indexed-east-north.js';
// Source-registered *coarse study*, not recovered WC3 collision/trigger data.
// Coordinates below are measured on the 760x952 enlarged minimap, x east/z south.
import { CASTLE_ENCOUNTERS, CASTLE_UNLOCATED_ENCOUNTERS } from './castle-encounters.js';
import { TILE } from './config.js';
import { applyCastleSwPondFaces } from './castle-sw-pond.js';
import { applyCastleRelief } from './castle-reference-relief.js';
import { applyCastleNwSurfaceCorrections } from './castle-detail-nw.js';
import { CASTLE_RASTER, CASTLE_RASTER_META } from './castle-reference-raster.js';
export { CASTLE_RASTER_META };
export const CASTLE_PING_CANDIDATES = [
  [250,45],[372,126],[511,105],[691,181],[268,218],[427,253],
  [572,321],[715,350],[239,373],[176,464],[409,478],[270,549],
  [146,580],[650,538],[449,613],[211,704],[306,738],[464,722],
  [615,750],[747,670],[44,883],[523,892],[735,869],
].map(([x,z],i)=>({id:`P${String(i+1).padStart(2,'0')}`,u:x/760,v:z/952,
  confidence:'candidate',source:'-base pulse composite; manual centers; overlapping rings need reconciliation'}));
// These are camera registrations, not claims that every view is a different base.
export const CASTLE_VIEWS = [
  {id:'game1-spawn',time:500,u:.64,v:.86,note:'First game: fountain/pool and rocky arch near the southern water/desert boundary.'},
  {id:'game1-built-base',time:820,u:.79,v:.96,note:'First played base: sandy southern pocket, cliffs east/west, open northern approach. Camera rectangle reaches the south map edge.'},
  {id:'southeast-start',time:1930,u:.67,v:.73,note:'Played game-2 base: irregular cliff/wood pocket, open eastern approach.'},
  {id:'northwest-docks',time:6410,u:.08,v:.06,note:'Water north/west, trees east; camera is at the northwest corner.'},
  {id:'north-of-start-crossing',time:6675,u:.65,v:.62,note:'Stone crossing east of towers, immediately north of southeast base.'},
  {id:'north-of-start-crossing-return',time:6785,u:.64,v:.61,note:'Return across the same crossing, not a new distant castle.'},
];
export function castlePoint(u,v,size) {
  // Preserve the visible minimap's 190:238 aspect, centered in the square engine grid.
  const height=size-4,width=height*190/238;
  return [Math.round((size-width)/2+u*width),Math.round(2+v*height)];
}
export function buildCastleReference(map) {
  const N=map.size;
  map.elev=new Float32Array(N*N);
  map._levels={waterT:.2,sandT:.23,mountT:.75};
  map.tiles.fill(TILE.WATER);map.elev.fill(.12);
  map.referenceUnknown=new Uint8Array(N*N);
  const height=N-4,width=height*190/238,left=(N-width)/2;
  const kinds={g:TILE.GRASS,f:TILE.FOREST,w:TILE.WATER,s:TILE.SAND,p:TILE.PATH};
  for(let z=2;z<N-2;z++) for(let x=Math.ceil(left);x<left+width;x++) {
    const sx=Math.min(189,Math.floor((x-left)/width*190)),sz=Math.min(237,Math.floor((z-2)/height*238));
    const c=CASTLE_RASTER[sz][sx],k=z*N+x;
    map.tiles[k]=kinds[c];map.elev[k]=c==='w'?.12:.43;
    // Main-view registration at ~31:47 identifies cliff-backed sides around
    // the southeast pocket. Retype ONLY already blocked raster cells; never
    // add an unobserved wall across a path. Height is a Zillions art estimate.
    if(c==='f' && ((sx>=112&&sx<=123&&sz>=157&&sz<=184)
      ||(sx>=125&&sx<=140&&sz>=157&&sz<=164)
      ||(sx>=133&&sx<=139&&sz>=173&&sz<=183)
      ||(sx>=116&&sz>=192))) {
      map.tiles[k]=TILE.MOUNTAIN;map.elev[k]=.86;
    }
    if(CASTLE_RASTER_META.maskedRects.some(([x0,y0,x1,y1])=>sx>=x0&&sx<x1&&sz>=y0&&sz<y1))map.referenceUnknown[k]=1;
  }
  applyCastleNwSurfaceCorrections(map);
  applyCastleSwPondFaces(map);
  applyCastleIndexedWestSouth(map);
  applyCastleIndexedEastNorthSurface(map);
  applyCastleIndexedHydroSurface(map);
  applyCastleRelief(map);
  applyCastleIndexedHydroHeights(map);
  applyCastleIndexedCrossing(map);
  // Coastal berms and pads must precede the final shared walkable-slope constraint.
  applyCoastalRuinTerrain(map);
  gradeCastleIndexedJoins(map);
  map.referenceCandidates=[...CASTLE_PING_CANDIDATES,...RECOVERED_BASE_PINGS].map(p=>({...p,point:castlePoint(p.u,p.v,N)}));
  // No site pad, war-road, river carving or pocket connector is allowed to
  // silently replace the measured layout. A viable HQ is fitted to existing land.
  const fit=(px,pz,compact=false)=>{
    const candidates=[];
    for(let dz=-10;dz<=10;dz++)for(let dx=-10;dx<=10;dx++) {
      const x=px+dx,z=pz+dz;
      let clear=true;
      const far=compact?2:3; // Four-tile HQ plus one full apron at tight P18.
      if(compact&&!map.isWalkable(x,z+3))continue;
      for(let zz=z-3;zz<=z+far&&clear;zz++)for(let xx=x-3;xx<=x+far;xx++)if(!map.isBuildable(xx,zz)){clear=false;break;}
      if(clear)candidates.push({x,z,d:dx*dx+dz*dz});
    }
    return candidates.sort((a,b)=>a.d-b.d||a.z-b.z||a.x-b.x)[0];
  };
  // The played southeast pocket is the first initial spawn anchor. Temporal
  // sampling removes transient camera/ping overlays; permanent icons stay unknown.
  const anchors=[{id:'played-SE',u:.67,v:.73},{id:'played-south',u:.79,v:.96},...CASTLE_PING_CANDIDATES,{id:'played-SW',u:.17,v:.57},...CASTLE_INDEXED_WEST_SOUTH_SITES,...DEFENDED_CASTLE_SITES,...RECOVERED_BASE_PINGS.filter(p=>!p.representedBy),
    // Legacy fit rejects P18. Try the smaller *apron*, not a smaller HQ, last
    // so the first 26 save indexes do not change. Never carve the source cliff.
    {...CASTLE_PING_CANDIDATES.find(p=>p.id==='P18'),compact:true}];
  map.sites=[];
  for(const p of anchors) {
    if(map.sites.some(q=>q.referenceId===p.id))continue;
    const [px,pz]=castlePoint(p.u,p.v,N),f=fit(px,pz,p.compact);
    if(!f||map.sites.some(q=>Math.hypot(q.x-f.x,q.z-f.z)<12))continue;
    map.sites.push({x:f.x,z:f.z,referenceId:p.id,referenceCenter:[px,pz],
      name:castleSiteName(p.id),
      // Starling Fold's Nursery Gate sits just outside the compact plan ring.
      ...(p.id === 'P10' ? { compactClaimFloor: 18.25 } : {}),
      hint:p.id==='played-south'?'Caravans came for water until the great jar split. Its old clay gutters mark the walls. The northern mills still stand beyond the dry settling pan.':p.id==='played-south-central'?wickStory:p.id==='played-SE'?'The last refuge feast went cold beneath the ridge hall’s great antlers. Two pantry mills feed its sheltered hollow. Beyond the Feast Gate the old grazing field is open to raiders.':p.id==='defended-east-shelf'?prismStory:p.id==='played-SW'?caissonStory:p.id==='defended-west-cove'?saddleStory:p.id==='defended-river-fortress'?heronStory:p.id==='P26'?'The last courier crashed before reaching the sorting house. Follow the runners’ steps to its loading quay, or take the long freight ramp. The old sorting shutters can still seal the gates.':p.id==='P27'?descentStory:p.id==='P25'?lungStory:p.id==='P22'?'The stonecutters carved their lost founder into the western cliff. They vanished before cutting her second eye. Their scaffolding mills lie in the sheltered hollow.':p.id==='P23'?giantStory:p.id==='P20'?'For the convoy’s last winter ration the salt-rakers overfired the twin kilns. Their broken levees divide the white pans from the exposed fuel mills.':p.id==='P21'?violetStory:p.id==='P18'?bellStory:p.id==='P16'?'When the night swallowed the sky, the timekeepers broke their silver shutters into three gates. The brass foundry lies along the western meridian.':p.id==='P15'?rotaryStory:p.id==='P13'?'The shield-engine held the span until the last settlers crossed. Follow its torn wrist cables to the lower mills.':p.id==='P19'?whaleStory:p.id==='P17'?loomStory:p.id==='P14'?siphonStory:p.id==='P05'?'The refugees cut armor from their last landing barge to close the yard. Its hollow keel still points toward the convoy door.':p.id==='P12'?'The last evacuation vote sounded from this broken shell. The delegates slipped out by the clerks’ stair.':p.id==='P11'?ledgerStory:p.id==='P10'?starlingStory:p.id==='P08'?orchardStory:p.id==='P07'?emberStory:p.id==='P03'?'A white squall tore the copper sails from this wind station. Reopen a timber mill to restring the harp, or guard the exposed ore yard first.':p.id==='P04'?stormglassStory:p.id==='P02'?'The hoist crew dropped the last ore load to bar the Regent’s trains. Reopen the brake gates to reach their mills.':'Coarse video study. Natural boundaries preserved; opening widths remain approximate.',kind:'woodland'});
  }
  if(!map.sites.length)throw new Error('Castle reference has no viable founding ground');
  // Do not invent original enemy spawn locations. Terrain survey has no hives;
  // its explicit sandbox rule suppresses the normal final-wave/victory trigger.
  map.nestSpots=[];map.nodeSpots=[];map.chokeSpots=[];map.roadPaths=[];map.outpostSpots=[];
  // Source-registered sightings for comparison tools; no AI consumes these.
  map.referenceEncounters=CASTLE_ENCOUNTERS;
  map.referenceUnlocatedEncounters=CASTLE_UNLOCATED_ENCOUNTERS;
  map.referenceStudy=true;
}
