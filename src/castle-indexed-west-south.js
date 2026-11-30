// Indexed November 28 ground views, groups 01/03/04/06. Coordinates are
// registered approximations on the minimap, not recovered Warcraft vertices.
// Keep source buildings as landmark metadata, not invented permanent obstacles.
import { TILE } from './config.js';
import { castleSwContains } from './castle-sw-pond.js';

const source = (group, file) => `${group}/${file}.png`;
const S = {
 start: source('01-south-central-start','ccd-south-central-start-stream-towers-05_10-14-59'),
 field: source('03-midwest-settlement-and-forward','ccd-midwest-grass-field-towers-08_12-02-40'),
 village: source('03-midwest-settlement-and-forward','ccd-midwest-wooden-settlement-07_12-02-39'),
 gates: source('04-west-edge-gunship-settlement','ccd-west-edge-stone-gates-01_12-21-17'),
 huts: source('04-west-edge-gunship-settlement','ccd-west-edge-gunship-huts-04_12-21-36'),
 shrine: source('06-enemy-spawn-northwest-inland','ccd-enemy-spawn-northwest-inland-shrine-01_13-03-13'),
};
export const CASTLE_INDEXED_WEST_SOUTH_REGISTRATION = [
 {id:'south-central-start',source:S.start,cameraBounds:[.344,.617,.516,.689],confidence:'approximate; ground-floor scale inferred from camera footprint'},
 {id:'midwest-terrace',source:S.field,cameraBounds:[.237,.34,.395,.411],confidence:'approximate; shelf edges corroborated by settlement and combat angles'},
 {id:'midwest-village',source:S.village,cameraBounds:[.224,.315,.396,.391],confidence:'approximate; overlaps terrace north edge'},
 {id:'west-gates',source:S.gates,cameraBounds:[.01,.34,.20,.41],confidence:'approximate; camera clipped at map edge'},
 {id:'northwest-shrine',source:S.shrine,cameraBounds:[.079,.165,.242,.233],confidence:'approximate; source shows shrine, not unit creation'},
];

export const CASTLE_INDEXED_WEST_SOUTH_SITES = [
 {id:'played-south-central',u:.386,v:.652,name:'South-central forest pocket',source:S.start,
  note:'Observed founding/building pocket, distinct from older played-SW/SE/south sites; fit HQ to corrected ground rather than flatten it.'},
];

// Explicit source cliff faces are allowed to repair green minimap pixels. Two
// separate lips preserve the western terrace's open middle entrance. Water is
// never overwritten. Their top heights also feed the shared relief pass.
export const CASTLE_INDEXED_WEST_SOUTH_FACES = [
 {id:'indexed-midwest-west-upper-lip',height:2.35,source:S.field,
  polygon:[[.267,.355],[.273,.36],[.274,.374],[.268,.38],[.263,.377],[.267,.368]],
  note:'Rock edge below western mill, upper section; low road on west side.'},
 {id:'indexed-midwest-west-lower-lip',height:2.35,source:S.field,
  polygon:[[.266,.388],[.274,.39],[.274,.411],[.268,.419],[.262,.418],[.266,.402]],
  note:'Lower continuation of the western drop; keep gap at v.380–.388 open.'},
 {id:'indexed-midwest-north-partition',height:2.65,source:S.village,
  polygon:[[.282,.351],[.298,.348],[.319,.352],[.329,.347],[.35,.35],[.354,.357],[.332,.357],[.319,.361],[.297,.357],[.282,.36]],
  note:'Tree-topped stepped rock between northern houses and southern mill plots; west/east ends remain open.'},
];

