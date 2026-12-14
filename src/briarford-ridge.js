// Two broken halves of the old sun gate. Each faces the Crossroads.
// The road between them is completely open, including the first and
// last walkable columns. Keep the peaks on the south lip of the rocks
// so their silhouette never intrudes into the northern capture circle.
import { makeRNG } from './utils.js';
import { TAU, shade, sides } from './captains/sculpt.js';
import { Masonry } from './briarford-stone.js';

const shale = [0x66667d,0x8d8091,0x7b8293,0xa19188,0x687f84,0x878598];
const grass = [0x779034,0x7c944d,0x9bab56,0x8e9c53];
const slate = 0x453f54, ash = 0xafa59d, pale = 0xd5c6a6;
const brass = 0xbe8e50, patina = 0x567d77;
const solid = { flat:true };

function fir(art,x,y,z,h,tilt) {
  art.stack(0x513732, [[y-.26,h*.093,h*.087,z,x],[y+h*.81,.05,.05,z,x+tilt]],5);
  for(let i=0;i<4;i++) {
    const radius=h*(.32-i*.046), u=i*.174;
    const at=(level,r,tint) => [y+h*(level+u),r*radius,r*radius,z,x+tilt*(u+level),tint];
    art.stack(0x314951, [at(.096,.8,0x263b47),at(.131,1,0x30635d),
      at(.36,.48,0x4b8570),at(.482,.012,0x96b255)],9, {
      start:i*.82,flat:true,caps:false,warp(p,a,row,j) {
        if (row < 2) p[1] += ((j%2)*.08-.044)*h+.034*Math.sin(3*a);
      },
    });
  }
}

// Wedge-shaped voussoirs. A course is missing from each ruined crown.
function arch(art,x,y,z,side) {
  const outer=1.17;
  const corner=(radius,t,front) => [x+side*Math.cos(t)*radius, y+Math.sin(t)*radius,z+front];
  for(let i=0;i<9;i++) {
    if (i>(side<0 ? 6 : 4)) continue;
    const a=Math.PI*i/9+.008,b=Math.PI*(i+1)/9-.008;
    const keystone=i===4;
    const row=(r,p,q,lip,c) => [
      [...corner(r,p,-lip),c],[...corner(r,p,lip),c],
      [...corner(r,q,lip),c],[...corner(r,q,-lip),c],
    ];
    const radius=outer+(keystone ? .14 : 0), k=keystone ? .53 : .42;
    art.patch(ash,[row(.79,a,b,k,slate),row(.91,a,b,k,i%3 ? ash : patina),
      row(radius-.065,a,b,k,i%3 ? pale : ash),
      row(radius,a+.036,b-.036,k-.066,pale)],
    {closed:true,caps:true,flat:true,flip:side===1});
    if (keystone) {
      art.facet(brass, [[x-.18,y+1.13,z+.535],[x,y+.93,z+.535],
        [x+.18,y+1.13,z+.535],[x,y+1.26,z+.535]],[x,y+1.13,z+.66,pale]);
    }
  }
}

function shrine(art,x,z,side) {
  const y=2.16;
  art.block(slate,x,y-.44,z,3.34,.58,1.93);
  art.block(ash,x,y+.07,z,3.01,.26,1.65);
  art.block(patina,x,y+.27,z,2.81,.16,1.44);
  for(const s of sides) {
    const u=x+1.01*s;
    art.block(slate,u,y+.37,z,.84,.19,1.28);
    art.block(ash,u,y+.5,z,.76,.34,1.12);
    if(s!==side) continue;
    art.block(0x827677,u,y+.78,z,.6,.46,.95);
    art.block(pale,u,y+1.14,z,.87,.21,1.17);
    art.block(patina,u,y+1.34,z,.75,.093,1.06);
  }
  arch(art,x,y+1.42,z,side);
  // A bronze collar and an engraved dawn disk, now cracked and weathered.
  art.stack(slate, [[y+.38,.88,.72,z,x],[y+.72,.85,.71,z,x,ash]],7,solid);
  const sun = (r,d,c) => Array.from({length:12},(_,j)=>{
    const a=TAU*j/12;
    return [x+r*Math.cos(a),y+1.15+r*Math.sin(a)*.86+d*.42,z+d-.47*r*Math.sin(a),c];
  });
  art.patch(brass,[sun(.56,0,slate),sun(.65,.21,brass),sun(.54,.32,pale),
    sun(.47,.32,patina),sun(.33,.24,slate),sun(.275,.35,brass),sun(.046,.42,0xffdb8d)],
  {closed:true,flat:true,caps:true});
}

function ivy(art,x,y,z,rng) {
  for(let side=-1;side<=1;side++) {
    const length=5+Math.floor(rng()*4);
    const vine=(i)=>[x+side*.17+.09*Math.sin(i*.92+side),y-.12*i,z+.11*Math.sin(i*.54)];
    const spine=Array.from({length:length+1},(_,j)=>[...vine(j),.026]);
    art.tube(0x435425,spine,3,{caps:false});
    for(let i=0;i<length;i++) {
      const [u,h,v]=vine(i),w=(i%2 ? 1 : -1)*(.19-i*.009);
      art.facet(i%2 ? 0x769839 : 0x466b35,
        [[u,h,v],[u+w,h+.025,v+.1],[u+1.5*w,h-.15,v+.16],[u+.34*w,h-.105,v+.13]],
        [u+w*.77,h-.043,v+.148,0xaec659]);
    }
  }
}

