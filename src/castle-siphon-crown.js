import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
import {TILE} from './config.js';
// Authored Iron Rain story. The abandoned pressure house fed a switchback of
// gravity beds. Its wardens shattered the supply arch before poison reached town.
export const siphonStory='When poison reached the headwater, the wardens broke the Crown aqueduct. Beyond the tail gate an old filter bed can still feed the valley.';
const gates=[[293,197],[303,219]],key=xy=>xy.join();
const chains=[[[284,209],[284,201],[287,201],[287,197],[303,197],[303,195],[312,195],[312,198],[317,198],[317,204],[319,204],[319,211],[315,211],[315,213]],[[296,219],[308,219]]];
const parts=[],all=new Set();
for(const [ci,corners]of chains.entries()){
 const L=[corners[0]];for(let j=1;j<corners.length;j++){let[x,z]=L.at(-1),[X,Z]=corners[j];while(x!==X||z!==Z){x+=Math.sign(X-x);z+=Math.sign(Z-z);L.push([x,z]);}}
 const door=gates[ci],gi=L.findIndex(p=>key(p)===key(door));for(let i=0;i<L.length;){const s=i,isGate=i===gi;i+=isGate?2:1;if(!isGate){const dx=L[i]?.[0]-L[s][0],dz=L[i]?.[1]-L[s][1];while(i<L.length&&i!==gi&&i-s<6&&L[i][0]-L[i-1][0]===dx&&L[i][1]-L[i-1][1]===dz)i++;}
 const tiles=L.slice(s,i);tiles.forEach(p=>all.add(key(p)));parts.push({tiles,gate:isGate?door:null,label:isGate?(ci?'Filter Gate':'Headwater Gate'):(ci?'Tailrace':'Reservoir')+' bay '+(parts.length+1),wardGate:door,wardTiles:L.slice(Math.max(0,gi-5),gi+8)});}
}
export function siphonPlots(m,p){
 for(const [ax,az,X,Z]of [[289,206,296,199],[314,208,303,216],[310,209,306,212]]){const t=p.find(t=>t.x===ax&&t.z===az&&t.kind==='tower');if(t)Object.assign(t,{x:X,z:Z,cx:X+1,cz:Z+1});}
 let id=1+Math.max(0,...p.map(t=>t.id));p.push({id:id++,kind:'farm',name:'Tailrace Filter Beds',x:322,z:218,cx:323,cz:219,size:2,siphonBeds:true,tier:0,paid:0,branch:null});
 const Q=[[300,212]],seen=new Set([key(Q[0])]);for(let i=0;i<Q.length;i++){const [x,z]=Q[i];for(const [dx,dz]of [[0,1],[0,-1],[-1,0],[1,0]]){const X=x+dx,Z=z+dz,k=key([X,Z]);if(Math.abs(X-300)>38||Math.abs(Z-217)>34||seen.has(k)||all.has(k)||!m.isWalkable(X,Z))continue;seen.add(k);Q.push([X,Z]);}}
 const busy=(X,Z)=>p.some(t=>!t.ruinSection&&X>=t.x&&X<t.x+t.size&&Z>=t.z&&Z<t.z+t.size);
 for(const a of parts){const [x,z]=a.gate||a.tiles[a.tiles.length>>1],wallWalk=[];if(!a.gate)for(const [X,Z]of a.tiles){const d=[[0,1],[0,-1],[1,0],[-1,0]].find(([dx,dz])=>seen.has(key([X+dx,Z+dz]))&&!busy(X+dx,Z+dz));if(d)wallWalk.push([X,Z,...d]);}
 p.push({id:id++,kind:'wall',role:'rampart',name:a.label,x,z,size:1,cx:x+.5,cz:z+.5,...a,arch:a.gate?a.tiles:[],anchor:[x,z],wallWalk,ruinSection:true,clickRebuild:true,tier:0,paid:0,branch:null});}
 return p;
}
const basin=(x,z)=>Math.sqrt(((x-298.4)/12.7)**2+((z-205.3)/6.9)**2);
const ditch=[[285,209],[291,209],[297,207],[303,206],[307,207],[309,210],[303.3,215],[304.3,219],[309,221],[315,220],[322.8,219.6]];
function dist(x,z){let r=99;for(let i=1;i<ditch.length;i++){const [a,b]=ditch[i-1],[c,d]=ditch[i],v=Math.min(1,Math.max(0,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)));r=Math.min(r,Math.hypot(x-a-v*(c-a),z-b-v*(d-b)));}return r;}
export function gradeSiphon(m){if(m.size!==384)return;m.siphonField=new Uint8Array(m.size*m.size);m.siphonRelief=new Uint8Array(m.size*m.size);for(let z=187;z<=232;z++)for(let x=275;x<=331;x++){const i=m.idx(x,z),t=m.tiles[i];if(t===TILE.WATER)continue;const f=Math.max(0,Math.min(1,(x-275)/5,(331-x)/5,(z-187)/6,(232-z)/6)),r=basin(x,z),d=dist(x+.5,z+.5);m.ledgeH[i]+=f*(.55+2.6*Math.exp(-((r-1.04)**2/.099)) +1.6*Math.exp(-((r-1.46)**2/.07))+.85*Math.exp(-((x-303)**2/85+(z-214)**2/38))-1.35*Math.exp(-d*d/4));
 if(t===TILE.FOREST&&x>=283&&x<=296&&z>=210&&z<=218){m.tiles[i]=TILE.MOUNTAIN;m.ledgeH[i]+=f*1.32;}
 m.siphonField[i]=Math.round(255*f);m.siphonRelief[i]=Math.round(255*f*Math.max(Math.exp(-d*d/4.4),.35*Math.exp(-((r-.73)**2/.011))));}}
