import {pondSurveyOwner} from './castle-pond-survey.js';
// P13 · The Last Grip. Original Zillions history: a walking shield-engine
// caught the collapsing transit span long enough for the settlers to escape.
// Its snapped hand ploughed the western notch; the colony's skids followed
// its dragged wrist cables down to a timber and salvage yard.
import {TILE} from './config.js';
const row=(x,z,n)=>Array.from({length:n},(_,j)=>[x+j,z]);
const wards=[
 ['Broken Span',[row(103,230,3),row(106,229,3),row(109,228,2),row(111,229,2),row(113,230,3)],2,1],
 ['Haulers’ Sluice',[row(100,238,3),row(103,239,3),row(106,240,2),row(108,240,3)],2,-1]
];
export function gripWorks(plots,current=true){
 let id=Math.max(0,...plots.map(p=>p.id))+1;
 // Two dedicated inner guns, each behind the gate it covers. Convert the
 // misplaced far-east towers, not the available ground into free buildings.
 if(current){for(const p of plots){if(p.kind!=='tower')continue;
 const role=p.x===117&&p.z===239?['Span Bastion',110,231,'Broken Span']:
 p.x===120&&p.z===242?['Heel Bastion',108,235,'Haulers’ Sluice']:
 p.x===93&&p.z===229?['Timber Watch',92,239,'western mill']:
 p.x===95&&p.z===226?['Salvage Watch',95,226,'northern mine']:null;
 if(role){const [name,x,z,service]=role;Object.assign(p,{name,x,z,cx:x+1,cz:z+1,gripGun:service==='Broken Span'||service==='Haulers’ Sluice',gripOutpost:service==='western mill'||service==='northern mine',serves:service});}
 }}else plots.push({id:id++,name:'Thumb Bastion',kind:'tower',x:110,z:232,size:2,cx:111,cz:233,tier:0,paid:0,branch:null,gripGun:true});
 const sealedWards=current?[
 ['Broken Span',[row(103,230,4),row(106,229,3),row(109,229,2),row(111,229,2),row(112,230,4)],2,1],
 ['Haulers’ Sluice',[row(100,238,4),row(103,239,3).concat(row(105,240,1)),row(106,240,2),row(108,240,3)],2,-1]
 ]:wards;
 for(const [ward,pieces,open,inside]of sealedWards){const gate=pieces[open][0],all=pieces.flat();for(const [j,tiles]of pieces.entries()){const [x,z]=tiles[tiles.length>>1],arch=j===open;
 plots.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,name:ward+(arch?'':' · shield '+(j+1)),x,z,size:1,cx:x+.5,cz:z+.5,anchor:[x,z],tiles,gate:arch?gate:null,arch:arch?tiles:[],wardGate:gate,wardTiles:all,wallWalk:arch?[]:tiles.map(([u,v])=>[u,v,0,inside]),tier:0,paid:0,branch:null});
 }}return plots;
}
export const GRIP_HAUL_WAY=[[109.8,233.6],[110.6,234.35],[110.66,236.72],[109.6,237.62],[108.5,238.26],[106.9,239.5],[106.85,241.3],[105.6,243.7],[104.3,245.3],[104.15,246.6]];
// The wrist itself is on the west ridge; its wake turns toward the timber yard.
const dragX=z=>99.4+.32*(z-233)-.010*(z-241)**2;
export function gradeGrip(m){
 if(m.size!==384)return;
 for(let z=212;z<=253;z++)for(let x=84;x<=127;x++){
 const e=Math.max(0,Math.min(1,(x-84)/6,(127-x)/7,(z-212)/5,(253-z)/5)),k=m.idx(x,z);if(!e)continue;
 const wake=Math.abs(x+.5-dragX(z+.5)),south=Math.max(0,Math.min(1,(250-z)/17)),
 bench=Math.max(0,Math.min(3.45,(wake-1.75)*.20+south*.94));
 m.ledgeH[k]+=e*bench;
 // Fracture only already-closed ground; the fallen machine never adds a
 // secret collider in an otherwise usable route or forces an HQ relocation.
 const west=x>=93&&x<=102&&z>=225&&z<=238&&Math.abs(x-97.5+(z-232)*.18)<4.7,
 east=x>=113&&x<=121&&z>=226&&z<=241&&Math.abs(x-116.5+(z-234)*.24)<4.0;
 if(m.tiles[k]===TILE.FOREST&&(west||east)){
 m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=e*(east?Math.max(.3,4.0-.56*Math.abs(x-118)-.16*Math.abs(z-232)):Math.max(.2,2.1-.31*Math.abs(x-95)-.14*Math.abs(z-233)));
 }}}
