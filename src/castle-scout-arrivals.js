// Arrivals sit on the creep-free approaches of different ruins. Flood OUT from
// their claim centres so an island across a ford never qualifies by proximity.
import {makeRNG} from './utils.js';
// With fixed pairs, draw a few more safe approaches. Keep seat zero's seeded
// start and prefer two equally close allies with room between rival teams.
function pairApproaches(points, sides) {
  const distance = (a,b) => Math.round(Math.hypot(points[a][0]-points[b][0],points[a][1]-points[b][1]));
  let best = Infinity, choice;
  for (let mate=1; mate<points.length; mate++) {
    for (let a=1; a<points.length; a++) for (let b=a+1; b<points.length; b++) {
      if (a===mate || b===mate) continue;
      const us=distance(0,mate), them=distance(a,b);
      const cross=[distance(0,a),distance(0,b),distance(mate,a),distance(mate,b)];
      const score=2*(Math.abs(us-64)+Math.abs(them-64)) + Math.abs(us-them)
        + 6*Math.max(0,88-Math.min(...cross)) + Math.abs(144-Math.min(...cross))
        + Math.max(0,Math.max(...cross)-224);
      if (score>=best) continue;
      best=score;
      choice={mate,a,b};
    }
  }
  const rivals=[points[choice.a],points[choice.b]];
  return sides.map((team,seat)=>team!==sides[0]?rivals.shift():points[seat===0?0:choice.mate]);
}
export function castleScoutArrivals(map, nests, nodes, count, seed, sides=null) {
  const roll=makeRNG((seed ^ 0x483a7bc1) >>> 0), sites=[...map.sites], out=[];
  const paired=count===4 && sides?.length===4 && new Set(sides).size===2
    && sides.filter(s=>s===sides[0]).length===2;
  for(let i=sites.length-1;i>0;i--){const j=Math.floor(roll()*(i+1));[sites[i],sites[j]]=[sites[j],sites[i]];}
  const size=map.size;
  for(const s of sites){
    const sx=Math.floor(s.x),sz=Math.floor(s.z);
    if(!map.isWalkable(sx,sz))continue;
    const q=[[sx,sz]],seen=new Set([sz*size+sx]);let chosen=null,n=0;
    for(let i=0;i<q.length;i++){
      const [x,z]=q[i], px=x+.5,pz=z+.5, d=Math.hypot(px-s.x,pz-s.z);
      if(d>=8 && d<=14 && x>=10 && z>=10 && x<size-10 && z<size-10 &&
        nests.every(h=>Math.hypot(px-h.x,pz-h.z)>=18) &&
        nodes.every(h=>Math.hypot(px-h.x,pz-h.z)>=14) &&
        out.every(([a,b])=>Math.hypot(px-a,pz-b)>=24) && roll()<1/++n)chosen=[px,pz];
      for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
        const k=b*size+a;
        if(a<0||b<0||a>=size||b>=size||seen.has(k)||Math.hypot(a+.5-s.x,b+.5-s.z)>15||!map.isWalkable(a,b))continue;
        seen.add(k);q.push([a,b]);
      }
    }
    if(chosen)out.push(chosen);
    if(out.length===(paired?16:count))break;
  }
  if(out.length>=count)return paired?pairApproaches(out,sides):out;
  throw Error('Iron Rain has too few safe, reachable scouting arrivals');
}
