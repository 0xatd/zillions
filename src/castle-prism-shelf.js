import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// New Iron Rain fiction, not a claim about the source CCD site.
export const prismStory='The cutters shaped searchlight lenses from the folded glass in this ridge. When the last blank split, they left it on the sled below the bridge. The abandoned cutting yard still lies outside the Lens Gate.';
const key=xy=>xy.join(),gates=[null,[273,91],null,[256,105]];
const chains=[[[256,84],[263,84]],[[272,86],[273,86],[273,95]],[[242,106],[246,106]],[[249,105],[258,105],[258,104],[264,104],[264,106]]];
const parts=[],all=new Set();
for(const [ci,corners]of chains.entries()){
 const L=[corners[0]];for(let j=1;j<corners.length;j++){let[x,z]=L.at(-1),[X,Z]=corners[j];while(x!==X||z!==Z){x+=Math.sign(X-x);z+=Math.sign(Z-z);L.push([x,z]);}}
 const door=gates[ci],gi=door?L.findIndex(p=>key(p)===key(door)):-1;for(let i=0;i<L.length;){const s=i,isGate=i===gi;i+=isGate?2:1;if(!isGate){const dx=L[i]?.[0]-L[s][0],dz=L[i]?.[1]-L[s][1];while(i<L.length&&i!==gi&&i-s<6&&L[i][0]-L[i-1][0]===dx&&L[i][1]-L[i-1][1]===dz)i++;}
 const tiles=L.slice(s,i);tiles.forEach(p=>all.add(key(p)));parts.push({tiles,gate:isGate?door:null,label:isGate?(['','High Gate','','Lens Gate'][ci]):(ci===3&&s===0?'West Lens Wing':(['Throat','East','Brace','Lens'][ci])+' bay '+(parts.length+1)),wardGate:door||gates[3],wardTiles:L.slice(Math.max(0,gi-5),Math.max(8,gi+8))});}
}
export function prismPlots(m,p){
 let id=1+Math.max(0,...p.map(t=>t.id));for(const [kind,name,x,z] of [['mill','Sheltered Timber Yard',238,83],['mine','Lens Cutting Yard',252,114]])p.push({id:id++,kind,name,x,z,cx:x+1,cz:z+1,size:2,prismYard:kind==='mine',shelterMill:kind==='mill',tier:0,paid:0,branch:null});
 for(const [a,b,X,Z]of [[262,115,251,101],[251,114,257,100]]){const t=p.find(t=>t.kind==='tower'&&t.x===a&&t.z===b);Object.assign(t,{x:X,z:Z,cx:X+1,cz:Z+1});}
 const Q=[[255,97]],seen=new Set([key(Q[0])]);for(let i=0;i<Q.length;i++){const [x,z]=Q[i];for(const [dx,dz]of [[0,1],[0,-1],[-1,0],[1,0]]){const X=x+dx,Z=z+dz,k=key([X,Z]);if(Math.abs(X-255)>38||Math.abs(Z-101)>34||seen.has(k)||all.has(k)||!m.isWalkable(X,Z))continue;seen.add(k);Q.push([X,Z]);}}
 const busy=(X,Z)=>p.some(t=>!t.ruinSection&&X>=t.x&&X<t.x+t.size&&Z>=t.z&&Z<t.z+t.size);
 for(const a of parts){const [x,z]=a.gate||a.tiles[a.tiles.length>>1],wallWalk=[];if(!a.gate)for(const [X,Z]of a.tiles){const d=[[0,1],[0,-1],[1,0],[-1,0]].find(([dx,dz])=>seen.has(key([X+dx,Z+dz]))&&!busy(X+dx,Z+dz));if(d)wallWalk.push([X,Z,...d]);}
 p.push({id:id++,kind:'wall',role:'rampart',name:a.label,x,z,size:1,cx:x+.5,cz:z+.5,...a,arch:a.gate?a.tiles:[],anchor:[x,z],wallWalk,ruinSection:true,clickRebuild:true,tier:0,paid:0,branch:null});}
 return p;
}
export function syncPrism(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'defended-east-shelf');const g=a.game;if(!a.terrain||!g.prismShelf)return;let root=a.terrain.userData.prismShelf,show=landmarkInSight(a.map,'defended-east-shelf',vision);if(!show&&!root)return;
 if(!root){root=new T.Group();a.terrain.userData.prismShelf=root;a.terrain.add(root);const m=a.map,H=(x,z)=>m.groundY(x,z);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.83,side:T.DoubleSide}),rock=mat(0x667572),post=mat(0x936b47),glow=mat(0x78d2c1);glow.emissive.setHex(0x348b79);
 const node=(x,z,name)=>{const n=new T.Group();n.userData.at=[x,z];n.userData.name=name;root.add(n);return n;};
 function mesh(n,geo,M,x=0,y=0,z=0){const b=new T.Mesh(geo,M);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;n.add(b);return b;}
 function shaft(n,M,A,B,ra,rb=ra){const u=new T.Vector3(...A),v=new T.Vector3(...B),d=v.clone().sub(u),p=u.clone().lerp(v,.5);const b=mesh(n,new T.CylinderGeometry(rb,ra,d.length(),8),M,p.x,p.y,p.z);b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return b;}
 function solid(n,M,tri){if(!tri.length)return;const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(tri.flat(),3));q.computeVertexNormals();mesh(n,q,M);}
 for(const p of parts){const [X,Z]=p.tiles[p.tiles.length>>1],n=node(X+.5,Z+.5,p.label),we=p.tiles.length<2||p.tiles[0][1]===p.tiles[1][1];for(const [i,[x,z]]of p.tiles.entries()){const Y=H(x+.5,z+.5),h=p.gate?.18:.38+(x*3+z)%4*.16;mesh(n,new T.BoxGeometry(we?.98:.69,h,we?.69:.98),rock,x+.5,Y+h/2,z+.5);if(i===0||i===p.tiles.length-1){const ht=p.gate?1.04:.32;mesh(n,new T.BoxGeometry(.52,ht,.48),post,x+.5,Y+h+ht/2,z+.5);}}}
 const basalt=mat(0x43464b),shale=mat(0x656565),granite=mat(0x959080),pine=mat(0x897858),steel=mat(0x505961),brass=mat(0xb3935a);
 // Bands are body colour confined to the actual facets, not a tinted point
 // light or transparent duplicate shell. Continuous mineral sheets share a
 // dark fractured host rock and show partly sawn lower faces.
 const jewel=[0x456973,0x539398,0x78aaa1,0x8c839e,0xb49b75,0x667f9d,0xa5c9bd,0x475d70].map(c=>new T.MeshStandardMaterial({color:c,roughness:.31,metalness:.19,side:T.DoubleSide})),seam=mat(0xc7ba99);
 const box=(n,M,x,y,z,w,h,d)=>mesh(n,new T.BoxGeometry(w,h,d),M,x,y,z);
 function poly(n,M,...points){const batches=n.userData.facets??=new Map();if(!batches.has(M))batches.set(M,[]);const v=batches.get(M);for(let i=1;i<points.length-1;i++)v.push(points[0],points[i],points[i+1]);}
 const n=node(250.8,108.47),X=250.8,Z=108.47,Y=H(X,Z),world=(u,h,v)=>[X+u*.94-v*.32,Y+h,Z+u*.32+v*.94];
 // An irregular split fan: saw-grooved foot, three overlapping cleavages,
 // missing swath opening between the two largest upper slabs.
 function blade(base,lift,lean,width,thick,off,seed){const tilt=(h,u,v)=>world(base+u+lean*h+.17*Math.sin(h/lift*2.3+seed),h,off+v-.12*h);
 const levels=[[-.54,.65,0],[.19,.78,.02],[lift*.34,1,0],[lift*.75,.82,.18],[lift*.93,.53,-.04]];
 const profiles=levels.map(([h,w,s],i)=>[[-.65*w,.19],[-.42*w,-.49],[.18*w,-.59],[.64*w,-.14],[.36*w,.44],[-.31*w,.48]].map(([u,v],k)=>tilt(h+((i===4)?[.05,.25,0,-.07,-.14,.16][k]*lift:0),(u+s)*width,v*thick)));
 const palette=[0,1,3,4,7,5],apex=tilt(lift+.33,.16*width,-.06);for(let lv=1;lv<profiles.length;lv++)for(let k=0;k<6;k++){const l=(k+1)%6,A=profiles[lv-1][k],B=profiles[lv-1][l],C=profiles[lv][l],D=profiles[lv][k];poly(n,jewel[(palette[k]+(lv===1?3:0)+seed)%8],A,B,C,D);if((k===2||k===4)&&lv>1){const f=(A,B,t)=>A.map((v,i)=>v+(B[i]-v)*t);poly(n,jewel[6],f(A,B,.075),f(A,B,.11),f(D,C,.16),f(D,C,.139));}}
 // Chipped sawkerfs follow a single cutting plane across adjoining sides,
 // ending irregularly where a polished blank was levered out.
 for(let k=2;k<5;k++){const l=(k+1)%6;for(let band=0;band<3;band++){const t=.45+band*.14;const f=(A,B,t)=>A.map((v,i)=>v+(B[i]-v)*t);const A=f(profiles[1][k],profiles[2][k],t),B=f(profiles[1][l],profiles[2][l],t+.016);const j=(P,dy)=>[P[0]+.013,P[1]+dy,P[2]+.020];if(k===4&&band===2)continue;poly(n,band===1?jewel[6]:seam,j(A,0),j(B,0),j(B,.045),j(A,.046));}}
 for(let k=0;k<6;k++)poly(n,jewel[(k+seed+1)%8],profiles.at(-1)[k],profiles.at(-1)[(k+1)%6],apex);
 }
 blade(-1.65,4.25,-.48,2.26,1.53,.04,1);blade(-.80,6.81,-.28,2.50,1.68,-.29,0);blade(.53,7.28,.35,2.08,1.29,-.78,3);blade(1.04,3.55,.68,1.66,1.08,.21,2);blade(-1.88,2.1,-.76,1.35,.88,.75,5);
 for(let j=0;j<9;j++){const u=-2.28+j*.57,v=.6*Math.sin(j*.88),P=world(u,.11,v);if(m.isWalkable(P[0]|0,P[2]|0))continue;const q=mesh(n,new T.IcosahedronGeometry(1,0),j%3===0?basalt:shale,P[0],H(P[0],P[2])+.23,P[2]);q.scale.set(.83+.16*Math.sin(j),.77,.82);q.rotation.y=j*.68;}
 // The cable saw was left in the split. Its timber A-frame sits on dry
 // rock; the toothed steel disc is exposed in the actual fault, not centered
 // on the road or another building's footprint.
 {const A=world(.06,.1,.47),B=world(.25,2.38,.82),C=world(1.82,.13,.36);shaft(n,pine,A,B,.14,.10);shaft(n,pine,C,B,.14,.11);const P=world(.51,1.66,.91);const b=mesh(n,new T.CylinderGeometry(.85,.85,.12,18),steel,...P);b.rotation.set(1.17,.15,.27);const bb=mesh(n,new T.IcosahedronGeometry(.22,1),brass,P[0],P[1],P[2]+.08);bb.scale.z=.44;}
 // Build space/bridge are unchanged. Show the old sled road with a chipped
 // light-coloured shoulder on dry ground; it vanishes at the deck instead
 // of painting a second path over the reference crossing.
 const route=[[249.54,103.27],[251.62,103.45],[254.1,103.19],[256.62,104.48],[257.05,105.68],[254.14,110.13],[252.18,112.72],[252.67,114.91],[254.66,115.94],[256.88,116.13]];
 const segs=[],road=node(254.6,109);road.userData.staticCut=true;for(let i=1;i<route.length;i++){const [X,Z]=route[i-1],[x,z]=route[i],dx=x-X,dz=z-Z;segs.push({X,Z,dx,dz,d:dx*dx+dz*dz});}
 const at=(x,z)=>{let best=99,side=0,t=0;for(const [i,s]of segs.entries()){const T=Math.max(0,Math.min(1,((x-s.X)*s.dx+(z-s.Z)*s.dz)/s.d)),ox=x-s.X-s.dx*T,oz=z-s.Z-s.dz*T,r=Math.hypot(ox,oz);if(r<best){best=r;side=Math.sign(s.dx*oz-s.dz*ox);t=i+T;}}return[best*side,t];};
 const ps=[],cs=[],grit=new T.Color(0x908878),dust=new T.Color(0xb5b4a2),earth=new T.Color(0x7d7764),M=new T.Color();
 const V=(x,z)=>{const [d,t]=at(x,z),r=Math.abs(d),w=1+.16*Math.cos(t*.79)+.48*Math.exp(-((t-7.3)**2)),f=Math.max(0,Math.min(1,(w-r)/.38)),rail=Math.exp(-(((r-.37)/.14)**2));M.copy(grit).lerp(earth,rail*.8).lerp(dust,Math.max(0,d)*.29+.14*Math.sin(x*1.45+z*.9));return [[x,H(x,z)+.045,z],[M.r,M.g,M.b,f*.85]];};
 for(let z=101.3;z<117.7;z+=.38)for(let x=247.75;x<258.7;x+=.38){const arr=[[x,z],[x+.38,z],[x+.38,z+.38],[x,z+.38]];for(const ids of [[0,3,2],[0,2,1]]){const q=ids.map(i=>arr[i]),X=q.reduce((v,p)=>v+p[0],0)/3,Z=q.reduce((v,p)=>v+p[1],0)/3;if(m.tiles[m.idx(X|0,Z|0)]!==0||Math.abs(at(X,Z)[0])>1.52)continue;for(const p of q){const[P,C]=V(...p);ps.push(...P);cs.push(...C);}}}
 {const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('color',new T.Float32BufferAttribute(cs,4));g.computeVertexNormals();mesh(road,g,new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));}
 // South of the bridge the quarry men levelled a short cutting beach.
 // Two broken benches are founded at the rim of the yard; the dry bench
 // follows the local slope and wraps around, rather than under, the mine.
 {const bed=node(255.28,114.58),shaleTop=mat(0x9c9b87),sandTop=mat(0x8e8d76),cutFace=mat(0x726f64);const floor=(x,z,h)=>[x,H(x,z)+h,z];
 const R=[[253.5,112.78],[254.22,112.71],[255.46,113.04],[256.58,113.35],[257.55,114.10],[258.36,114.22],[258.71,115.25],[258.31,115.78],[257.71,115.83],[256.75,115.62],[255.45,115.75],[254.68,115.31],[254.20,114.89],[254.27,114.11],[253.95,113.67]],cx=255.96,cz=114.44;
 for(let j=0;j<R.length;j++){const A=R[j],B=R[(j+1)%R.length],F=(u,v,t,h)=>floor(u+(cx-u)*t,v+(cz-v)*t,h);poly(bed,j%4===1?sandTop:shaleTop,F(...A,0,.15),F(...B,0,.15),F(...B,.52,.20),F(...A,.52,.20));poly(bed,sandTop,F(...A,.52,.20),F(...B,.52,.20),floor(cx,cz,.21));if(j<=7){poly(bed,cutFace,F(...A,0,.15),F(...B,0,.15),F(...B,0,.035),F(...A,0,.035));}
 if(j<5){const X=A[0],Z=A[1],x=B[0],z=B[1],wx=(z-Z)*.65,wz=-(x-X)*.65;const a=floor(X+wx,Z+wz,.38),b=floor(x+wx,z+wz,.38);poly(bed,shaleTop,a,b,floor(x+wx*.22,z+wz*.22,.33),floor(X+wx*.22,Z+wz*.22,.33));poly(bed,cutFace,floor(X+wx*.22,Z+wz*.22,.33),floor(x+wx*.22,z+wz*.22,.33),floor(x,z,.16),floor(X,Z,.16));}}
 // Abandoned iron wedge cuts and short lengths of fractured facet.
 for(const [x,z,a]of [[254.42,113.00,.30],[256.3,113.39,.44],[257.82,114.41,-.22]]){const q=box(bed,steel,x,H(x,z)+.36,z,.09,.24,.37);q.rotation.y=a;const c=mesh(bed,new T.IcosahedronGeometry(1,0),jewel[6],x+.19,H(x,z)+.26,z+.38);c.scale.set(.29,.10,.17);c.rotation.y=a;}}
 // Fallen optical blank stopped just clear of the actual outside purchase
 // pad, its split mirrors the V in the ridge. Fieldstones seat both runners.
 {const x=255.6,z=115.2,Y=H(x,z),n=node(x,z),F=(u,v,h)=>[x+u*.94-v*.34,Y+h,z+u*.34+v*.94];
 for(const k of [-.6,.6]){shaft(n,pine,F(-1.50,k,.22),F(1.44,k,.22),.13);shaft(n,pine,F(1.44,k,.22),F(1.69,k,.45),.13,.09);}
 for(const u of [-.99,.03,1.03])shaft(n,pine,F(u,-.66,.41),F(u,.66,.41),.105);const a=F(-1.25,-.35,.52),b=F(.10,-.5,.59),c=F(.69,-.02,1.39),d=F(-.76,.31,1.47),e=F(-1.30,.46,.70);poly(n,jewel[2],a,b,c,d);poly(n,jewel[5],a,d,e);poly(n,jewel[6],e,d,c,F(.60,.64,.56));poly(n,jewel[3],F(.92,-.22,.54),F(1.10,.36,.56),F(.88,.32,1.06));
 for(const k of [-1,1])shaft(n,post,F(-.44,k*.55,.48),F(-.41,k*.32,1.20),.07);
 const lamp=mesh(n,new T.IcosahedronGeometry(.22,0),glow,...F(-1.05,.49,.78));lamp.userData.lit=true;}
 for(const n of root.children)if(n.userData.facets){for(const [M,V]of n.userData.facets)solid(n,M,V);delete n.userData.facets;}
 }
 root.visible=show;if(!show)return;const wet=sitePlots.some(p=>p.prismYard&&p.tier&&!p.ruined);
 for(const n of root.children){const[x,z]=n.userData.at,p=n.userData.name&&sitePlots.find(p=>p.name===n.userData.name);n.userData.plotId=p?.id;n.visible=(!p?.tier||p.ruined)&&(n.userData.staticCut||vision.some(v=>Math.hypot(v.x-x,v.z-z)<v.radius));for(const b of n.children)if(b.userData.lit)b.visible=wet;}
}
