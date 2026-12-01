import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// New Iron Rain fiction, not a claim about the source CCD site.
export const heronStory='The Heron ferried the last refugees under the falls. The crew broke the beak chain rather than leave a working crossing. The ferry drifts beneath its empty crane; the landing mill lies beyond the southern gate.';
const key=xy=>xy.join(),gates=[[204,130],[233,131],[225,151],null];
const chains=[[[204,127],[204,133]],[[227,125],[229,125],[229,129],[233,129],[233,134]],[[223,151],[231,151],[231,150]],[[211,125],[211,126]]];
const parts=[],all=new Set();
for(const [ci,corners]of chains.entries()){
 const L=[corners[0]];for(let j=1;j<corners.length;j++){let[x,z]=L.at(-1),[X,Z]=corners[j];while(x!==X||z!==Z){x+=Math.sign(X-x);z+=Math.sign(Z-z);L.push([x,z]);}}
 const door=gates[ci],gi=door?L.findIndex(p=>key(p)===key(door)):-1;for(let i=0;i<L.length;){const s=i,isGate=i===gi;i+=isGate?2:1;if(!isGate){const dx=L[i]?.[0]-L[s][0],dz=L[i]?.[1]-L[s][1];while(i<L.length&&i!==gi&&i-s<6&&L[i][0]-L[i-1][0]===dx&&L[i][1]-L[i-1][1]===dz)i++;}
 const tiles=L.slice(s,i);tiles.forEach(p=>all.add(key(p)));parts.push({tiles,gate:isGate?door:null,label:isGate?(['Sounding Gate','Foam Gate','Ferry Gate',''][ci]):(['Sounding','Falls','Ferry','Narrows'][ci])+' bay '+(parts.length+1),wardGate:door||gates[1],wardTiles:L.slice(Math.max(0,gi-5),Math.max(8,gi+8))});}
}
export function heronPlots(m,p){
 let id=1+Math.max(0,...p.map(t=>t.id));for(const [x,z]of [[226,132],[227,135]])p.push({id:id++,kind:'tower',name:'Foam Watch',x,z,cx:x+1,cz:z+1,size:2,tier:0,paid:0,branch:null});
 for(const [a,b,X,Z]of [[211,135,209,134],[206,146,224,144],[218,157,226,146]]){const t=p.find(t=>t.kind==='tower'&&t.x===a&&t.z===b);Object.assign(t,{x:X,z:Z,cx:X+1,cz:Z+1});}
 const mill=p.find(t=>t.x===230&&t.z===153);mill.ferryMill=true;mill.name='Lower Landing Mill';
 const Q=[[220,143]],seen=new Set([key(Q[0])]);for(let i=0;i<Q.length;i++){const [x,z]=Q[i];for(const [dx,dz]of [[0,1],[0,-1],[-1,0],[1,0]]){const X=x+dx,Z=z+dz,k=key([X,Z]);if(Math.abs(X-220)>38||Math.abs(Z-147)>34||seen.has(k)||all.has(k)||!m.isWalkable(X,Z))continue;seen.add(k);Q.push([X,Z]);}}
 const busy=(X,Z)=>p.some(t=>!t.ruinSection&&X>=t.x&&X<t.x+t.size&&Z>=t.z&&Z<t.z+t.size);
 for(const a of parts){const [x,z]=a.gate||a.tiles[a.tiles.length>>1],wallWalk=[];if(!a.gate)for(const [X,Z]of a.tiles){const d=[[0,1],[0,-1],[1,0],[-1,0]].find(([dx,dz])=>seen.has(key([X+dx,Z+dz]))&&!busy(X+dx,Z+dz));if(d)wallWalk.push([X,Z,...d]);}
 p.push({id:id++,kind:'wall',role:'rampart',name:a.label,x,z,size:1,cx:x+.5,cz:z+.5,...a,arch:a.gate?a.tiles:[],anchor:[x,z],wallWalk,ruinSection:true,clickRebuild:true,tier:0,paid:0,branch:null});}
 return p;
}
export function syncHeron(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'defended-river-fortress');const g=a.game;if(!a.terrain||!g.heronFerry)return;let root=a.terrain.userData.heronFerry,show=landmarkInSight(a.map,'defended-river-fortress',vision);if(!show&&!root)return;
 if(!root){root=new T.Group();a.terrain.userData.heronFerry=root;a.terrain.add(root);const m=a.map,H=(x,z)=>m.groundY(x,z);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.83,side:T.DoubleSide}),rock=mat(0x667572),post=mat(0x936b47),glow=mat(0x78d2c1);glow.emissive.setHex(0x348b79);
 const node=(x,z,name)=>{const n=new T.Group();n.userData.at=[x,z];n.userData.name=name;root.add(n);return n;};
 function mesh(n,geo,M,x=0,y=0,z=0){const b=new T.Mesh(geo,M);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;n.add(b);return b;}
 function shaft(n,M,A,B,ra,rb=ra){const u=new T.Vector3(...A),v=new T.Vector3(...B),d=v.clone().sub(u),p=u.clone().lerp(v,.5);const b=mesh(n,new T.CylinderGeometry(rb,ra,d.length(),8),M,p.x,p.y,p.z);b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return b;}
 function solid(n,M,tri){if(!tri.length)return;const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(tri.flat(),3));q.computeVertexNormals();mesh(n,q,M);}
 for(const p of parts){const [X,Z]=p.tiles[p.tiles.length>>1],n=node(X+.5,Z+.5,p.label),we=p.tiles.length<2||p.tiles[0][1]===p.tiles[1][1];for(const [i,[x,z]]of p.tiles.entries()){const Y=H(x+.5,z+.5),h=p.gate?.18:.38+(x*3+z)%4*.16;mesh(n,new T.BoxGeometry(we?.98:.69,h,we?.69:.98),rock,x+.5,Y+h/2,z+.5);if(i===0||i===p.tiles.length-1){const ht=p.gate?1.04:.32;mesh(n,new T.BoxGeometry(.52,ht,.48),post,x+.5,Y+h+ht/2,z+.5);}}}
 const tarnish=mat(0x597c79),verd=mat(0x456d6a),pine=mat(0x85674b),worn=mat(0xb18c63),iron=mat(0x4e5354),stone=mat(0x8a8270),bone=mat(0xc7b991),tar=mat(0x534a3c);
 const box=(n,M,x,y,z,w,h,d)=>mesh(n,new T.BoxGeometry(w,h,d),M,x,y,z);
 const wheel=(n,M,x,y,z,r,t)=>{const b=mesh(n,new T.TorusGeometry(r,t,6,18),M,x,y,z);b.rotation.y=Math.PI/2;return b;};
 const ring=(n,M,x,y,z,r)=>{const b=mesh(n,new T.TorusGeometry(r,.061,5,13),M,x,y,z);b.rotation.x=Math.PI/2;return b;};
 // The last chain ferry: the fulcrum stands on the *blocked* rock shelf
 // between the original pool and the lower tongue. Nothing spans the cascade.
 {const n=node(221.6,151.6),x=221.6,z=151.6,h=H(x,z),W=(u,y,v)=>[x+u,h+y,z+v],Q=(t,y,k)=>W(-t-.26*k,y,.36*t+.95*k),beam=(M,A,B,s,b=s)=>shaft(n,M,Q(...A),Q(...B),s,b);
 for(const k of [-.77,.77]){for(const t of [-1,1]){const [X,Y,Z]=Q(t,0,k),y=H(X,Z);box(n,stone,X,y+.21,Z,.78,.42,.88);shaft(n,iron,[X,y+.29,Z],Q(-.2,3.35,k*.7),.20,.15);}
 beam(pine,[-1.1,1.10,k],[1.12,1.1,k],.17);beam(iron,[1.0,1.2,k],[-.8,2.56,k*.91],.1);}
 beam(iron,[-.24,3.46,-.96],[-.24,3.46,.96],.22);for(const k of [-.86,.86]){const [X,Y,Z]=Q(-.24,3.46,k);const w=wheel(n,post,X,Y,Z,.48,.12);w.rotation.y=-.35;}
 // Load arm, triangular truss, tail counterweight. The roof flares into
 // a feathered neck; a long pale bill holds the broken lift over open water.
 const lo=[[-2.20,4.08],[-.24,3.46],[1.86,4.95],[3.27,6.25],[4.89,6.55],[6.59,6.03]],hi=[[-2.32,5.12],[-.19,4.58],[1.77,6.25],[3.23,7.28],[4.91,7.04],[6.59,6.03]];
 for(const k of [-.32,.32])for(let i=1;i<lo.length;i++){beam(iron,[...lo[i-1],k],[...lo[i],k],.12,.086);beam(tarnish,[...hi[i-1],k],[...hi[i],k],.17,.10);beam(post,[...lo[i-1],k],[...hi[i],k],.071);}
 for(let i=0;i<4;i++)beam(iron,[...lo[i],-.35],[...lo[i],.35],.085);
 const slab=(M,A,B,C,D)=>solid(n,M,[Q(...A),Q(...B),Q(...C),Q(...A),Q(...C),Q(...D)]);
 for(const k of [-1,1]){for(let i=0;i<4;i++){const u=.37*i;slab(i%2?tarnish:verd,[1.10+u,5.29+u*.76,.42*k],[1.75+u,6.23+u*.63,.39*k],[1.35+u,6.48+u*.63,.29*k],[.15+u,5.61+u*.64,.57*k]);}
 slab(worn,[4.78,7.04,.30*k],[6.67,6.03,.10*k],[6.31,5.99,.13*k],[4.73,6.55,.32*k]);}
 // A sheltered windlass behind the balance point and overlapping copper
 // flight feathers give the empty jib the silhouette of the town's heron.
 const feather=mat(0x77968a),seam=mat(0xbc945b);
 for(const k of [-1,1]){
 const apex=Q(.36,5.48,.06*k);solid(n,tarnish,[Q(-1.54,4.97,.56*k),apex,Q(1.27,5.44,.38*k),Q(-1.54,4.97,.56*k),Q(1.27,5.44,.38*k),Q(.32,3.74,.69*k)]);
 for(let j=0;j<4;j++){const u=.53*j;slab(j%2?tarnish:feather,[.25+u,5.26+u*.64,.53*k],[1.19+u,5.89+u*.58,.46*k],[.57+u,5.91+u*.65,.51*k],[-.92+u,5.03+u*.69,.89*k]);}
 slab(tarnish,[3.16,7.18,.38*k],[4.72,7.26,.45*k],[5.16,6.80,.27*k],[3.69,6.51,.41*k]);
 slab(seam,[4.73,7.08,.32*k],[6.65,6.05,.11*k],[6.59,5.72,.12*k],[5.13,6.46,.28*k]);
 const [X,Y,Z]=Q(-.65,3.76,.79*k);const w=wheel(n,seam,X,Y,Z,.61,.094);w.rotation.y=-.36;
 for(let j=0;j<4;j++){const a=j*Math.PI/4;beam(iron,[-.65-Math.cos(a)*.54,3.76-Math.sin(a)*.54,.81*k],[-.65+Math.cos(a)*.54,3.76+Math.sin(a)*.54,.81*k],.052);}
 }
 for(const k of [-.29,.29]){const [X,Y,Z]=Q(4.78,6.86,k);const eye=mesh(n,new T.IcosahedronGeometry(.15,0),bone,X,Y,Z);eye.scale.set(1,.74,1);}
 for(const k of [-.36,.36])beam(tar,[-2.18,4.19,k],[-2.27,3.27,k],.046);
 {const [X,Y,Z]=Q(-2.27,3.29,0);box(n,iron,X,Y,Z,1.10,1.13,1.0);}
 const [X,Y,Z]=Q(6.47,5.95,0);for(let i=0;i<8;i++){const q=mesh(n,new T.TorusGeometry(.103,.030,4,8),iron,X+.023*Math.sin(i*.4),Y-.11-i*.17,Z);q.scale.y=1.34;q.rotation.y=i%2?1.31:.16;}
 // Hollow ferry hull sits on the original pool, not a traversable bridge.
 const hx=215.0,hz=154.05,surf=.17,P=(u,v,y)=>[hx+u*.83-v*.55,surf+y,hz+u*.55+v*.83],stations=[[-2.44,.13,.60],[-1.7,.68,.38],[0,.82,.34],[1.61,.66,.44],[2.45,.09,.78]];
 for(let i=1;i<stations.length;i++){const [A,B]=[stations[i-1],stations[i]];for(let side of [-1,1]){const a=P(A[0],A[1]*side,A[2]),b=P(B[0],B[1]*side,B[2]),c=P(B[0],B[1]*side*.62,-.03),d=P(A[0],A[1]*side*.62,-.03);solid(n,i%2?pine:tar,[a,b,c,a,c,d]);shaft(n,worn,a,b,.06);}solid(n,tar,[P(A[0],-A[1],.02),P(A[0],A[1],.02),P(B[0],B[1],.02),P(A[0],-A[1],.02),P(B[0],B[1],.02),P(B[0],-B[1],.02)]);}
 for(const u of [-1.04,.07,1.02])shaft(n,worn,P(u,-.62,.28),P(u,.62,.28),.12);shaft(n,post,P(-.6,.54,.31),P(.14,1.38,.88),.071);}
 // Weathered landing stairs describe the extant dry switchback from upper
 // shelf to tongue. No terrain/collision/water or source lip heights change.
 const road=[[225.2,146.1],[224.7,148.5],[224.93,150.13],[225.95,151.63],[225.70,153.00],[223.65,154.90],[223.08,156.54],[223.8,158.05],[226.1,159.1],[229.15,158.22],[231.21,155.57],[231.63,154.25]];
 const nn=node(226,153);nn.userData.staticCut=true;const occ=(x,z)=>parts.some(p=>p.tiles.some(([X,Z])=>(x|0)===X&&(z|0)===Z))||[[225,138,3],[226,152,3],[230,153,2],[226,157,2],[229,156,2],[226,146,2],[224,144,2],[227,161,2]].some(([X,Z,s])=>x>=X&&z>=Z&&x<X+s&&z<Z+s);
 // The old haul ramp is compacted shingle, with pale stones only at the
 // shallow risers. Both ends flare into the loading aprons; a low downstream
 // lip retains the outside of the bend without changing the reference coast.
 const soil=[],colors=[],curb=[],gravel=new T.Color(0x837e64),moss=new T.Color(0x7a8263),tmp=new T.Color();
 const distRoad=(x,z)=>{let r=99,along=0;for(let i=1;i<road.length;i++){const [a,b]=road[i-1],[c,d]=road[i],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v))),h=Math.hypot(x-a-t*u,z-b-t*v);if(h<r){r=h;along=i-1+t;}}return [r,along];};
 const vertex=(x,z)=>{const [r,t]=distRoad(x,z),w=1.18+.23*Math.cos(t*.76)+.31*Math.exp(-((t-6.8)**2));const f=Math.max(0,Math.min(1,(w-r)/.42));tmp.copy(moss).lerp(gravel,Math.max(0,Math.min(1,1.24-r*.66+.10*Math.sin(x*2.51+z*1.43))));return [[x,H(x,z)+.028,z],[tmp.r,tmp.g,tmp.b,f*.88]];};
 for(let z=145.0;z<161;z+=.37)for(let x=221.1;x<233.5;x+=.37){const C=[[x,z],[x+.37,z],[x+.37,z+.37],[x,z+.37]];for(const ids of [[0,3,2],[0,2,1]]){const xy=ids.map(i=>C[i]);const X=xy.reduce((t,v)=>t+v[0],0)/3,Z=xy.reduce((t,v)=>t+v[1],0)/3;if(!m.isWalkable(X|0,Z|0)||distRoad(X,Z)[0]>1.72)continue;for(const p of xy){const[P,K]=vertex(...p);soil.push(...P);colors.push(...K);}}}
 const floor=new T.BufferGeometry();floor.setAttribute('position',new T.Float32BufferAttribute(soil,3));floor.setAttribute('color',new T.Float32BufferAttribute(colors,4));floor.computeVertexNormals();mesh(nn,floor,new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 for(let i=5;i<10;i++){const A=road[i-1],B=road[i],dx=B[0]-A[0],dz=B[1]-A[1],D=Math.hypot(dx,dz),N=Math.ceil(D/.73),nx=-dz/D,nz=dx/D;for(let j=0;j<N;j++){const t=j/N,u=(j+.93)/N,pt=(t,w,h)=>{const x=A[0]+t*dx+nx*w,z=A[1]+t*dz+nz*w;return [x,H(x,z)+h,z];};const P=pt(t,.86,.25),Q=pt(u,.86,.25),R=pt(u,1.10,.23),S=pt(t,1.10,.23),V=pt(t,1.10,.016),U=pt(u,1.10,.016);if(occ(P[0],P[2])||!m.isWalkable(P[0]|0,P[2]|0))continue;curb.push(P,Q,R,P,R,S,S,R,U,S,U,V);}}solid(nn,stone,curb);
 for(let i=1;i<road.length;i++){const A=road[i-1],B=road[i],dx=B[0]-A[0],dz=B[1]-A[1],d=Math.hypot(dx,dz),nx=-dz/d,nz=dx/d,N=Math.ceil(d/.64);
 for(let j=0;j<N;j++){const t=(j+.35)/N,X=A[0]+dx*t,Z=A[1]+dz*t,w=.86+.18*Math.sin(i*.77+t);for(let k=0;k<2;k++){const f=k?1:-1,x=X+f*nx*w*.48,z=Z+f*nz*w*.48;if(!m.isWalkable(x|0,z|0)||occ(x,z))continue;const b=box(nn,(i+j+k)%5===1?worn:stone,x,H(x,z)+.045,z,w*.90,.093,.36+.10*Math.sin(j*i+1));b.rotation.y=-Math.atan2(nz,nx);}}}
 // Three rock-mounted flood gauges record historic water levels. Put the
 // gauge feet on dry bedrock, never in the source waterfall or open road.
 for(const [x,z,h,heading]of [[214.58,147.54,1.87,.12],[217.35,151.70,1.46,.26],[231.6,137.2,2.03,.38]]){
 const n=node(x,z),y=H(x,z);const a=box(n,tar,x,y+h*.52,z,.30,h,.21);a.rotation.y=heading;
 for(let i=1;i<6;i++){const b=box(n,i===5?post:bone,x+.026,y+h*i/6,z+.113,.17+(i%2)*.10,.057,.032);b.rotation.y=heading;}
 }
 // A split bollard and rows of foundation bolts mark the lower ferry store.
 {const n=node(231.9,155.82);for(const [x,z,h]of [[232.23,155.67,.95],[232.96,156.31,.54],[232.63,157.16,.31]]){const y=H(x,z);shaft(n,pine,[x,y,z],[x+.10,y+h,z],.19,.15);ring(n,iron,x+.07,y+h*.65,z,.185);}
 const x=232.0,z=155.0,y=H(x,z);const spool=wheel(n,post,x,y+.48,z,.41,.092);spool.rotation.y=.27;for(const sg of [-1,1])shaft(n,iron,[x-.38,y+.12,z+sg*.24],[x+.38,y+.87,z+sg*.24],.07);const lamp=mesh(n,new T.IcosahedronGeometry(.21,0),glow,x,y+.88,z);lamp.userData.lit=true;}
 }
 root.visible=show;if(!show)return;const wet=sitePlots.some(p=>p.ferryMill&&p.tier&&!p.ruined);
 for(const n of root.children){const[x,z]=n.userData.at,p=n.userData.name&&sitePlots.find(p=>p.name===n.userData.name);n.userData.plotId=p?.id;n.visible=(!p?.tier||p.ruined)&&(n.userData.staticCut||vision.some(v=>Math.hypot(v.x-x,v.z-z)<v.radius));for(const b of n.children)if(b.userData.lit)b.visible=wet;}
}