export const CASTLE_INDEXED_WEST_SOUTH_RELIEF = [
 {id:'indexed-midwest-mill-floor',kind:'shelf',height:1.85,source:S.field,
  polygon:[[.274,.355],[.288,.35],[.309,.36],[.331,.355],[.35,.363],[.363,.382],[.36,.409],[.343,.426],[.306,.427],[.275,.417],[.272,.392]],
  note:'Continuous irregular raised grass terrace; player tower grid is not a terrain boundary.'},
 {id:'indexed-midwest-low-west-road',kind:'basin',height:.28,source:S.field,
  polygon:[[.244,.347],[.257,.35],[.263,.375],[.259,.394],[.259,.416],[.249,.431],[.24,.427],[.249,.402],[.25,.381],[.241,.367]],
  note:'Lower winding lane outside the mill shelf. No water or road crossing inferred.'},
 {id:'indexed-midwest-village-floor',kind:'shelf',height:1.05,source:S.village,
  polygon:[[.242,.319],[.278,.313],[.313,.315],[.335,.324],[.333,.343],[.308,.349],[.277,.343],[.253,.347],[.239,.337]],
  note:'Separate timber settlement behind rock/tree partition, connected around its ends.'},
 {id:'indexed-midwest-east-wooded-drop',kind:'ridge',height:2.55,source:S.field,
  polygon:[[.357,.345],[.374,.351],[.379,.369],[.374,.392],[.384,.415],[.374,.424],[.366,.409],[.365,.382],[.36,.367]],
  note:'Existing wooded rock boundary separates upper mill field from winding eastern route.'},
 {id:'indexed-south-central-floor',kind:'shelf',height:.65,source:S.start,
  polygon:[[.351,.623],[.372,.617],[.401,.625],[.421,.638],[.432,.659],[.421,.684],[.394,.692],[.37,.678],[.344,.662],[.34,.642]],
  note:'Low irregular starting clearing, distinct from pond-backed SW and old SE base.'},
 {id:'indexed-south-central-east-ditch',kind:'basin',height:.09,source:S.start,
  polygon:[[.416,.617],[.426,.621],[.432,.64],[.441,.656],[.445,.679],[.436,.691],[.429,.675],[.43,.659],[.422,.643]],
  note:'Narrow tree-lined stream/ditch. Retain raster access classification; depth is visual estimate, not proof of ford.'},
 {id:'indexed-west-gate-upper-bank',kind:'shelf',height:1.35,source:S.gates,
  polygon:[[.025,.347],[.047,.339],[.066,.348],[.08,.365],[.076,.378],[.06,.382],[.045,.369],[.027,.363]],
  note:'Raised wooded bank and firepit beside lower gate street. Does not turn arches into rock.'},
 {id:'indexed-west-gate-bank-face',kind:'ridge',height:2.15,source:S.gates,
  polygon:[[.049,.368],[.064,.366],[.078,.375],[.083,.391],[.077,.397],[.067,.382],[.053,.379]],
  note:'Existing rock/wood rim beneath western raised bank, adjacent to open street.'},
 {id:'indexed-west-village-floor',kind:'shelf',height:.55,source:S.huts,
  polygon:[[.005,.381],[.034,.376],[.06,.385],[.083,.402],[.08,.438],[.056,.456],[.019,.455],[.005,.435]],
  note:'Long map-edge settlement ground. No assumed closed fort or extra western entrance.'},
 {id:'indexed-nw-shrine-floor',kind:'shelf',height:.9,source:S.shrine,
  polygon:[[.113,.188],[.139,.181],[.168,.185],[.187,.198],[.192,.214],[.176,.224],[.148,.221],[.126,.211],[.11,.204]],
  note:'Shrine clearing between wooded banks and east branching road; no wave trigger inferred.'},
 {id:'indexed-nw-shrine-north-bank',kind:'ridge',height:2.1,source:S.shrine,
  polygon:[[.108,.181],[.13,.17],[.16,.17],[.18,.179],[.195,.191],[.192,.2],[.18,.188],[.155,.182],[.128,.182],[.112,.192]],
  note:'Continuous existing tree/rock backing, with source western/eastern side paths left intact.'},
 ...CASTLE_INDEXED_WEST_SOUTH_FACES.map(f=>({...f,kind:'ridge'})),
];

// Render and road-clearance descriptors in normalized coordinates. `width` is
// the clearance radius (half-width), in tiles at the 384-tile study, not metres.
export const CASTLE_INDEXED_WEST_SOUTH_ROUTES = [
 {id:'indexed-midwest-west-loop',source:S.field,width:1.25,
  points:[[.252,.345],[.252,.369],[.252,.391],[.25,.413],[.26,.433],[.285,.439]],
  note:'Low road around the west lip; keep continuous through adjoining terrace views.'},
 {id:'indexed-midwest-west-entry',source:S.field,width:1.15,
  points:[[.251,.384],[.267,.384],[.282,.385]],note:'Visible gap between western cliff sections, graded onto floor.'},
 {id:'indexed-west-village-street',source:S.huts,width:1.5,
  points:[[.022,.448],[.041,.428],[.039,.41],[.058,.39],[.094,.371],[.129,.35]],
  note:'Winding open street from map-edge huts toward separate gate complex; not a new world-edge exit.'},
 {id:'indexed-shrine-east-junction',source:S.shrine,width:1.3,
  points:[[.18,.211],[.198,.209],[.218,.19]],note:'Eastern shrine exit joins visible branching road; no enemy route/timer claim.'},
];

// The minimap's dense green cannot distinguish clear grass from forest at
// these two locations. Full-resolution ground views establish these interiors.
// Correct only forest to grass; never fill source water or erase an old crag.
export const CASTLE_INDEXED_WEST_SOUTH_CLEARINGS = [
 {id:'indexed-south-central-open-floor',source:S.start,
  polygon:[[.35,.636],[.369,.628],[.384,.63],[.394,.638],[.407,.642],[.416,.658],[.409,.675],[.391,.679],[.376,.669],[.356,.662]],
  note:'Directly visible broad open grass left of the tree-lined ditch; keep wooded perimeter/fingers outside this inset trace.'},
 // Pocket01 and Inn-complete02 show daylight/grass running BEHIND the
 // central fir clump. The coarse raster instead joins it to a continuous
 // western wall. Reopen only that photographed grass: keep the clump, the
 // southern main floor and the dense trees along the outside of the fork.
 {id:'south-start-west-of-firs',source:'01/ccd-south-central-start-inn-complete-02_10-14-36.png',
  polygon:[[.326,.636],[.332,.632],[.338,.633],[.336,.638],[.338,.643],[.348,.647],[.361,.646],[.363,.651],[.345,.652],[.333,.649],[.326,.644]],
  note:'Grass at west/south sides of the freestanding group. Local strip only; not a new map-wide route.'},
 {id:'south-start-north-of-firs',source:'01/ccd-south-central-start-pocket-01_10-14-26.png',
  polygon:[[.329,.635],[.330,.629],[.338,.625],[.349,.622],[.359,.623],[.369,.627],[.370,.633],[.361,.633],[.353,.629],[.346,.628],[.340,.630],[.336,.635]],
  note:'Branching grass slot between the central trees and the dense wooded north perimeter.'},
 {id:'indexed-shrine-open-center',source:S.shrine,
  polygon:[[.126,.199],[.142,.19],[.159,.191],[.173,.198],[.18,.209],[.167,.217],[.149,.214],[.134,.207]],
  note:'Open circular shrine interior between north/south trees. No claim about structure collision or spawning.'},
];