export function syncSiphon(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'P14');const g=a.game;if(!a.terrain||!g.siphonCrown)return;let root=a.terrain.userData.siphonCrown,show=landmarkInSight(a.map,'P14',vision);if(!show&&!root)return;
 if(!root){root=new T.Group();a.terrain.userData.siphonCrown=root;a.terrain.add(root);const m=a.map,H=(x,z)=>m.groundY(x,z);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.87}),stone=mat(0x878575),lime=mat(0xc8be96),rust=mat(0x89523c),metal=mat(0x4f6563),silt=mat(0xa4936d),dark=mat(0x3a4b49),patina=mat(0x749a8c),water=mat(0x669988);
 function node(x,z,name){const n=new T.Group();n.userData.at=[x,z];n.userData.name=name;root.add(n);return n;}
 function mesh(n,geo,M,x,y,z){const b=new T.Mesh(geo,M);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;n.add(b);return b;}
 function box(n,M,x,y,z,w,h,d){return mesh(n,new T.BoxGeometry(w,h,d),M,x,y,z);}
 function beam(n,M,A,B,w,h=w){const u=new T.Vector3(...A),v=new T.Vector3(...B),d=v.clone().sub(u),p=u.clone().lerp(v,.5);const b=box(n,M,p.x,p.y,p.z,w,h,d.length());b.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());return b;}
 for(const p of parts){const [X,Z]=p.tiles[p.tiles.length>>1],n=node(X+.5,Z+.5,p.label),wide=p.tiles.length<2||p.tiles[0][1]===p.tiles[1][1];for(const [i,[x,z]]of p.tiles.entries()){const Y=H(x+.5,z+.5),h=p.gate?.19:.49+((x+z)%4)*.13;box(n,stone,x+.5,Y+h/2,z+.5,wide?.98:.72,h,wide?.72:.98);if(i===0||i===p.tiles.length-1){const h2=p.gate?.95:.35;const cap=box(n,p.gate?patina:lime,x+.5+(p.gate?(i?.35:-.35):0),Y+h+h2*.5,z+.5,.49,h2,.57);cap.rotation.z=.07;}}}
 // The three tall spans are backed by impassable stone. High trough and copper
 // compression bands contrast with the broken triangular ends over the cut.
 const n=node(291.4,213.9),base=H(290.5,214),Y=base+4.4,Z=214.4;
 for(const x of [281.8,285.4,289,292.6,296.2]){const h=Y-H(x,Z);box(n,stone,x,Y-h/2,Z,1.13,h,1.46);box(n,lime,x,Y-.33,Z,1.39,.26,1.65);}
 for(let k=0;k<4;k++){const left=281.8+k*3.6;for(let j=0;j<11;j++){if(k===2&&j>=4&&j<=8)continue;const v=Math.PI*(j+.5)/11,x=left+1.8+1.55*Math.cos(v),y=Y+.28+1.54*Math.sin(v);const b=box(n,j===5?lime:stone,x,y,Z,.62,.70,1.37);b.rotation.z=v-Math.PI/2;}
 if(k===2)continue;box(n,lime,left+1.8,Y+2.05,Z,3.72,.45,1.58);for(const side of [-1,1])box(n,stone,left+1.8,Y+2.37,Z+side*.62,3.70,.46,.34);}
 for(let i=0;i<5;i++){const x=289.8+i*.33,z=Z+.58+(i%2)*.7;const b=box(n,i%2?lime:stone,x,H(x,z)+.26,z,.75,.52,.67);b.rotation.set(.16*i,.29*i,.51);}
 const X=284.9;box(n,metal,X,Y+2.72,Z,2.32,.40,1.94);const wheel=mesh(n,new T.TorusGeometry(2.13,.29,7,18),patina,X,Y+4.51,Z+.22);wheel.rotation.y=.08;for(let i=0;i<8;i++){const t=Math.PI*i/4;beam(n,metal,[X,Y+4.51,Z+.18],[X+2.09*Math.cos(t),Y+4.51+2.09*Math.sin(t),Z+.18],.13);}box(n,rust,X,Y+4.51,Z+.32,.68,.69,.80);
 // Low field-stone terrace lips follow the upper reservoir's crescent rather
 // than laying straight stripes across the drill yard. Leave every plot open.
 for(const r of [.9,1.25]){for(let j=0;j<12;j++){const t=.16+j*.157,t2=t+.14,x=298.4+12.7*r*Math.cos(t),z=205.3-6.9*r*Math.sin(t),X=298.4+12.7*r*Math.cos(t2),Z=205.3-6.9*r*Math.sin(t2);if((x>303&&x<310&&z>200)||(x>294&&x<300&&z>201))continue;
 const v=node(x,z);beam(v,stone,[x,H(x,z)+.11,z],[X,H(X,Z)+.11,Z],.39,.37);}}
 // A lined open flume turns at the two headworks, descending towards exposed
 // filter beds. The original pipe crown never pretends to be a defensive tower.
 for(let j=1;j<ditch.length;j++){const [x,z]=ditch[j-1],[X,Z]=ditch[j],len=Math.hypot(X-x,Z-z),nx=(Z-z)/len,nz=-(X-x)/len;
 for(let i=0;i<Math.ceil(len);i++){const t=i/Math.ceil(len),u=(i+.91)/Math.ceil(len),A=x+(X-x)*t,B=z+(Z-z)*t,C=x+(X-x)*u,D=z+(Z-z)*u;
 if(j===7||j===6||j===9&&i%4===2)continue;const v=node(A,B);for(const sign of [-1,1]){const off=sign*.57;beam(v,j%3?lime:silt,[A+nx*off,H(A+nx*off,B+nz*off)+.14,B+nz*off],[C+nx*off,H(C+nx*off,D+nz*off)+.14,D+nz*off],.28,.32);}}}
 // Old sediment pools. Each ring follows the earth, with a narrow outer
 // gravel apron and a dark deposit. Neither is standing water or a blocker.
 function pool(x,z,rx,rz,seed){const n=node(x,z),N=21,base=[],indices=[],cols=[],tones=[0x717865,0x828775,0x99977a,0xb1a787];for(let ring=0;ring<4;ring++)for(let i=0;i<N;i++){
 const th=i*2*Math.PI/N,jit=1+.15*Math.sin(3*th+seed)+.08*Math.sin(5*th-seed),rr=[.04,.61,.89,1][ring],X=x+rx*Math.cos(th)*jit*rr,Z=z+rz*Math.sin(th)*jit*rr;
 base.push(X,H(X,Z)+.045,Z);const c=new T.Color(tones[ring]);cols.push(c.r,c.g,c.b);if(ring){const q=ring*N+i,p=ring*N+(i+1)%N;indices.push(q,p,q-N,p,p-N,q-N);}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(base,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(indices);geo.computeVertexNormals();const o=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));o.receiveShadow=true;n.add(o);
 for(let j=0;j<4;j++){const t=seed+j*1.39,X=x+Math.cos(t)*rx*.88,Z=z+Math.sin(t)*rz*.82;
 const ro=mesh(n,new T.DodecahedronGeometry(.25+j*.045,0),j%2?lime:stone,X,H(X,Z)+.08,Z);ro.scale.set(1.44,.57,.87);ro.rotation.y=t;
 for(let q=0;q<3;q++){const a=X+.18*q,b=Z-.12*q;beam(n,patina,[a,H(a,b)+.06,b],[a+.12*Math.sin(q),H(a,b)+.43+.13*q,b+.1],.055);}}}
 pool(295.8,207.8,3.35,1.31,.22);pool(301.3,205.8,2.95,1.19,2.2);pool(314,220.6,2.4,1.17,.71);
 // Trussed headframe and two independent drum cheeks seat the valve on
 // the masonry. The counterweighted service arm is visibly broken off.
 for(const side of [-1,1]){const z=Z+side*.59;for(const r of [-1,1])beam(n,rust,[X+r*1.74,Y+2.40,z],[X+r*.27,Y+4.56,z],.14);
 box(n,metal,X,Y+2.53,z,3.58,.18,.22);}
 for(let j=0;j<10;j++){const t=j*.624;const b=box(n,j%3?patina:rust,X+2.04*Math.cos(t),Y+4.51+2.04*Math.sin(t),Z-.15,.41,.22,.91);b.rotation.z=t;}
 for(const x of [281.8,285.4,289,292.6,296.2]){const bottom=H(x,Z);box(n,lime,x,bottom+.24,Z,1.66,.47,1.99);box(n,stone,x,bottom+.72,Z,1.41,.51,1.73);const h=Y-bottom;for(let k=1;k<4;k++)box(n,k===3?lime:stone,x,bottom+h*k/4,Z,1.20,.11,1.49);}
 const v=node(323,221.6);for(let j=0;j<3;j++){const x=321.9+j*.78,z=221.6;box(v,lime,x,H(x,z)+.14,z,.69,.26,2.55);const w=box(v,water,x,H(x,z)+.31,z,.43,.10,2.28);w.userData.clean=true;}
 }
 root.visible=show;if(!show)return;const wet=sitePlots.some(p=>p.siphonBeds&&p.tier&&!p.ruined);
 for(const n of root.children){const [x,z]=n.userData.at,p=n.userData.name&&sitePlots.find(p=>p.name===n.userData.name);n.userData.plotId=p?.id;n.visible=(!p?.tier||p.ruined)&&vision.some(v=>Math.hypot(v.x-x,v.z-z)<v.radius);for(const c of n.children)if(c.userData.clean)c.visible=wet;}
}
