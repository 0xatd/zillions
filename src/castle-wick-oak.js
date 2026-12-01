// New Iron Rain fiction, not a claim about the source CCD site.
export const wickStory='The candlekeepers worked inside a fire-hollowed oak. Their last tapers guided the children down the forked forest path. The dipping beam is cold now. Replant the exposed flax beds to light the workshop again.';
const key=xy=>xy.join(),gates=[[155,236]];
const chains=[[[150,239],[151,239],[151,238],[154,238],[154,236],[158,236],[158,238],[160,238]]];
const parts=[],all=new Set();
for(const [ci,corners]of chains.entries()){
 const L=[corners[0]];for(let j=1;j<corners.length;j++){let[x,z]=L.at(-1),[X,Z]=corners[j];while(x!==X||z!==Z){x+=Math.sign(X-x);z+=Math.sign(Z-z);L.push([x,z]);}}
 const door=gates[ci],gi=door?L.findIndex(p=>key(p)===key(door)):-1;for(let i=0;i<L.length;){const s=i,isGate=i===gi;i+=isGate?2:1;if(!isGate){const dx=L[i]?.[0]-L[s][0],dz=L[i]?.[1]-L[s][1];while(i<L.length&&i!==gi&&i-s<6&&L[i][0]-L[i-1][0]===dx&&L[i][1]-L[i-1][1]===dz)i++;}
 const tiles=L.slice(s,i);tiles.forEach(p=>all.add(key(p)));parts.push({tiles,gate:isGate?door:null,label:isGate?'Wick Gate':(s===0?'Root Ward':'Wickwork '+(parts.length+1)),wardGate:door,wardTiles:L.slice(Math.max(0,gi-5),Math.max(8,gi+8))});}
}
export function wickPlots(m,p){
 let id=1+Math.max(0,...p.map(t=>t.id));p.push({id:id++,kind:'farm',name:'Outer Wick Field',x:159,z:234,cx:160,cz:235,size:2,wickField:true,tier:0,paid:0,branch:null});
 // Keep two guns behind the lip, two farther back should the single gate
 // fall. Do not use the Assembly's neighboring rear stair as a tower pad.
 for(const [a,b,X,Z]of [[154,236,157,240],[151,236,155,243],[151,233,150,249],[151,230,158,253],[154,233,153,246],[154,230,157,245]]){const t=p.find(t=>t.x===a&&t.z===b);Object.assign(t,{x:X,z:Z,cx:X+1,cz:Z+1});}
 const Q=[[157,253]],seen=new Set([key(Q[0])]);for(let i=0;i<Q.length;i++){const [x,z]=Q[i];for(const [dx,dz]of [[0,1],[0,-1],[-1,0],[1,0]]){const X=x+dx,Z=z+dz,k=key([X,Z]);if(Math.abs(X-157)>38||Math.abs(Z-250)>34||seen.has(k)||all.has(k)||!m.isWalkable(X,Z))continue;seen.add(k);Q.push([X,Z]);}}
 const busy=(X,Z)=>p.some(t=>!t.ruinSection&&X>=t.x&&X<t.x+t.size&&Z>=t.z&&Z<t.z+t.size);
 for(const a of parts){const [x,z]=a.gate||a.tiles[a.tiles.length>>1],wallWalk=[];if(!a.gate)for(const [X,Z]of a.tiles){const d=[[0,1],[0,-1],[1,0],[-1,0]].find(([dx,dz])=>seen.has(key([X+dx,Z+dz]))&&!busy(X+dx,Z+dz));if(d)wallWalk.push([X,Z,...d]);}
 p.push({id:id++,kind:'wall',role:'rampart',name:a.label,x,z,size:1,cx:x+.5,cz:z+.5,...a,arch:a.gate?a.tiles:[],anchor:[x,z],wallWalk,ruinSection:true,clickRebuild:true,tier:0,paid:0,branch:null});}
 return p;
}
export function syncWick(a,T,vision){const g=a.game;if(!a.terrain)return;const owns=g.phase!=='found'&&a.map.sites[g.site]?.referenceId==='played-south-central';let root=a.terrain.userData.wickOak,show=!!g.wickOak&&(owns||vision.some(v=>Math.hypot(v.x-154,v.z-242)<29+v.radius));if(!show&&!root)return;
 if(!root){root=new T.Group();a.terrain.userData.wickOak=root;a.terrain.add(root);const m=a.map,H=(x,z)=>m.groundY(x,z);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.83,side:T.DoubleSide}),rock=mat(0x667572),post=mat(0x936b47),glow=mat(0x78d2c1);glow.emissive.setHex(0x348b79);
 const node=(x,z,name)=>{const n=new T.Group();n.userData.at=[x,z];n.userData.name=name;root.add(n);return n;};
 function mesh(n,geo,M,x=0,y=0,z=0){const b=new T.Mesh(geo,M);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;n.add(b);return b;}
 function shaft(n,M,A,B,ra,rb=ra){const u=new T.Vector3(...A),v=new T.Vector3(...B),d=v.clone().sub(u),p=u.clone().lerp(v,.5);const b=mesh(n,new T.CylinderGeometry(rb,ra,d.length(),8),M,p.x,p.y,p.z);b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return b;}
 function solid(n,M,tri){if(!tri.length)return;const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(tri.flat(),3));q.computeVertexNormals();mesh(n,q,M);}
 for(const p of parts){const [X,Z]=p.tiles[p.tiles.length>>1],n=node(X+.5,Z+.5,p.label),we=p.tiles.length<2||p.tiles[0][1]===p.tiles[1][1];for(const [i,[x,z]]of p.tiles.entries()){const Y=H(x+.5,z+.5),h=p.gate?.18:.38+(x*3+z)%4*.16;mesh(n,new T.BoxGeometry(we?.98:.69,h,we?.69:.98),rock,x+.5,Y+h/2,z+.5);if(i===0||i===p.tiles.length-1){const ht=p.gate?1.04:.32;mesh(n,new T.BoxGeometry(.52,ht,.48),post,x+.5,Y+h+ht/2,z+.5);}}}
 const bark=[0x665148,0x79604d,0x896951,0x5e5046,0x735c48].map(mat),heart=mat(0xad8962),char=mat(0x493d34),split=mat(0xc39c70),copper=mat(0x927253),wax=mat(0xd7ba78),flax=mat(0x8f9b6a),raw=mat(0x8c7960),soil=mat(0x716443),soot=mat(0x4f4940),wick=mat(0x403b32),fire=new T.MeshStandardMaterial({color:0xfadd8a,emissive:0xd89536,emissiveIntensity:1.25,roughness:.6});
 const box=(n,M,x,y,z,w,h,d)=>mesh(n,new T.BoxGeometry(w,h,d),M,x,y,z);
 const poly=(n,M,...p)=>{const maps=n.userData.faces??=new Map();if(!maps.has(M))maps.set(M,[]);const v=maps.get(M);for(let i=1;i<p.length-1;i++)v.push(p[0],p[i],p[i+1]);};
 // A broad, hollow, fire-struck bole. The workshop sits *inside* its
 // opening. The hollow faces the notch; no expensive opaque solid pretends
 // to be an interior. Roots and major supports stand on the existing finger.
 {const x=149.51,z=235.8,y=H(x,z),n=node(x,z),W=(u,h,v)=>[x+u*1.30,y+h*1.14,z+v*1.23];
 const N=19,cut=1.0,mid=1.19,first=mid+cut,last=mid+Math.PI*2-cut,ring=(i,h,inner=false)=>{
 const t=first+(last-first)*i/N,notch=.15*Math.sin(t*3-.63)+.085*Math.cos(t*5+.31),R=(2.11+notch)*(h<.25?1.14:h<1?.98:h<3?.92:.68)*(inner?.69:1),c=Math.cos(t),d=Math.sin(t);return W(c*R-.11*h,h,d*R*.87+.065*h);};
 const crest=i=>3.46+.56*Math.sin(i*.70)+.38*Math.cos(i*2.03)+(i===0||i===N?-.45:0);
 for(let i=0;i<N;i++){const levels=[-.43,.25,1.2,2.7],A=i,B=i+1;
 for(let l=0;l<levels.length;l++){const hyA=l===3?crest(A):levels[l+1],hyB=l===3?crest(B):levels[l+1];poly(n,bark[(2*i+l%2)%bark.length],ring(A,levels[l]),ring(B,levels[l]),ring(B,hyB),ring(A,hyA));poly(n,l===3?heart:char,ring(A,levels[l],true),ring(A,hyA,true),ring(B,hyB,true),ring(B,levels[l],true));}
 poly(n,split,ring(A,crest(A)),ring(B,crest(B)),ring(B,crest(B),true),ring(A,crest(A),true));}
 for(const i of [0,N]){for(let k=0;k<3;k++){const b=[0,.93,2.14,crest(i)];poly(n,k===0?char:heart,ring(i,b[k]),ring(i,b[k+1]),ring(i,b[k+1],true),ring(i,b[k],true));}}
 function branch(M,A,B,C,ra,rb,rc){shaft(n,M,W(...A),W(...B),ra,rb);shaft(n,M,W(...B),W(...C),rb,rc);}
 branch(bark[2],[-1.17,2.12,-.69],[-1.62,4.77,-.65],[-2.79,6.06,-.73],.77,.54,.30);
 branch(bark[0],[-1.46,4.13,-.64],[-1.33,5.72,-1.19],[-1.59,6.86,-1.27],.44,.31,.13);
 branch(bark[1],[.26,2.73,-1.13],[.89,4.27,-1.8],[1.82,5.32,-2.15],.66,.43,.19);
 branch(bark[3],[1.01,2.5,-.92],[1.81,3.31,-.59],[2.51,3.87,-.11],.46,.26,.13);
 for(const [j,P]of [[0,[-2.79,6.06,-.73]],[1,[-1.59,6.86,-1.27]],[2,[1.82,5.32,-2.15]]]){const [a,b,c]=P;poly(n,split,W(a-.20,b,c-.11),W(a+.16,b+.14,c),W(a+.12,b+.4,c+.12));}
 for(let j=0;j<7;j++){const t=1.43+j*.74,X=x+Math.cos(t)*2.45,Z=z+Math.sin(t)*2.44;if(m.isWalkable(X|0,Z|0))continue;shaft(n,bark[j%5],W(Math.cos(t)*1.09,1.03,Math.sin(t)*1.04),[X,H(X,Z)+.18,Z],.40,.17);}
 // Curling delaminated bark and shallow cream brackets, anchored to the
 // outside face. Their stepped edges scale the old timber without foliage.
 for(let j=2;j<17;j+=3){const a=ring(j,.46),b=ring(j+1,1.64),c=ring(j+.19,2.36),d=ring(j-.18,.89);poly(n,bark[3],a,b,c,d);}
 for(const [u,h,v,r]of [[1.34,1.06,.84,.39],[1.24,1.43,.88,.31],[1.36,1.86,.72,.43],[-1.52,1.43,.74,.32]]){const p=W(u,h,v),q=mesh(n,new T.SphereGeometry(1,9,4),heart,...p);q.scale.set(r,.13,r*.71);}
 // Rusted beam with successive dip lengths, and a cracked wax pan with a
 // congealed meniscus. No lit flame until the outer field is reclaimed.
 const barA=W(-.76,2.74,.91),barB=W(1.34,2.78,.79);shaft(n,copper,barA,barB,.12);for(const [u,z]of [[-.70,.91],[1.27,.79]])shaft(n,wick,W(u,2.76,z),W(u-.21,3.63,z-.52),.044);
 const pan=mesh(n,new T.CylinderGeometry(.91,.64,.57,10),copper,...W(.40,.67,.70));pan.scale.x=1.47;const disk=mesh(n,new T.CylinderGeometry(.82,.82,.059,10),wax,...W(.40,.94,.70));disk.scale.x=1.47;
 for(let j=0;j<8;j++){const u=-.61+j*.238,v=.89-j*.013,h=1.43+.18*Math.sin(j);shaft(n,wick,W(u,2.72,v),W(u,2.45,v),.025);shaft(n,wax,W(u,2.43,v),W(u+.04,h,v+.02),.101,.133);}
 for(let j=0;j<5;j++){const u=-.72+j*.42,v=1.21+.13*Math.sin(j),h=.45+.11*(j%3);shaft(n,wax,W(u,.04,v),W(u,h,v),.105,.088);const tip=mesh(n,new T.IcosahedronGeometry(.105,0),fire,...W(u,h+.11,v));tip.scale.set(.66,1.52,.66);tip.userData.lit=true;}
 }
 // A low sinuous wick path goes up into the gate; the separate original
 // path around the firs remains open. No leaf or stone retagged as a wall.
 const trace=[[147.8,246.17],[149.25,244.1],[150.40,241.38],[151.95,240.48],[153.77,240.05],[155.63,238.94],[156.30,237.31],[156.05,235.44],[157.85,234.12],[159.37,234.52]];
 const ar=trace.slice(1).map(([x,z],i)=>{const[X,Z]=trace[i],dx=x-X,dz=z-Z;return{X,Z,dx,dz,d:dx*dx+dz*dz};});
 const rdist=(x,z)=>{let r=99,u=0;for(const [i,s]of ar.entries()){const t=Math.max(0,Math.min(1,((x-s.X)*s.dx+(z-s.Z)*s.dz)/s.d)),d=Math.hypot(x-s.X-t*s.dx,z-s.Z-t*s.dz);if(d<r){r=d;u=i+t;}}return[r,u];};
 {const n=node(154,240);n.userData.staticCut=true;const pos=[],col=[],loam=new T.Color(0x8d7d5f),leaf=new T.Color(0x819060),tmp=new T.Color();for(let z=232.51;z<247.4;z+=.41)for(let x=146.11;x<160.97;x+=.41){const corners=[[x,z],[x+.41,z],[x+.41,z+.41],[x,z+.41]];for(const ids of [[0,3,2],[0,2,1]]){const t=ids.map(i=>corners[i]),X=t.reduce((a,P)=>a+P[0],0)/3,Z=t.reduce((a,P)=>a+P[1],0)/3;if(!m.isWalkable(X|0,Z|0)||rdist(X,Z)[0]>1.18)continue;for(const [X,Z]of t){const[r,u]=rdist(X,Z),w=.83+.19*Math.sin(u*1.4);const alpha=Math.min(1,Math.max(0,(w-r)/.36));tmp.copy(loam).lerp(leaf,.12+.41*Math.min(1,r));pos.push(X,H(X,Z)+.04,Z);col.push(tmp.r,tmp.g,tmp.b,alpha*.76);}}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,4));geo.computeVertexNormals();mesh(n,geo,new T.MeshStandardMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));}
 // Two separated flax beds alongside the exposed farm, with a rotting
 // wooden scutching bench and open trough. All clear the buyable footprint.
 {const n=node(158.8,234.63);for(const [j,x,z,w,d]of [[0,157.55,234.93,.64,1.42],[1,158.47,234.92,.60,1.40]]){const y=H(x,z);box(n,soil,x,y+.07,z,w,.13,d);for(const k of [-1,1]){const B=box(n,raw,x+k*(w/2+.04),y+.12,z,.11,.14,d+.1);B.rotation.z=k*.08;}
 for(let k=0;k<5;k++){const X=x+.095*Math.sin(k*1.7),Z=z-.55+k*.27,Y=H(X,Z);for(const sg of [-1,1]){const A=[X,Y+.17,Z],B=[X+sg*.19,Y+.57+.085*(k%2),Z+.10],C=[X+.055,Y+.25,Z+.10];poly(n,flax,A,B,C);}if(k%2===0)shaft(n,split,[X,Y+.18,Z],[X+.05,Y+.65,Z+.06],.026,.018);}}
 const x=158.22,z=235.68,y=H(x,z);for(const k of [-1,1]){box(n,raw,x+k*.39,y+.23,z,.12,.41,.42);}box(n,raw,x,y+.45,z,1.22,.17,.53);const wheel=mesh(n,new T.TorusGeometry(.30,.063,5,12),copper,x+.30,y+.76,z);wheel.rotation.y=.20;
 }
 for(const n of root.children)if(n.userData.faces){for(const [M,V]of n.userData.faces)solid(n,M,V);delete n.userData.faces;}
 }
 // A decorative conifer growing inside the hollow would fill the room.
 // Retain every movement/forest cell and the source fir clump six tiles
 // further south. Only hide overlapping *instances*, reversibly while the
 // workshop really exists (never on an older save or another claimed site).
 if(root.userData.cutState!==show){const D=root.userData.boleCuts??=[];if(!root.userData.scannedForest){const forest=a.terrain.getObjectByName('landscape-forest');if(forest){for(const b of forest.children){if(!b.isInstancedMesh)continue;for(let i=0;i<b.count;i++){const M=new T.Matrix4();b.getMatrixAt(i,M);const x=M.elements[12],z=M.elements[14];if(((x-149.51)/2.80)**2+((z-235.80)/2.71)**2<1.0)D.push([b,i,M]);}}root.userData.scannedForest=true;}}
 for(const [b,i,M]of D){const B=M.clone();if(show)B.scale(new T.Vector3(0,0,0));b.setMatrixAt(i,B);b.instanceMatrix.needsUpdate=true;}root.userData.cutState=show;}
 root.visible=show;if(!show)return;const wet=owns&&g.plots.some(p=>p.wickField&&p.tier&&!p.ruined);
 for(const n of root.children){const[x,z]=n.userData.at,p=owns&&n.userData.name&&g.plots.find(p=>p.name===n.userData.name);n.userData.plotId=p?.id;n.visible=(!p?.tier||p.ruined)&&(owns&&n.userData.staticCut||vision.some(v=>Math.hypot(v.x-x,v.z-z)<v.radius));for(const b of n.children)if(b.userData.lit)b.visible=wet;}
}