export const CASTLE_INDEXED_WEST_SOUTH_LANDMARKS = [
 {id:'midwest-mill-pockets',kind:'resource-pocket',source:S.village,
  footprints:[[[.276,.36],[.292,.36],[.292,.373],[.276,.373]],[[.33,.35],[.344,.35],[.344,.367],[.33,.367]]],
  note:'Fenced plots visible on terrace; no invented income amount or fence collision.',simulation:false},
 {id:'midwest-timber-settlement',kind:'settlement',source:S.village,center:[.285,.329],extent:[.07,.03],
  note:'Distinct houses and cobbled road north of the rock partition; use futuristic settlement kit.',simulation:false},
 {id:'west-gunship-gates',kind:'gate-complex',source:S.gates,
  center:[.108,.372],extent:[.065,.047],passages:[[[.083,.389],[.105,.372],[.129,.35]]],
  note:'Two open blue-capped structural gate groups, not a bridge over water. Keep street clear; exact column footprint requires renderer fitting.',simulation:false},
 {id:'west-gunship-village',kind:'settlement',source:S.huts,center:[.042,.423],extent:[.064,.065],
  note:'Linear small huts along map edge, separate from gate complex.',simulation:false},
 {id:'nw-inland-shrine',kind:'shrine',source:S.shrine,center:[.155,.203],extent:[.026,.025],
  note:'Circular structure in forest clearing; index calls spawn camp, still alone does not show unit creation.',simulation:false},
];

function nearLine(x,z,points,radius){
 for(let i=1;i<points.length;i++){
  const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
  if(Math.hypot(x-ax-t*dx,z-az-t*dz)<=radius)return true;
 }return false;
}

// Integrate AFTER raster/NW/SW correction and BEFORE shared relief/site fitting.
// Existing water and unrelated mountain barriers are never removed. Explicit
// cliff repairs and road clearance are tagged so access tests admit only these.
export function applyCastleIndexedWestSouth(map){
 const N=map.size,H=N-4,W=H*190/238,L=(N-W)/2,scale=H/380;
 map.referenceIndexedWestFace=new Uint8Array(N*N);
 map.referenceIndexedWestRoute=new Uint8Array(N*N);
 map.referenceIndexedWestClearing=new Uint8Array(N*N);
 const routes=CASTLE_INDEXED_WEST_SOUTH_ROUTES.map(f=>({...f,world:f.points.map(([u,v])=>[L+u*W,2+v*H])}));
 for(let z=2;z<N-2;z++)for(let x=Math.ceil(L);x<L+W;x++){
  const k=z*N+x;if(map.tiles[k]===TILE.WATER)continue;
  const u=(x+.5-L)/W,v=(z+.5-2)/H;
  if(map.tiles[k]===TILE.FOREST)for(let i=0;i<CASTLE_INDEXED_WEST_SOUTH_CLEARINGS.length;i++)if(castleSwContains(u,v,CASTLE_INDEXED_WEST_SOUTH_CLEARINGS[i].polygon)){
   map.tiles[k]=TILE.GRASS;map.elev[k]=.43;map.referenceIndexedWestClearing[k]=i+1;break;
  }
  for(let i=0;i<CASTLE_INDEXED_WEST_SOUTH_FACES.length;i++)if(castleSwContains(u,v,CASTLE_INDEXED_WEST_SOUTH_FACES[i].polygon)){
   map.tiles[k]=TILE.MOUNTAIN;map.elev[k]=.43;map.referenceIndexedWestFace[k]=i+1;break;
  }
  for(let i=0;i<routes.length;i++)if(nearLine(x+.5,z+.5,routes[i].world,routes[i].width*scale)){
   if(map.tiles[k]===TILE.FOREST||map.referenceIndexedWestFace[k]){
    map.tiles[k]=TILE.PATH;map.elev[k]=.43;map.referenceIndexedWestRoute[k]=i+1;map.referenceIndexedWestFace[k]=0;
   }
  }
 }
 map.referenceWestSouthLandmarks=CASTLE_INDEXED_WEST_SOUTH_LANDMARKS;
}
