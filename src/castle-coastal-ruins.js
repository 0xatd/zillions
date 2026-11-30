// Authored Zillions history, not a recovered Warcraft location or quest.
import {TILE} from './config.js';
import {castleStudyPlots} from './castle-study-plots.js';
export const COASTAL_RUINS=Object.freeze({
 P01:{name:'Lowwater Signal Station',story:'The station used to mark a single safe crossing. A surge tore its warning dish off the mast; the old gauge still stands in the palms.',rebuildKind:'tower',rebuildText:'Finish a watchtower to relight the tide station.',choice:'Guard the ford from both shoulders, or leave one gun inland to cover the Keep.'}
});
export const coastPoint=(map,u,v)=>{const h=map.size-4,w=h*190/238;return [(map.size-w)/2+w*u,2+h*v];};
const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
export function applyCoastalRuinTerrain(map){
 // The recorded island still has one open ford and an open, buildable yard.
 // Give the wreck a specific topography: a raised crescent tide berm and
 // a broad drainage swale that slopes out to the southern breach. Height
 // only: the original legal opening/plot graph and existing saves survive.
 if(!map.ledgeH||!map.ledgeW)return;
 const [cx,cz]=coastPoint(map,.329,.045),[x0,z0]=coastPoint(map,.272,.007),[x1,z1]=coastPoint(map,.401,.08);
 for(let z=Math.floor(z0);z<=z1;z++)for(let x=Math.floor(x0);x<=x1;x++){
  const k=map.idx(x,z);if(map.tiles[k]!==TILE.SAND&&!(map.tiles[k]===TILE.FOREST&&map.referenceHydroSurface?.[k]===1))continue;
  const X=x+.5-cx,Z=z+.5-cz;
  const ellipse=Math.sqrt(((X-1.9)/15.8)**2+((Z+.4)/9.7)**2);
  // Undulating western berm and old northern quay. The broken southern
  // opening remains low instead of forcing ground units uphill at the ford.
  const berm=1.48*Math.exp(-((ellipse-.82)**2)/.062)*smooth((7-Z)/4),yard=smooth((Math.abs(X)+Math.max(0,-Z)-3.8)/5);
  const station=1.45*Math.exp(-((X-6)**2/33+(Z+6.7)**2/13));
  map.ledgeW[k]=1;map.ledgeH[k]=.30+berm*yard+station;
 }
 // Real construction pads are flat, even on a wind-cut coast. The general
 // scene draws plot outlines as horizontal surfaces: a sloping prefab yard
 // buries their downhill half. Grade the individual P01 footprints and a
 // one-tile edge, not the entire island or the traveled ford.
 const [ax,az]=coastPoint(map,250/760,45/952),anchor={referenceId:'P01',x:Math.round(ax),z:Math.round(az)};
 for(const p of castleStudyPlots(map,anchor,2)){
  const alt=map.ledgeH[map.idx(Math.floor(p.cx),Math.floor(p.cz))];
  for(let z=p.z-1;z<=p.z+p.size;z++)for(let x=p.x-1;x<=p.x+p.size;x++){
   const k=map.idx(x,z);if(map.tiles[k]!==TILE.SAND)continue;
   map.ledgeW[k]=1;map.ledgeH[k]=alt;
  }
 }
}

export function tideAnnexFooting(map){
 const [targetX,targetZ]=coastPoint(map,.355,.032);
 let best=null;
 // Select a 4x3 footprint. Stay toward the southern forest edge so the
 // sheared pumping wheel can be read from the Keep even in an empty survey.
 for(let z=Math.floor(targetZ)-4;z<=targetZ+5;z++)for(let x=Math.floor(targetX)-5;x<=targetX+5;x++){
  let good=true;for(let j=-1;j<=1;j++)for(let i=-2;i<=1;i++)if(map.tiles[map.idx(x+i,z+j)]!==TILE.FOREST)good=false;
  const d=(x-targetX)**2+(z-targetZ)**2;if(good&&(!best||d<best.d))best={d,x,z};
 }
 return best;
}

// Only opted-in *new flagship* saves receive these final two plots. A derelict
// dredger's salvage cut lies west of the mainland landing. Neither pad seals
// or even occupies the existing island ford. No free income on founding.
export function appendNorthBaySalvage(map,site,plots,includeLock=false,sections=false){
 if(site?.referenceId!=='P01')return plots;
 const [mouthX,landingZ]=coastPoint(map,.329,.125);
 const list=[['mine',-10,4],['tower',-5,2]];
 const fitted=[];
 for(const [kind,ox,oz] of list){
  const x=Math.floor(mouthX)+ox,z=Math.floor(landingZ)+oz;
  // Include a walking apron, not just a 2x2 artwork. Refuse to silently
  // extend a mainland cut into protected water, forestry, or the ford itself.
  for(let j=-1;j<=2;j++)for(let i=-1;i<=2;i++){
   if(!map.isWalkable(x+i,z+j) || (i>=0&&i<2&&j>=0&&j<2&&!map.isBuildable(x+i,z+j)))return plots;
  }
  fitted.push({id:plots.length+fitted.length+1,kind,x,z,size:2,cx:x+1,cz:z+1,tier:0,paid:0,branch:null,coastalSalvage:true});
 }
 if(includeLock){
  // Lowwater’s tidal curtain crosses the shallow lip, directly in front
  // of the two inland towers. Deep water, not decorative fencing,
  // closes either end. The central two tiles form a friendly arch.
  const z=site.z+10, tiles=[];
  for(let x=site.x-12;x<=site.x+12;x++)if(map.isWalkable(x,z))tiles.push([x,z]);
  if(tiles.length>=4&&tiles.every(([x],i)=>x===tiles[0][0]+i)){
   const mid=Math.floor((tiles.length-1)/2),gate=tiles[mid];
   fitted.push({id:plots.length+fitted.length+1,kind:'wall',role:'rampart',name:'Lowwater Tide Gate',
    x:tiles[0][0],z,size:1,cx:gate[0]+.5,cz:z+.5,tiles,gate,arch:tiles.slice(mid,mid+2),anchor:gate,
    wallWalk:tiles.filter((_,i)=>i!==mid&&i!==mid+1).map(([x,z])=>[x,z,0,-1]),coastalLock:true,tier:0,paid:0,branch:null});
   if(sections){
    const whole=fitted.pop(),pieces=[whole.arch,...tiles.filter(t=>!whole.arch.includes(t)).map(t=>[t])];
    for(const [i,part] of pieces.entries()){
     const [x,z]=part[0];
     fitted.push({...whole,id:whole.id+i,name:i?'Tide curtain '+(x<gate[0]?'west ':'east ')+Math.abs(x-gate[0]):whole.name,
      tiles:part,gate:i?null:gate,arch:i?[]:part,anchor:[x,z],x,z,cx:x+.5,cz:z+.5,wardGate:gate,wardTiles:tiles,
      wallWalk:i?[[x,z,0,-1]]:[],ruinSection:true});
    }
   }
  }
 }
 return [...plots,...fitted];
}
