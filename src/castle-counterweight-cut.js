import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
import {TILE} from './config.js';
// P02 — Counterweight Cut. Original Iron Rain history, not recovered CCD lore:
// To keep their ore trains from the Regent, the hoist crew dropped the load
// into the cut. A broken sheave hangs over the upper bore; rails split for
// the remaining mills below. The keep occupies their old winding yard.
const lines=[
 ['Cable throat',[[186,50],[187,50]],0,1],
 ['Ore brake',Array.from({length:6},(_,i)=>[183+i,57]),3,-1]
];
// High winding yard drops to the southern timber landings. Leave playable tiles
// untouched; the common graded-walk pass bounds every traversable transition.
export function gradeCut(map){
 if(map.size!==384)return;
 for(let z=33;z<72;z++)for(let x=163;x<207;x++){
 const k=map.idx(x,z),edge=Math.min(1,(x-163)/6,(206-x)/7,(z-33)/6,(71-z)/4);
 if(edge<=0)continue;
 const crown=Math.min(2.7,Math.max(0,(66-z)*.19));
 map.ledgeH[k]+=edge*crown;
 // The crew stripped this hooked face to bedrock. Only swap barriers for
 // barriers, never an open path, a gold-bearing cell, or a building pad.
 const seam=(x>=188&&x<=194&&z>=50&&z<=53)||(x>=180&&x<=186&&z>=46&&z<49);
 if(seam&&map.tiles[k]===TILE.FOREST){map.tiles[k]=TILE.MOUNTAIN;map.ledgeH[k]+=Math.min(2.6,.65+(x>=188?x-188:48-z)*.47);}
 }}