export function syncGrip(a,T,sources){
 if(!a.game.gripWorks||!a.terrain)return;
 const show=(!a.game.pearlBell?(a.game.phase==='found'||a.map.sites[a.game.site]?.referenceId==='P13'):pondSurveyOwner(a.game,a.map.sites,a.myHero?.())==='P13');let root=a.terrain.userData.lastGrip;
 if(!root&&!show)return;if(!root){root=new T.Group();a.terrain.add(root);a.terrain.userData.lastGrip=root;
 const m=a.map,ground=(x,z)=>m.groundY(x,z),make=(color,metalness=.18)=>new T.MeshStandardMaterial({color,roughness:.82,metalness});
 const armor=make(0xc8c5aa,.24),sea=make(0x507b78,.40),metal=make(0x40494b,.55),brass=make(0xb88e4c,.53),rust=make(0x95664e),ore=make(0xa79372),slate=make(0x6a706c);
 function patch(x,z){const p=new T.Group();p.userData.at=[x,z];root.add(p);return p;}
 function box(p,x,y,z,w,h,d,ma,ry=0){const b=new T.Mesh(new T.BoxGeometry(w,h,d),ma);b.position.set(x,y,z);b.rotation.y=ry;b.castShadow=b.receiveShadow=true;p.add(b);return b;}
 function pin(p,A,B,r,R,ma,n=8){const aa=new T.Vector3(...A),bb=new T.Vector3(...B),v=bb.clone().sub(aa),b=new T.Mesh(new T.CylinderGeometry(R,r,v.length(),n),ma);b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());b.position.copy(aa.lerp(bb,.5));b.castShadow=b.receiveShadow=true;p.add(b);return b;}
 const X=98.0,Z=232.7,Y=ground(X,Z)+1.20,P=patch(X,Z);
 // u runs across the knuckles, v from broken wrist toward fingertips, d
 // outward from the hollow palm. Its heel touches the skid and its fingers
 // stand out against the northern tree line from a normal play camera.
 const pt=(u,v,d)=>[X+.95*u-.31*.84*v+.31*.55*d,Y+.55*v+.84*d,Z-.31*u-.95*.84*v+.95*.55*d];
 function skin(u0,v0,d0,u1,v1,d1,w0,w1,h,ma){const A=new T.Vector3(...pt(u0,v0,d0)),B=new T.Vector3(...pt(u1,v1,d1)),along=B.clone().sub(A).normalize(),side=new T.Vector3(.95,0,-.31);side.addScaledVector(along,-side.dot(along)).normalize();const normal=new T.Vector3().crossVectors(along,side).normalize(),V=[];
 const sec=(mid,w)=>[[-.73,1],[.73,1],[1,.48],[1,-.51],[.71,-1],[-.71,-1],[-1,-.51],[-1,.48]].map(([u,v])=>mid.clone().addScaledVector(side,u*w).addScaledVector(normal,v*h));
 const l=sec(A,w0),r=sec(B,w1);for(let i=0;i<8;i++){const j=(i+1)%8;for(const x of [l[i],r[i],r[j],l[i],r[j],l[j],A,l[j],l[i],B,r[i],r[j]])V.push(...x.toArray());}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(V,3));geo.computeVertexNormals();const b=new T.Mesh(geo,ma);b.castShadow=b.receiveShadow=true;P.add(b);}
 // Wrist fracture, armor flanges and exposed piston ends.
 skin(0,-4.05,-.63,0,-2.35,-.20,1.24,1.56,.55,metal);
 for(const u of [-.94,-.36,.36,1.03])pin(P,pt(u,-4.7+(u+.4)*.30,-.49),pt(u,-2.64,-.21),.14,.19,u<0?brass:sea);
 skin(0,-2.64,-.15,0,-2.13,.02,1.76,1.90,.58,brass);
 skin(0,-2.14,0,-.16,1.47,.11,1.72,2.14,.47,armor);
 skin(-1.36,-1.61,.37,-1.72,1.27,.46,.37,.32,.15,sea);
 skin(.99,-1.62,.38,1.47,1.24,.53,.38,.43,.17,sea);
 // Socket exposed inside the palm; it remains an inert relic in the scout view.
 pin(P,pt(0,-.12,.42),pt(0,-.12,.63),.99,.89,metal,10);
 pin(P,pt(0,-.12,.64),pt(0,-.12,.73),.68,.62,brass,10);
 pin(P,pt(0,-.12,.73),pt(0,-.12,.80),.43,.38,sea,8);
 // Four distinct articulated fingers, not identical stone posts. Two curl
 // back toward the socket, one is sheared at the distal joint.
 for(let i=0;i<4;i++){
 const u=[-1.62,-.58,.48,1.50][i],L=[.78,1.04,1.13,.93][i],lean=[-.38,-.15,.09,.33][i],
 A=[u,1.29,.05],B=[u+lean,1.34+1.88*L,.13+.35*i],C=[u+1.6*lean,1.4+3.11*L,1.19+.29*i],D=[u+2.02*lean,1.25+3.47*L,2.34-.17*i];
 function knuckle(Q,r){pin(P,pt(Q[0]-r,Q[1],Q[2]),pt(Q[0]+r,Q[1],Q[2]),r*.81,r*.81,metal,9);pin(P,pt(Q[0]+r,Q[1],Q[2]),pt(Q[0]+r+.08,Q[1],Q[2]),r*.45,r*.45,brass,8);}
 knuckle(A,.46);skin(...A,...B,.43,.39,.35,i%2?armor:sea);knuckle(B,.37);
 skin(...B,...C,.37,.30,.28,armor);knuckle(C,.28);
 if(i!==0)skin(...C,...D,.31,.22,.23,i===2?sea:armor);
 }
 // Opposable thumb folds outward around the refuge; huge enough to read
 // as a hand, but wholly on the old ridge, not a free blocking structure.
 skin(1.39,-1.49,.08,2.84,-.56,.58,.54,.46,.43,armor);
 pin(P,pt(2.51,-.53,.54),pt(3.18,-.53,.54),.46,.46,metal);
 skin(2.86,-.55,.60,3.40,.75,1.30,.40,.32,.32,sea);
 skin(3.40,.75,1.30,3.18,1.48,1.86,.32,.20,.26,armor);
 // The severed transit deck is pinched by the fingers. Its fallen companion
 // rests on the far ridge; neither section pretends to bridge the open pass.
 for(const [x,z,w,lean] of [[97.2,230.5,4.55,-.30],[117.4,229.7,4.75,.11]]){
 const deck=patch(x,z),y=ground(x,z)+(x<100?4.0:1.55);
 for(const off of [-.63,.63]){const rail=box(deck,x,y+.06,z+off,w,.38,.19,metal,-.12);rail.rotation.z=lean;}
 for(let n=-2;n<=2;n++){const dx=n*.78,slab=box(deck,x+dx,y+.18+dx*Math.sin(lean),z+.12*dx,.67,.23,1.68,n===2?rust:slate,-.12);slab.rotation.z=lean;}
 }
 // Scarp splinters rake the eastern ridge in the impact direction, standing
 // out from the square map tiles without blocking open ground in the cut.
 for(let n=0;n<15;n++){const z=225+n*1.03,x=116.4+.78*Math.sin(n*.81);
 if(m.isWalkable(x|0,z|0))continue;const p=patch(x,z),h=ground(x,z);
 const b=new T.Mesh(new T.DodecahedronGeometry(1,0),n%4===0?ore:slate);
 b.scale.set(.77+.26*Math.cos(n*.53),.37+.24*Math.sin(n*.82),.57+.12*Math.cos(n*1.3));
 b.position.set(x+.37*Math.cos(n*1.96),h+.08,z);b.rotation.set(.13*n,-.52+n*.24,-.22);b.castShadow=b.receiveShadow=true;p.add(b);}
 // Dragged control looms: braided cables lead visibly from the fractured
 // wrist down into the lower mill road. Flush at crossings; never a fence.
 for(const side of [-1,1]){let prev;for(let i=0;i<=22;i++){
 const z=236.35+i*.49,x=dragX(z)+side*(.42+.19*Math.cos(i*.53)),w=[x,ground(x,z)+.115,z];if(prev){const p=patch(x,z);pin(p,prev,w,i<5?.12:.078,i<5?.12:.078,side<0?metal:brass,6);}prev=w;}}
 // Excavated earth follows an actual curved gouge, with two raised scraped
 // shoulders, thinning from hydraulic soot at the wrist to light mill gravel.
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 function ribbon(path,width,tone,depth){for(let q=1;q<path.length;q++){const [x,z]=path[q-1],[u,v]=path[q],L=Math.hypot(u-x,v-z),N=Math.ceil(L*3),nx=(v-z)/L,nz=(x-u)/L,V=[],C=[],tint=new T.Color(),p=patch((x+u)/2,(z+v)/2);
 for(let j=0;j<N;j++)for(let k=0;k<6;k++)for(const [di,dj]of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){const t=(j+di)/N,col=k+dj,off=(col-3)/3*width*(1+.07*Math.cos(q*1.17+t)),px=x+(u-x)*t+off*nx,pz=z+(v-z)*t+off*nz;
 tint.setHex(tone[col]).multiplyScalar(.96+.04*Math.sin(px*4+pz*2));V.push(px,ground(px,pz)+depth,pz);C.push(...tint.toArray(),col===0||col===6?.13:.87);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(V,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,4));geo.computeVertexNormals();p.add(new T.Mesh(geo,material));}}
 ribbon(Array.from({length:16},(_,i)=>{const z=233.2+i*.95;return [dragX(z),z]}),2.67,[0x99846b,0xa39576,0x655d53,0x64574a,0x81705c,0xb0a087,0x897356],.035);
 ribbon([[103.6,221.2],[105.4,223.1],[107.4,225.4],[109.6,227.4],[109.5,230.2],[108.9,232.7],...GRIP_HAUL_WAY],.93,[0x887960,0xc0a484,0xa88e6e,0xb29977,0xa78d70,0xc0a484,0x887960],.065);
 // Cracked salvage shields follow the real jagged defensive lines. Their
 // widths fit individual paid partitions, and gaps in the gate are visible.
 for(const p of gripWorks([],a.game.gripBastions).filter(v=>v.ruinSection)){const sc=patch(p.cx,p.cz);sc.userData.name=p.name;for(let j=0;j<p.tiles.length;j++){const[x,z]=p.tiles[j],cx=x+.5,cz=z+.5,h=ground(cx,cz),chip=Math.sin(x*3+.6*z);
 box(sc,cx,h+.09,cz,.97,.18,.70,slate);if(p.gate){if(j===0||j===p.tiles.length-1){const b=box(sc,cx+(j?.25:-.25),h+.52,cz,.24,.98,.62,brass);b.rotation.z=chip*.15;}continue;}
 const b=box(sc,cx,h+.44+.12*chip,cz,.87,.86+.38*chip,.48,j===0?armor:sea);b.rotation.z=chip*.21;b.rotation.x=.17+chip*.10;
 if(j===0)box(sc,cx,h+.26,cz+.19,.69,.14,.44,rust);}}
 }root.visible=show;if(!show)return;for(const p of root.children){const at=p.userData.at,b=p.userData.name&&a.game.plots.find(v=>v.name===p.userData.name);p.userData.plotId=b?.id;p.visible=!b?.tier&&sources.some(s=>Math.hypot(s.x-at[0],s.z-at[1])<s.radius);}
}
