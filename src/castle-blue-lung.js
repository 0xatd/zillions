import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
import {TILE} from './config.js';
// New Iron Rain fiction, not a claim about the source CCD site.
export const lungStory='The miners kept a blue lung alive under this ridge. Its pleated gills caught the black dust until the bellows failed. Beyond the eastern gate, the last spore beds still breathe.';
const key=xy=>xy.join(),gates=[[142,190],[180,185],null,[157,211]];
const chains=[[[145,189],[142,189],[142,191]],[[164,179],[167,179],[167,177],[169,177],[169,176],[175,176],[175,182],[180,182],[180,190],[177,190],[177,191]],[[176,194],[176,199],[172,199]],[[145,207],[145,209],[151,209],[151,211],[164,211]]];
const parts=[],all=new Set();
for(const [ci,corners]of chains.entries()){
 const L=[corners[0]];for(let j=1;j<corners.length;j++){let[x,z]=L.at(-1),[X,Z]=corners[j];while(x!==X||z!==Z){x+=Math.sign(X-x);z+=Math.sign(Z-z);L.push([x,z]);}}
 const door=gates[ci],gi=door?L.findIndex(p=>key(p)===key(door)):-1;for(let i=0;i<L.length;){const s=i,isGate=i===gi;i+=isGate?2:1;if(!isGate){const dx=L[i]?.[0]-L[s][0],dz=L[i]?.[1]-L[s][1];while(i<L.length&&i!==gi&&i-s<6&&L[i][0]-L[i-1][0]===dx&&L[i][1]-L[i-1][1]===dz)i++;}
 const tiles=L.slice(s,i);tiles.forEach(p=>all.add(key(p)));parts.push({tiles,gate:isGate?door:null,label:isGate?(['Bellows Gate','Spore Gate','','Ash Gate'][ci]):(['Intake','Filter','Duct','Ash'][ci])+' bay '+(parts.length+1),wardGate:door||gates[1],wardTiles:L.slice(Math.max(0,gi-5),Math.max(8,gi+8))});}
}
export function lungPlots(m,p,planVersion){
 let id=1+Math.max(0,...p.map(t=>t.id));for(const [kind,name,x,z]of [['tower','Lower filter tower',174,185],['tower','Upper filter tower',173,182],['mill','Spore Garden',185,186]])p.push({id:id++,kind,name,x,z,cx:x+1,cz:z+1,size:2,sporeGarden:kind==='mill',tier:0,paid:0,branch:null});
 const t=p.find(t=>t.kind==='tower'&&t.x===150&&t.z===201);Object.assign(t,{x:149,z:191,cx:150,cz:192});
 if (planVersion >= 3) {
  // Fit two guns behind each barricade with space for the apron and ramp.
  const positions = { 8:[145,191], 12:[155,208], 14:[147,189], 15:[159,208], 20:[174,185], 21:[177,184] };
  for (const tower of p.filter(plot => plot.kind === 'tower')) {
   const [x, z] = positions[tower.id] || [tower.x, tower.z];
   Object.assign(tower, { x, z, cx: x + 1, cz: z + 1, watchRangeBonus: 3 });
  }
 }
 const Q=[[162,191]],seen=new Set([key(Q[0])]);for(let i=0;i<Q.length;i++){const [x,z]=Q[i];for(const [dx,dz]of [[0,1],[0,-1],[-1,0],[1,0]]){const X=x+dx,Z=z+dz,k=key([X,Z]);if(Math.abs(X-162)>38||Math.abs(Z-195)>34||seen.has(k)||all.has(k)||!m.isWalkable(X,Z))continue;seen.add(k);Q.push([X,Z]);}}
 const busy=(X,Z)=>p.some(t=>!t.ruinSection&&X>=t.x&&X<t.x+t.size&&Z>=t.z&&Z<t.z+t.size);
 for(const a of parts){const [x,z]=a.gate||a.tiles[a.tiles.length>>1],wallWalk=[];if(!a.gate)for(const [X,Z]of a.tiles){const d=[[0,1],[0,-1],[1,0],[-1,0]].find(([dx,dz])=>seen.has(key([X+dx,Z+dz]))&&!busy(X+dx,Z+dz));if(d)wallWalk.push([X,Z,...d]);}
 p.push({id:id++,kind:'wall',role:'rampart',name:a.label,x,z,size:1,cx:x+.5,cz:z+.5,...a,arch:a.gate?a.tiles:[],anchor:[x,z],wallWalk,ruinSection:true,clickRebuild:true,tier:0,paid:0,branch:null});}
 return p;
}
const traces=[[[147,183],[150,186],[154,190],[160,191],[168,188],[175,186],[180,186],[186,187],[191,184]],[[155,190],[156,195],[158,201],[160,207],[158,212]],[[145,190],[151,191],[156,190]]];
const dist=(x,z,L)=>{let r=99;for(let i=1;i<L.length;i++){const [X,Z]=L[i-1],[x2,z2]=L[i],u=x2-X,v=z2-Z,t=Math.max(0,Math.min(1,((x-X)*u+(z-Z)*v)/(u*u+v*v)));r=Math.min(r,Math.hypot(x-X-u*t,z-Z-v*t));}return r;};
// Staggered abandoned spore trays were cut into the north shoulder of the
// eastern road. The toe of each bench turns back before the gate or mill pad.
const trays=[[184.26,183.58,3.29,1.14,-.18,.64],[186.54,181.57,3.62,1.06,-.28,.92],[189.04,180.02,2.64,.79,-.34,1.07]];
const sat=x=>Math.max(0,Math.min(1,x));
function tx(t,u,v){const [x,z,A,B,phi]=t;return [x+A*u*Math.cos(phi)-B*v*Math.sin(phi),z+A*u*Math.sin(phi)+B*v*Math.cos(phi)];}
function terrace(x,z){let h=0;for(const [X,Z,A,B,phi,H]of trays){const u=((x-X)*Math.cos(phi)+(z-Z)*Math.sin(phi))/A,v=(-(x-X)*Math.sin(phi)+(z-Z)*Math.cos(phi))/B;h+=H*sat((1.38-Math.hypot(u,v))/.53);}return h;}
export function gradeLung(m){if(m.size!==384)return;m.lungFloor=new Uint8Array(m.size*m.size);for(let z=171;z<215;z++)for(let x=136;x<194;x++){const i=m.idx(x,z),d=Math.min(...traces.map(p=>dist(x+.5,z+.5,p))),f=Math.max(0,Math.min(1,(x-136)/7,(193-x)/6,(z-171)/6,(214-z)/5)),r=2.8*Math.exp(-((x-150)**2/76+(z-182)**2/36)),bed=Math.exp(-((d/2.0)**2));if(m.tiles[i]===TILE.WATER)continue;m.ledgeH[i]+=f*(1.45+r+1.55*Math.exp(-(((d-4.3)/2.1)**2))-1.12*bed+terrace(x+.5,z+.5));m.lungFloor[i]=255*f*(.18+.76*bed);if(m.tiles[i]===TILE.FOREST&&Math.hypot((x-150)*.73,z-181)<5)m.tiles[i]=TILE.MOUNTAIN;}}
export function syncLung(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'P25');const g=a.game;if(!a.terrain||!g.blueLung)return;let root=a.terrain.userData.blueLung,show=landmarkInSight(a.map,'P25',vision);if(!show&&!root)return;
 if(!root){root=new T.Group();a.terrain.userData.blueLung=root;a.terrain.add(root);const m=a.map,H=(x,z)=>m.groundY(x,z);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.83,side:T.DoubleSide}),rock=mat(0x667572),post=mat(0x936b47),stem=mat(0xa39980),skin=mat(0x516f8b),bruise=mat(0x3f4d6e),rim=mat(0x7e9aab),gill=mat(0xacc8bd),crease=mat(0x526d74),turf=mat(0x687a69),ochre=mat(0x847a62),glow=mat(0x78d2c1);glow.emissive.setHex(0x348b79);
 const node=(x,z,name)=>{const n=new T.Group();n.userData.at=[x,z];n.userData.name=name;root.add(n);return n;};
 function mesh(n,geo,M,x=0,y=0,z=0){const b=new T.Mesh(geo,M);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;n.add(b);return b;}
 function shaft(n,M,A,B,ra,rb=ra){const u=new T.Vector3(...A),v=new T.Vector3(...B),d=v.clone().sub(u),p=u.clone().lerp(v,.5);const b=mesh(n,new T.CylinderGeometry(rb,ra,d.length(),8),M,p.x,p.y,p.z);b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return b;}
 function solid(n,M,tri){if(!tri.length)return;const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(tri.flat(),3));q.computeVertexNormals();mesh(n,q,M);}
 for(const p of parts){const [X,Z]=p.tiles[p.tiles.length>>1],n=node(X+.5,Z+.5,p.label),we=p.tiles.length<2||p.tiles[0][1]===p.tiles[1][1];for(const [i,[x,z]]of p.tiles.entries()){const Y=H(x+.5,z+.5),h=p.gate?.18:.38+(x*3+z)%4*.16;mesh(n,new T.BoxGeometry(we?.98:.69,h,we?.69:.98),rock,x+.5,Y+h/2,z+.5);if(i===0||i===p.tiles.length-1){const ht=p.gate?1.04:.32;mesh(n,new T.BoxGeometry(.52,ht,.48),post,x+.5,Y+h+ht/2,z+.5);}}}
 // Pleurotoid fruiting bodies grow sideways from a ribbed dead bolus. Each
 // cap has an irregular scalloped skirt, a domed skin and deeply folded gills.
 function lung(x,z,s,lean,angle){const n=node(x,z),Y=H(x,z),ca=Math.cos(angle),sa=Math.sin(angle),to=(u,y,v)=>[x+ca*u-sa*v,Y+y,z+sa*u+ca*v],base=to(0,.02,0),joint=to(-.20*s,1.36*s,.12*s),top=to(lean*s,2.54*s,.16*s);shaft(n,stem,base,joint,.53*s,.38*s);shaft(n,stem,joint,top,.38*s,.26*s);
 const batches=new Map(),face=(M,...pts)=>{if(!batches.has(M))batches.set(M,[]);batches.get(M).push(...pts);},N=54;
 const pt=(i,r,y)=>{const t=i*2*Math.PI/N,sc=1+.09*Math.sin(3*t+.4)+.07*Math.sin(5*t-1.2)+.032*Math.cos(11*t),u=r*sc*Math.cos(t),v=r*sc*Math.sin(t);return to((lean+u*1.76+.24*r*r)*s,(2.54+y-.32*u+.65*v+.12*r*Math.sin(3*t))*s,(.16+v*1.22)*s);};
 for(let i=0;i<N;i++){const k=i+1;for(const [r1,y1,r2,y2,M]of [[0,.83,.48,.75,skin],[.48,.75,.84,.46,skin],[.84,.46,1,.14,bruise],[1,.14,1.02,.055,rim],[1.02,.055,1,-.035,rim]]){const A=pt(i,r1,y1),B=pt(k,r1,y1),C=pt(i,r2,y2),D=pt(k,r2,y2);face(M,A,C,D,A,D,B);}
 const v=i%2?.10:-.26,w=k%2?.10:-.26,A=pt(i,.13,-.15),B=pt(k,.13,-.15),C=pt(i,.67,v-.08),D=pt(k,.67,w-.08),E=pt(i,1,-.035),F=pt(k,1,-.035),M=i%2?gill:crease;face(M,A,B,D,A,D,C,C,D,F,C,F,E);}
 for(const [M,tri]of batches)solid(n,M,tri);for(let i=0;i<4;i++){const t=i*1.4;shaft(n,stem,to(.12*s,.91*s,0),to(Math.cos(t)*.78*s,.07,Math.sin(t)*.65*s),.22*s,.09*s);}}
 lung(149.2,180.45,2.05,.58,.13);lung(151.9,179.25,2.39,.58,-.53);lung(155.8,180.53,1.62,.55,.92);lung(146.66,182.2,1.30,.60,.79);lung(156.5,183.3,.89,.44,-.66);
 // Open breathing beds are cut into actual terrain. Organic banks fork around
 // the colony, thinning at each approach. No raised root crosses a wall deck.
 // Continuous loam and broken pale mycelium in the bottom of the gullies,
 // sampled on the physical heightfield; no striped outline at path forks.
 const n=node(163,190);n.userData.staticCut=true;const pts=[],cs=[];
 const soi=new T.Color(0x907753),moss=new T.Color(0x8f9167),fiber=new T.Color(0xb2ac86),tmp=new T.Color();
 const field=(x,z)=>{const d=Math.min(...traces.map(t=>dist(x,z,t))),w=1.31+.15*Math.sin(.58*x+.23*z)+.14*Math.cos(.35*z-.24*x);return (w-d)/w-.69*Math.max(0,Math.min(1,(x-186)/4.6));};
 const vert=(x,z)=>{const a=field(x,z),s=.5+.5*Math.cos(x*.77-z*.58+1.4*Math.sin(z*.57)),fr=.5+.5*Math.sin(x*2.38+z*2.12+1.2*Math.sin(z*1.61));tmp.copy(soi).lerp(moss,Math.min(1,(1-a)*.68+.32*s)).lerp(fiber,Math.pow(fr,12)*(.24+.26*s));const fade=Math.max(0,Math.min(1,(a+.19)/.51,(x-139)/3,(193-x)/3,(213-z)/1.6));return [[x,H(x,z)+.052,z],[tmp.r,tmp.g,tmp.b,fade]];};
 for(let z=175;z<213;z+=.46)for(let x=139;x<193;x+=.46){const v=[[x,z],[x+.46,z],[x+.46,z+.46],[x,z+.46]];for(const ids of [[0,3,2],[0,2,1]]){const t=ids.map(i=>v[i]);if(field(t.reduce((v,p)=>v+p[0],0)/3,t.reduce((v,p)=>v+p[1],0)/3)<-.18)continue;for(const xy of t){const [P,C]=vert(...xy);pts.push(...P);cs.push(...C);}}}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pts,3));G.setAttribute('color',new T.Float32BufferAttribute(cs,4));G.computeVertexNormals();mesh(n,G,new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 // The rims face the road only. They start as low broken retaining stones,
 // not tall impassable fencing; the real route, gate wings and mill stay free.
 const ironstone=mat(0x94795e),endstone=mat(0x796b58),baseSoil=mat(0x765b42),veinSoil=mat(0x907451),loam=mat(0x797857);
 for(const [j,t]of trays.entries()){const bed=node(t[0],t[1]);const tris=[[],[],[],[],[]],p=(u,v,h)=>{const [x,z]=tx(t,u,v);return[x,H(x,z)+h,z];};
 const N=29,P=(i,r,h)=>{const a=i/N*Math.PI*2,c=Math.cos(a),sn=Math.sin(a),u=Math.sign(c)*Math.pow(Math.abs(c),.84)*(1+.065*Math.sin(a*3+j)),v=sn<0?Math.max(-.71,sn*(1+.09*Math.sin(a*4+j))):sn*(1-.14*Math.cos(a*2+j))+.065*Math.sin(a*3+j);return p(r*u,r*v-.07*r*u*u,h);};
 for(let k=0;k<N;k++){const a=2*Math.PI*k/N,b=2*Math.PI*(k+1)/N;
 for(const [u,v,c]of [[0,.30,0],[.30,.64,0],[.64,.98,0]]){const A=P(k,u,.07),B=P(k+1,u,.07),C=P(k,v,.07),D=P(k+1,v,.07);tris[c].push(A,B,D,A,D,C);}
 if(Math.sin((a+b)/2)>-.23 && (k+j*3)%17!==0){const h=.24+.07*Math.sin(k*1.72+j),A=P(k,.91,h),B=P(k+.94,.91,h),C=P(k+.91,1.065,h-.03),D=P(k+.03,1.065,h-.03),E=P(k+.03,1.065,.03),F=P(k+.91,1.065,.03);tris[3].push(A,B,C,A,C,D);tris[4].push(D,C,F,D,F,E);}}
 // Broken furrows run lengthwise across each hand-cut tray, taper at
 // both ends, and leave the center bare where the mycelium died.
 for(let row=0;row<3;row++)for(let k=0;k<10;k++){if((k+row*3+j)%8===0)continue;const v=(row-1)*.29,lo=-.79+Math.abs(v)*.37,hi=.82-Math.abs(v)*.29,u=lo+(hi-lo)*k/10,U=lo+(hi-lo)*(k+.90)/10,jit=.065*Math.sin(k*.61+j+row),w=.045+.017*Math.cos(k+j);const A=p(u,v+jit,.085),B=p(U,v+jit+w*.3,.085),C=p(U,v+jit+w,.12),D=p(u,v+jit+w,.12);tris[1].push(A,B,C,A,C,D);}
 tris.forEach((tri,i)=>solid(bed,[baseSoil,veinSoil,loam,ironstone,endstone][i],tri));
 // Low shelves of pale seedlings break up the far side of the dark beds.
 for(let k=0;k<5;k++){const [x,z]=tx(t,-.68+k*.33,-.34+.21*Math.sin(1.8*k+j)),y=H(x,z),h=.23+.065*((j+k)%3);
 shaft(bed,stem,[x,y+.06,z],[x+.035,y+h,z],.058,.042);const q=mesh(bed,new T.SphereGeometry(1,8,4),k%2?gill:skin,x+.05,y+h,z);q.scale.set(.20+.06*Math.sin(k+j),.088,.16);}
 }
 // The disconnected copper intake still hangs on iron saddles under the caps.
 {const x=147.2,z=184.1,Y=H(x,z),n=node(x,z);for(let i=0;i<5;i++){const t=i*.42;shaft(n,i%2?post:rock,[x+t,Y+.85-.15*t,z],[x+t+.36,Y+.85-.15*t,z],.39+.06*(i%2));}shaft(n,post,[x,Y+.78,z],[x-.1,Y+1.74,z-.54],.33,.44);}
 {const n=node(186,186);for(const [x,z,s]of [[185.1,184.9,.51],[186.25,184.65,.72],[187.24,185.42,.44],[186.78,189.17,.55]]){const y=H(x,z);shaft(n,stem,[x,y,z],[x+.08,y+s,z],s*.15,s*.11);const cap=mesh(n,new T.SphereGeometry(1,9,5),skin,x+.14,y+s,z);cap.scale.set(s,.34*s,.76*s);const glowcap=mesh(n,new T.SphereGeometry(1,9,5),glow,x+.16,y+.89*s,z);glowcap.scale.set(s*.81,s*.16,s*.67);glowcap.userData.lit=true;}}
 }
 root.visible=show;if(!show)return;const wet=sitePlots.some(p=>p.sporeGarden&&p.tier&&!p.ruined);
 for(const n of root.children){const[x,z]=n.userData.at,p=n.userData.name&&sitePlots.find(p=>p.name===n.userData.name);n.userData.plotId=p?.id;n.visible=(!p?.tier||p.ruined)&&(n.userData.staticCut||vision.some(v=>Math.hypot(v.x-x,v.z-z)<v.radius));for(const b of n.children)if(b.userData.lit)b.visible=wet;}
}