export function cutSections(plots,legacy=false){
 let id=1+Math.max(0,...plots.map(p=>p.id));
 for(const [label,ward,opening,inside] of lines)(legacy&&label==='Cable throat'?[[186,49],[187,49]]:ward).forEach(([x,z],i)=>{
 const tiles=legacy&&label==='Cable throat'?[[186,49],[187,49]]:ward,gate=i===opening,at=[x,z],pass=tiles[opening];
 plots.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,name:label+' · '+(gate?'gate':'pier '+(i+1)),x,z,size:1,cx:x+.5,cz:z+.5,anchor:at,tiles:[at],arch:gate?[at]:[],gate:gate?at:null,wardGate:pass,wardTiles:tiles,wallWalk:gate?[]:[[x,z,0,inside]],tier:0,paid:0,branch:null});
 });return plots;
}
export function syncCut(a,T,sources){
 const sitePlots=landmarkPlots(a.game,a.map,'P02');
 if(!a.game.cutSections||!a.terrain)return;
 const show=landmarkInSight(a.map,'P02',sources);
 let g=a.terrain.userData.cutRuin;
 if(!g&&!show)return;
 if(!g){
 g=new T.Group();a.terrain.add(g);a.terrain.userData.cutRuin=g;
 const m=a.map,make=(c)=>new T.MeshStandardMaterial({color:c,roughness:.88}),iron=make(0x634c40),ochre=make(0xae8153),stone=make(0x78695d),rail=make(0x544843);
 const box=(parent,x,y,z,w,h,d,mat)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),mat);b.position.set(x,y,z);b.castShadow=true;parent.add(b);return b};
 for(const p of cutSections([],!a.game.cutNorthThroat)){const s=new T.Group();g.add(s);s.userData.name=p.name;for(let i=0;i<3;i++){
 const h=(p.gate?[.64,.17,.32]:[1.04,.83,.47])[i];box(s,p.cx+(i-1)*.31,m.groundY(p.cx,p.cz)+h/2,p.cz,.31,h,.7,i===1?ochre:stone);
 }}
 const rig=new T.Group();g.add(rig);rig.userData.at=[189.8,52];
 const X=189.8,Z=52,Y=m.groundY(X,Z);
 function beam(p,q,w,mat){const v=new T.Vector3(...p),end=new T.Vector3(...q),dir=end.clone().sub(v),obj=new T.Mesh(new T.BoxGeometry(w,dir.length(),w),mat);obj.position.copy(v.lerp(end,.5));obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());rig.add(obj);obj.castShadow=true;}
 for(const side of [-1,1]){beam([X+side*1.45,Y+.28,Z+1.25],[X+side*.8,Y+4.24,Z],.25,iron);beam([X+side*.83,Y+4.02,Z],[X+side*.56,Y+4.97,Z],.21,ochre);}
 box(rig,X,Y+4.96,Z,1.37,.19,1.14,iron);
 beam([X-.62,Y+3.75,Z+.55],[X-1.31,Y+1.06,Z+1.3],.085,iron);
 // Benched, ochre ore seam carries the pulley, with fallen fragments at its foot.
 for(let j=0;j<3;j++){box(rig,X+.35,Y+.13+j*.23,Z+.20,3.2-j*.42,.28,2.5-j*.36,j===1?ochre:stone);}
 for(let j=0;j<7;j++){const px=X+.53+j*.47,pz=Z+.55+Math.sin(j*.52)*.67;
 const rock=new T.Mesh(new T.DodecahedronGeometry(.72+(j%3)*.17,0),j%3===2?ochre:stone);
 rock.position.set(px,m.groundY(px,pz)+.38,pz);rock.scale.set(1.12,.82,1.37);rock.rotation.y=j*.69;rig.add(rock);}
 for(const side of [-1,1]){
 box(rig,X+side*.92,Y+2.0,Z,.4,4.0,.7,iron).rotation.z=-side*.095;
 box(rig,X+side*.96,Y+.34,Z,1.3,.68,1.7,stone);}
 box(rig,X,Y+4.02,Z,2.58,.45,.8,ochre);
 const wheel=new T.Mesh(new T.TorusGeometry(.89,.16,7,13,Math.PI*1.76),ochre);wheel.position.set(X,Y+3.75,Z+.55);rig.add(wheel);
 for(let j=0;j<3;j++)box(rig,X,Y+3.75,Z+.55,1.7,.10,.10,iron).rotation.z=j*Math.PI/3;
 box(rig,X+.74,Y+2.3,Z+.58,.08,2,.08,iron);box(rig,X+.74,Y+1.16,Z+.58,.62,.65,.58,ochre);
 // Cut-stone winding yard dissolves into forest soil rather than a rectangular pad.
 const dust=new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 for(let zz=45;zz<62;zz+=4)for(let xx=177;xx<192;xx+=4){
 const vertices=[],colors=[];
 function sample(x,z){const a=Math.exp(-((x-184.6)**2/37+(z-53)**2/31)),n=.5+.5*Math.sin(x*8.21+z*3.13)*Math.cos(z*5.63);const c=new T.Color(n>.61?0x9f947e:0x988571);return [[x,m.groundY(x,z)+.028,z],[...c.toArray(),a*(.68+.22*n)]];}
 for(let z=zz;z<zz+4;z+=.5)for(let x=xx;x<xx+4;x+=.5){if(!m.isWalkable(Math.floor(x+.25),Math.floor(z+.25)))continue;
 for(const [dx,dz]of [[0,0],[0,.5],[.5,0],[.5,0],[0,.5],[.5,.5]]){const [pt,co]=sample(x+dx,z+dz);vertices.push(...pt);colors.push(...co);}}
 if(!vertices.length)continue;const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(vertices,3));b.setAttribute('color',new T.Float32BufferAttribute(colors,4));b.computeVertexNormals();const mesh=new T.Mesh(b,dust);mesh.userData.at=[xx+2,zz+2];g.add(mesh);}
 const ore=new T.Group();g.add(ore);ore.userData.at=[178.8,48.8];const ot=m.groundY(178.8,48.8);
 for(const [x,z]of [[178.5,48.5],[179.1,48.5],[178.5,49.2],[179.1,49.2]])box(ore,x,ot+.23,z,.22,.45,.3,iron);
 box(ore,178.8,ot+.65,48.85,1.22,.62,1.55,ochre);box(ore,178.8,ot+.98,48.85,.98,.08,1.29,stone);
 // End the westward visual line at its actual mine: timber terminal and
 // worn strike plates sit on the track gauge, not across the access apron.
 const stop=new T.Group();g.add(stop);stop.userData.at=[178.1,48.5];stop.name='ore-spur-stop';
 stop.position.set(178.1,m.groundY(178.1,48.5),48.5);stop.rotation.y=Math.atan2(-2.5,-2);
 for(const side of [-1,1]){
   box(stop,side*.40,.53,0,.20,1.06,.24,iron);
   box(stop,side*.40,.45,-.28,.18,.99,.19,ochre).rotation.x=.6;
 }
 box(stop,0,.91,0,1.54,.36,.28,ochre);
 const face=make(0xc8a074);for(const side of [-1,1])box(stop,side*.4,.92,-.17,.30,.28,.09,face);
 for(const path of [[[187.3,47],[186.8,50],[186.7,54.7],[185.9,56],[186.4,58.5],[188.3,62.4],[190.6,65.8]],[[186.7,54.7],[184.3,55.2],[181.4,54.8],[180.6,50.5],[178.1,48.5]]]){
 for(let i=1;i<path.length;i++){const [x,z]=path[i-1],[u,v]=path[i],L=Math.hypot(u-x,v-z),N=Math.ceil(L/.74);for(let k=0;k<N;k++){
 const A=x+(u-x)*(k+.5)/N,B=z+(v-z)*(k+.5)/N;if(!m.isWalkable(A|0,B|0))continue;
 const patch=new T.Group();patch.userData.at=[A,B];g.add(patch);const Y=m.groundY(A,B),theta=Math.atan2(u-x,v-z);
 box(patch,A,Y-.025,B,1.22,.065,L/N+.03,stone).rotation.y=theta;
 box(patch,A,Y+.045,B,.98,.037,.23,stone).rotation.y=theta;
 for(const sign of [-1,1])box(patch,A+sign*.34*Math.cos(theta),Y+.094,B-sign*.34*Math.sin(theta),.07,.07,L/N+.012,rail).rotation.y=theta;
 }}}
 }
 g.visible=show;if(!show)return;
 for(const s of g.children){const p=s.userData.name&&sitePlots.find(p=>p.name===s.userData.name),xy=s.userData.at||[s.children[0].position.x,s.children[0].position.z];s.userData.plotId=p?.id;s.visible=!p?.tier&&sources.some(v=>Math.hypot(v.x-xy[0],v.z-xy[1])<v.radius);}
}
