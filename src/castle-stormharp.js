import {landmarkInSight,landmarkPlots,landmarkOwned} from './castle-landmark-sight.js';
import {TILE} from './config.js';
// P03, original Iron Rain location. Wind surveyors fled when a white squall
// buckled the crown of their storm harp. Freight crews used the leeward gap
// to get timber out; the windward yard was deliberately never sealed north.
export function gradeStormHarp(m){
 m.stormHarpYard=true;
 for(let z=27;z<=60;z++)for(let x=227;x<=258;x++){
  const k=m.idx(x,z),d=((x-247)/12)**2+((z-38)/9)**2;
  m.ledgeH[k]+=1.85*Math.exp(-d);
  // Exposed sounding ledge. Keep the same impassable silhouette, but
  // remove tree crowns screening the wind instrument on its rock plinth.
  if(m.tiles[k]===TILE.FOREST && ((x-247.4)/6.0)**2+((z-37.2)/3.1)**2<1){
   m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=1.2+.65*Math.cos((x-247)*.42);m.ledgeW[k]=1;
  }
 }
}
export function stormSections(ps){
 let id=Math.max(0,...ps.map(p=>p.id))+1;
 for(const [n,tiles,gi,dx,dz] of [['Windward shutter',Array.from({length:7},(_,i)=>[234,42+i]),2,1,0],['Leeward timber port',[[242,55],[243,55],[244,55]],1,0,-1]]){
 const gate=tiles[gi];
 for(const [i,at] of tiles.entries()){const [x,z]=at;
 ps.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,name:n+' · '+(gi===i?'gate':'baffle '+(i+1)),x,z,size:1,cx:x+.5,cz:z+.5,anchor:at,tiles:[at],arch:i===gi?[at]:[],gate:i===gi?at:null,wardGate:gate,wardTiles:tiles,wallWalk:i===gi?[]:[[x,z,dx,dz]],tier:0,paid:0,branch:null});}
 }return ps;
}
export function syncHarp(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'P03');
 const game=a.game;if(!a.terrain)return;
 const show=landmarkInSight(a.map,'P03',vision);
 let g=a.terrain.userData.harp;if(!g&&!show)return;
 if(!g){g=new T.Group();a.terrain.userData.harp=g;a.terrain.add(g);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.82,side:T.DoubleSide}),chalk=mat(0xa19e8e),teal=mat(0x587977),copper=mat(0xa76849),iron=mat(0x495258);
 const box=(q,x,y,z,w,h,d,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;q.add(o);return o;};
 for(const p of stormSections([])){const q=new T.Group();q.userData.name=p.name;q.userData.xy=[p.cx,p.cz];g.add(q);
 const y=a.map.groundY(p.cx,p.cz),side=p.x===234;
 for(let i=0;i<3;i++){const H=(p.gate?[.59,.12,.34]:[.55,1.03,.68])[i],o=(i-1)*.32;box(q,p.cx+(side?0:o),y+H/2,p.cz+(side?o:0),side?.68:.30,H,side?.30:.68,i===1?teal:chalk);}
 }
 // Repeated freight runs wore a winding pair of pale wheel tracks from
 // the western breach to the instrument and around to the mill.
 const tracks=[[[230,45],[234.4,44.7],[238,44],[240.2,40.4],[244.5,39.7],[247.1,40.9]],[[238,44],[240.4,47.8],[244.3,50.3],[244,54],[243.4,57.4]]];
 for(const path of tracks){const vs=[],cs=[],indices=[];let n=0;
 for(let j=1;j<path.length;j++){const [x,z]=path[j-1],[u,v]=path[j],L=Math.hypot(u-x,v-z),nx=(v-z)/L,nz=-(u-x)/L,N=Math.ceil(L/.45);
 for(let k=0;k<=N;k++){const t=k/N,X=x+(u-x)*t,Z=z+(v-z)*t;
 for(let c=-4;c<=4;c++){const f=c/4,w=f*(1.08+.11*Math.sin(n*.49)),A=X+nx*w,B=Z+nz*w;
 vs.push(A,a.map.groundY(A,B)+.058,B);cs.push(.35,.30,.20,(1-f*f)*(.39+.27*Math.exp(-((Math.abs(f)-.5)**2)/.04)));
 const h=n*9+c+4;if(n&&c>-4)indices.push(h-10,h-9,h,h-10,h,h-1);}
 n++;}}
 const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(vs,3));b.setAttribute('color',new T.Float32BufferAttribute(cs,4));b.setIndex(indices);
 const surf=new T.Mesh(b,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));surf.userData.xy=path[2];g.add(surf);}
 // Battered open wind organ: three swept ribs and bronze resonators on an
 // existing blocked knuckle. Broken eastern harp strings reappear on repair.
 const rig=new T.Group();rig.userData.xy=[247.5,37.5];g.add(rig);const [x,z]=rig.userData.xy,y=a.map.groundY(x,z);rig.position.set(x,y,z);
 const beam=(q,A,B,w,mat)=>{const v=new T.Vector3(...A),u=new T.Vector3(...B),d=u.clone().sub(v),o=new T.Mesh(new T.CylinderGeometry(w*.65,w,d.length(),6),mat);o.position.copy(v.lerp(u,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());q.add(o);o.castShadow=true;};
 for(let i=0;i<3;i++){const top=[-1.85+i*1.65,5.3+(i===1?1.55:0),-.6+i*.22],foot=[-.8+i*.8,.3,0];
 beam(rig,foot,top,.30,teal);beam(rig,[foot[0],.25,-1.25],top,.14,copper);
 beam(rig,top,[top[0]-.72,top[1]+.56,top[2]-.14],.20,chalk);
 if(i<2){const h=3.4+i*1.6;box(rig,foot[0]+.32,h*.5+.47,.16,.34,h,.46,iron);}}
 const blade=(q,pts,mat)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.computeVertexNormals();q.add(new T.Mesh(geo,mat));};
 blade(rig,[-1.91,5.1,-.55,-.38,2.1,-.10,-.23,6.45,-.48],copper);
 const saved=new T.Group();rig.add(saved);rig.userData.saved=saved;
 blade(saved,[-.16,6.45,-.46,1.35,5.06,-.15,.61,2.3,-.13],teal);
 for(let i=0;i<5;i++)beam(saved,[.12+i*.23,5.97-i*.17,-.2],[.13+i*.17,1.65,.41],.035,chalk);
 // An asymmetric swept resonance bow, bright edge to the sky and a fan
 // of remaining strings. Read as a harp rather than three square pylons.
 const arch=[[-3.4,2.6,.5],[-3.05,4.82,.35],[-2.1,6.14,.14],[-.6,6.94,0],[1.30,6.82,-.14],[2.74,5.96,-.23],[3.36,4.72,-.23]];
 for(let i=1;i<arch.length;i++){beam(rig,arch[i-1],arch[i],.23,copper);}
 for(let i=1;i<6;i++){const p=arch[i];beam(i===4?saved:rig,p,[p[0]*.52+.18,1.24,.58],.055,chalk);}
 beam(rig,arch[0],[-1.38,.35,.78],.27,iron);beam(rig,[1.06,.4,.15],arch.at(-1),.28,teal);
 // Tilted copper vanes widen the silhouette, especially the torn west sail.
 blade(rig,[-2.88,4.65,.45,-2.15,5.93,.21,-.68,2.44,.44],copper);
 blade(saved,[1.4,6.55,-.2,2.59,5.80,-.24,1.0,2.83,.13],copper);
 // A cantilever timber slide at the southern notch. Its frame occupies
 // the solid forest shoulder; a leaning spar points to the legal gate.
 const yard=new T.Group();yard.userData.xy=[245.6,55.5];g.add(yard);
 const Y=a.map.groundY(245.6,55.5);yard.position.set(245.6,Y,55.5);
 const lumber=mat(0x785841);
 for(const k of [-.65,.65]){
  box(yard,.12,1.15,k,.33,2.3,.35,chalk);beam(yard,[.15,2.25,k],[-1.36,3.85,k],.15,lumber);
  beam(yard,[.28,.4,k],[-1.42,3.75,k],.115,iron);}
 beam(yard,[-1.36,3.83,-.73],[-1.36,3.83,.73],.18,copper);
 beam(yard,[-1.26,3.72,.59],[-1.26,2.15,.59],.042,iron);
 for(let j=0;j<4;j++)beam(yard,[.4+j*.30,.36,-1.4],[.36+j*.30,.40,1.55],.19,lumber);
  box(rig,0,.18,0,2.48,.65,2.12,chalk);
 // Splayed baffles follow the high, unwalkable windbreak, never the open
 // apron. Their varied angles make the ruined instrument a silhouette.
 for(const [X,Z,H] of [[244.4,36.8,2.5],[245.7,37.3,3.3],[249.2,37.1,2.6],[250.5,36.6,1.8]]){
 if(a.map.isWalkable(X|0,Z|0))continue;
 const q=new T.Group();q.userData.xy=[X,Z];g.add(q);q.position.set(X,a.map.groundY(X,Z),Z);box(q,0,H/2,0,.56,H,1.5,teal).rotation.z=.17;box(q,0,.23,0,1.08,.46,1.82,chalk);}
 }
 g.visible=show;if(!show)return;
 for(const q of g.children){const [x,z]=q.userData.xy,p=q.userData.name&&sitePlots.find(p=>p.name===q.userData.name);q.userData.plotId=p?.id;q.visible=!p?.tier&&vision.some(s=>Math.hypot(x-s.x,z-s.z)<s.radius);
 if(q.userData.saved)q.userData.saved.visible=landmarkOwned(game,a.map,'P03')&&game.buildings.some(b=>b.kind==='mill'&&!b.dead);}
}
