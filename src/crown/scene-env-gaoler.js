import { shade, TAU, sides } from '../captains/sculpt.js';
import { copper, gold, flash } from './scene-env-spires.js';

export const soot=0x120d2b, iron=0x26224b, steel=0x5e5691, glint=0xaba4e1;

// Face plates lift towards the camera. Their shapes still read when the
// grilles are projected almost edge-on at the bottom of a phone screen.
function plate(a,x,y,z,r,slope) {
  const si=Math.sin(slope),co=Math.cos(slope);
  function at(u,v,w,c) {
    return [x+u*r,y+(co*v+si*w)*r,z+(co*w-si*v)*r,c];
  }
  function cast(shape,planes) {
    const loops=planes.map(([k,w,c])=>shape.map(([u,v])=>at(u*k,v*k,w,c)));
    a.patch(copper,loops,{closed:true,caps:true,flat:true});
  }
  return {at,cast};
}

export function padlock(a,x,y,z,r) {
  const {at,cast}=plate(a,x,y,z,r,.713);
  const shield=[[-1,.296],[-.621,.763],[.621,.763],[1,.296],[.776,-.637],[0,-1.12],[-.776,-.637]];
  cast(shield,[[.921,-.466,iron],[1,-.193,steel],[1,.003,soot],[.947,.149,copper],
    [.815,.274,gold],[.708,.299,flash],[.654,.253,copper],[.578,.284,gold]]);
  cast([[-.189,-.566],[.189,-.566],[.09,-.102],[.187,-.025],[.189,.184],[.096,.291],
    [-.096,.291],[-.189,.184],[-.187,-.025],[-.09,-.102]],[[1,.302,soot],[1,.311,soot]]);
  const loop=[[-.472,.523],[-.472,.981],[-.271,1.212],[.244,1.212],[.472,.981],[.472,.523]];
  a.tube(glint,loop.map(([u,v])=>[...at(u,v,-.064).slice(0,3),r*.139]),6,{flat:true});
}

// The Gaoler's spiked golden mask recurs on each locked doorway.
export function mask(a,x,y,z,r) {
  const {at,cast}=plate(a,x,y,z,r,.754);
  const skull=[[0,.792],[.622,.621],[.884,.29],[.752,-.368],[.461,-.494],
    [.343,-.821],[0,-.94],[-.343,-.821],[-.461,-.494],[-.752,-.368],[-.884,.29],[-.622,.621]];
  cast(skull,[[1,-.418,soot],[1,.037,iron],[.871,.088,copper],[.795,.311,gold],[.743,.326,flash]]);
  for(const s of sides) {
    const eye=[[.094,-.033],[.569,.193],[.512,-.186],[.209,-.232]].map(([u,v])=>[s*u,v]);
    cast(eye,[[1.076,.333,soot],[.894,.341,soot],[.718,.353,shade(0xce41ff,2.2)]]);
    const brow=[[.012,-.079],[.071,.231],[.782,.486],[.541,.116]].map(([u,v])=>[s*u,v]);
    cast(brow,[[1,.273,copper],[1,.342,gold],[.841,.427,flash]]);
    const fang=[[.107,-.428],[.217,-.428],[.177,-.72]].map(([u,v])=>[s*u,v]);
    cast(fang,[[1,.331,copper],[1,.341,iron]]);
    const thorn=[[.596,.026,.213,copper],[.982,.359,.25,gold],[1.082,.678,.143,flash],[1.053,1.141,.007,gold]];
    a.tube(gold,thorn.map(([u,v,w,c])=>[...at(s*u,v,-.063).slice(0,3),w*r,w*r,c]),5,{flat:true});
  }
  cast([[-.143,-.326],[0,-.061],[.143,-.326]],[[1,.337,soot],[1,.346,soot]]);
}

export function shard(a,x,y,z,r,h,tint,tilt=0) {
  const ring=(w,v,c)=>Array.from({length:5},(_,i)=>{
    const t=i*TAU/5;
    return [x+tilt*v+w*r*Math.sin(t),y+h*v,z+w*r*Math.cos(t),shade(c,i%2?.75:1.4)];
  });
  a.patch(tint,[ring(.642,0,iron),ring(1,.632,tint),ring(.477,.817,shade(tint,1.65)),
    ring(.018,1,glint)],{closed:true,caps:true,flat:true});
}
