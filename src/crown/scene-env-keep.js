import { Stonework, facing } from '../briarford-heraldry.js';
import { shade, blend, TAU, sides } from '../captains/sculpt.js';
import { vault } from './scene-env-masonry.js';
import { chalk, copper, deep, dusk, ember, flash, gold, ink, rock, sea, lancet, sash, sunstone, swept } from './scene-env-spires.js';

function gatehouse(a) {
  a.course(0,0,4.065,2.856,.426,[[-.133,.17,ink],[.27,.16,dusk],[.416,.143,rock],
    [.623,-.061,rock],[1.622,-.187,0xe4af98],[1.743,.085,ink],[1.982,.138,rock],
    [2.061,.141,chalk],[2.135,.033,dusk]]);
  const at=facing(0,3.012);
  const door=[at(-1.166,0,.046),at(1.166,0,.046)];
  for(let j=0;j<=10;j++) {
    const t=Math.PI*j/10;
    door.push(at(1.194*Math.cos(t),1.021+.918*Math.sin(t),.061));
  }
  a.facet(ink,door,at(0,1.079,.086));
  vault(a,0,3.044,.988,1.162,.775,.426,.217,dusk,chalk,9);
  for(let j=-3;j<=3;j++) {
    const x=j*.295,y=.927+.792*Math.sqrt(1-x*x*.762);
    a.block(copper,x,0,3.139,.203,y,.121,0,.045);
  }
  a.block(gold,0,.659,3.241,2.319,.134,.141);
  for(const s of sides) {
    a.course(1.373*s,3.031,.226,.167,.096,[[-.094,.114,ink],[.267,.106,rock],[.415,.064,chalk],
      [.966,0,rock],[1.061,.073,gold]]);
    for(let i=0;i<4;i++) {
      const z=(i-1.5)*1.161;
      a.block(rock,s*4.019,1.888,z,.641,.764,.692);
      a.block(chalk,s*4.019,2.564,z,.714,.197,.77);
    }
  }
}

// Wide square roots, a pinched waist and opposing swept horns reproduce
// Highmere's distinctive outline within the same 9 by 7 collision box.
function belfry(a,s,light) {
  const x=2.938*s,z=-.476;
  a.course(x,z,1.04,1.024,.146,[[1.827,.283,dusk],[2.327,.321,rock],[2.548,.129,chalk],
    [4.024,-.139,0xb68988],[5.166,-.182,0xffc18c],[5.977,-.058,chalk],[6.029,.126,dusk],
    [6.143,.185,copper],[6.478,.225,gold],[6.557,.14,flash]]);
  lancet(a,facing(x,z,0,.946),4.737,.578,1.116);
  lancet(a,facing(x,z,s*Math.PI/2,.957),4.784,.439,.927);
  swept(a,x,6.443,z,1.348,1.265,2.005,-s*.765);
  const u=3.004*s,v=1.892;
  a.course(u,v,.883,.865,.143,[[-.078,.274,ink],[.347,.249,rock],[.531,.189,chalk],
    [.744,.03,dusk],[1.761,-.072,rock],[1.833,.13,copper],[1.971,.134,gold],
    [2.928,.028,0xe5ac8e],[3.113,.268,copper],[3.214,.34,gold]]);
  lancet(a,facing(u,v,0,.937),2.046,.579,1.063);
  for(const side of sides)lancet(a,facing(u,v,side*Math.PI/2,.958),2.117,.469,.832);
  swept(a,u,3.121,v,1.331,1.353,1.607,s*.186,sea);
  const offset=u-s*.769;
  a.drum(offset,2.917,[[.564,.158,ink],[1.382,.128,dusk],[1.671,.334,copper],[1.841,.327,gold],[1.887,.242,ember]],6);
  light(offset,2.917,1.899,.652);
}

// The bell hangs across the open gap between the spires, tipped out
// above the arch so its lip, clapper and green tie read from overhead.
function bell(a) {
  const pivot=5.994, rear=-.757,angle=.984;
  const cos=Math.cos(angle), sin=Math.sin(angle);
  const tilt=(x,y,z,c)=>[x,pivot+y*cos+z*sin,rear-y*sin+z*cos,c];
  const oak=0x722e22;
  a.block(ink,0,pivot,rear,5.146,.579,.778);
  a.block(oak,0,pivot+.063,rear,5.18,.486,.834);
  for(const x of [-1.868,-.294,.294,1.868]) {
    a.block(copper,x,pivot-.071,rear,.264,.687,.954);
    a.block(gold,x,pivot+.047,rear,.196,.584,.993);
  }
  a.tube(copper,[tilt(0,-.183,0,.262),tilt(0,-.86,0,.237)],8);
  const bronze=0xff861c;
  const rim=(y,r,c)=>Array.from({length:16},(_,i)=>{
    const t=i*TAU/16;
    const bright=.481+.789*Math.cos(t+.267)**2;
    const sun=Math.max(0,Math.cos(t+.73))**14;
    return tilt(Math.sin(t)*r,y,Math.cos(t)*r,blend(shade(c,bright),flash,sun*.446));
  });
  a.patch(gold,[
    rim(-3.011,.244,copper),rim(-3.37,1.45,0x742143),rim(-3.379,1.762,gold),
    rim(-3.193,1.711,flash),rim(-3.124,1.58,copper),rim(-2.767,1.333,bronze),
    rim(-2.616,1.34,gold),rim(-2.514,1.327,flash),rim(-2.421,1.238,copper),
    rim(-1.497,1.041,bronze),rim(-1.173,1.053,gold),rim(-1.103,1.131,copper),
    rim(-.991,1.102,flash),rim(-.861,1.001,gold),rim(-.618,.744,bronze),rim(-.514,.343,copper),
  ],{closed:true,caps:true,flat:true});
  a.tube(ink,[tilt(0,-3.011,0,.113),tilt(0,-3.756,0,.108)],7);
  const [x,y,z]=tilt(0,-3.892,0);
  a.oval(gold,x,y,z,.334,.364,.356,8,5);
  sunstone(a,(x,y,z,c)=>tilt(x,y-1.842,z+1.187-y*.205,c),.684);
  sash(a,1.577,6.336,-.311,-1,1.106);
}

export function riverGate(light) {
  const a=new Stonework();
  gatehouse(a);
  for(let i=0;i<4;i++) {
    const c=i===0?chalk:i===3?dusk:rock;
    a.block(c,0,2.135,2.739-i*.49,3.07+i*.193,.144+i*.153,.598);
  }
  a.drum(0,.34,[[2.124,1.631,dusk],[2.552,1.6,ink],[2.598,1.63,copper],[2.654,1.565,gold],[2.693,1.387,deep]],12);
  for(const s of sides)belfry(a,s,light);
  bell(a);
  return a.finish('river-gate');
}