// Stepped columns along the blocked footprint. The outer loop drops
// below the terrain, the inner lip closes over the original hilltop.
const silhouette = [
  [30.45,30.53,1.63],[31.23,30.28,1.95],[31.90,30.29,2.11],
  [32.44,29.42,2.37],[33.3,29.26,2.39],[34.3,29.3,2.58],[35.21,29.39,2.46],
  [35.79,29.68,2.29],[36.44,29.42,1.94],[37.45,29.57,1.67],
  [37.59,30.64,2.22],[37.35,31.17,2.3],[37.73,32.54,2.95],
  [37.47,33.27,3.31],[37.54,34.59,2.56],[36.52,34.71,2.47],
  [35.83,34.43,2.18],[35.57,35.49,2.62],[34.32,35.61,3.15],
  [33.74,35.28,2.89],[32.7,35.54,2.48],[31.55,35.56,2.27],
  [31.32,34.73,2.38],[30.38,34.6,2.53],[29.45,34.46,2.1],
  [29.56,33.52,2.31],[29.18,32.8,1.82],[29.52,31.56,1.69],
  [30.32,31.45,1.89],
];

function cliffs(art,x,rng) {
  const pick=list=>list[Math.floor(rng()*list.length)];
  const columns=silhouette.map(([u,z,h])=>{
    const stone=pick(shale), turf=pick(grass);
    const drop=rng()*.25,hgt=h+rng()*.21;
    const at=(height,k,color)=>[x(u+(33.48-u)*k),height,z+(32-z)*k,color];
    const mid=h*.49+.26;
    const cap=hgt>2.5 ? turf : shade(stone,1.15);
    return [
      at(.28,0,shade(stone,.17)),at(mid-drop,-.018,shade(stone,.73)),
      at(mid+.025-drop,.033,shade(stone,1.13)),at(mid+.07-drop,.025,shade(stone,.54)),
      at(hgt-.31,.093+rng()*.071,stone),
      at(hgt-.14,.177,shade(stone,1.42)),at(hgt-.116,.19,shade(cap,.83)),at(hgt,.24,cap),
      at(Math.max(2.19,hgt-.14),.51,shade(cap,.64))
    ];
  });
  const rows=columns[0].map((_,i)=>columns.map(col=>col[i]));
  art.patch(slate,rows,{closed:true,flat:true});
  art.facet(ash,rows.at(-1),[x(33.48),2.26,32,slate]);
}

function ridgeShoulder(map,art,side,rng) {
  const x=w=>side===-1 ? w : map.size-w;
  const pick=list=>list[Math.floor(rng()*list.length)];
  const start=art.points.length;
  cliffs(art,x,rng);
  const slabs=[
    [32.55,30.45,.93,2.34,.95],[35.71,30.66,.97,2.68,1.14],
    [36.61,31.26,.77,2.56,1.04],[36.63,32.83,.84,3.18,1.25],
    [31.55,32.71,1.17,2.87,1.37],[30.17,32.25,.89,2.27,.99],
    [33.13,34.81,.79,2.44,.89],[31.66,34.78,.66,1.69,.83],
    [34.04,35.36,1.02,1.37,.48],[30.12,33.56,.91,1.77,1.19],
    [36.97,34.44,.79,1.38,.46],
  ];
  for(const [u,z,w,h,d] of slabs) {
    art.rock(rng,x(u),.38,z,w,h*(.94+rng()*.13),d,pick(shale),rng()<.45 ? pick(grass) : null);
  }
  for(let i=0;i<19;i++) {
    const u=30.5+i*.36, z=(u<31.4 || u>35.6 ? 34.54 : 35.57)+.084*Math.cos(i*1.62);
    art.rock(rng,x(u),.46,z,.26+rng()*.22,.38+rng()*.68,.21+rng()*.091,pick(shale));
  }
  // Dress the reverse slope only below the sight line from the path.
  // At maximum zoom the camera climbs a little over one unit for every
  // unit south. Leave the first third of a tile clear for the hero ring.
  for (let i=start; i<art.points.length; i+=3) {
    const z=art.points[i+2];
    if (z>33) continue;
    const u=art.points[i];
    let edge=31;
    while (edge>=27 && !map.isWalkable(Math.floor(u),edge)) edge--;
    const limit=map.groundY(u,edge+.78)+Math.max(.17,z-edge-1.41);
    art.points[i+1]=Math.min(art.points[i+1],limit);
  }
  const altar=x(33.89);
  shrine(art,altar,33.27,side);
  ivy(art,altar+side,3.62,33.94,rng);
  ivy(art,x(34.47),3.11,34.97,rng);
  ivy(art,x(36.99),3.12,33.58,rng);
  ivy(art,x(30.47),2.63,34.29,rng);
  fir(art,x(31.37),2.04,33.29,1.44,.19*side);
  fir(art,x(36.55),2.28,33.22,1.89,-.16*side);
  fir(art,x(36.87),1.34,34.31,1.37,.074*side);
}

export function briarfordRidge(map) {
  const art = new Masonry(), rng = makeRNG(map.seed * 53 + 89);
  for (const side of sides) ridgeShoulder(map,art,side,rng);
  return art.mesh('briarford-sun-gate');
}
