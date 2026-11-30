import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
import {TILE} from './config.js';
// Authored Iron Rain site, not an attributed CCD room. The last riggers
// unrolled the storm sails into stretchers; the warp remains on the crag.
export const loomStory='The last sailmakers cut their storm sails into stretchers. Their unbroken warp still hangs on the cliff loom; follow the dyers’ path to the abandoned madder yard.';
const key=xy=>xy.join(),gates=[null,[181,289],[150,299]];
const chains=[[[140,280],[151,280],[151,278],[153,278]],[[170,280],[175,280],[175,284],[181,284],[181,296],[177,296],[177,300],[172,300],[172,305],[169,305],[169,306]],[[146,299],[156,299]]];
const parts=[],all=new Set();
for(const [ci,corners]of chains.entries()){
 const L=[corners[0]];for(let j=1;j<corners.length;j++){let[x,z]=L.at(-1),[X,Z]=corners[j];while(x!==X||z!==Z){x+=Math.sign(X-x);z+=Math.sign(Z-z);L.push([x,z]);}}
 const door=gates[ci],gi=door?L.findIndex(p=>key(p)===key(door)):-1;for(let i=0;i<L.length;){const s=i,isGate=i===gi;i+=isGate?2:1;if(!isGate){const dx=L[i]?.[0]-L[s][0],dz=L[i]?.[1]-L[s][1];while(i<L.length&&i!==gi&&i-s<6&&L[i][0]-L[i-1][0]===dx&&L[i][1]-L[i-1][1]===dz)i++;}
 const tiles=L.slice(s,i);tiles.forEach(p=>all.add(key(p)));parts.push({tiles,gate:isGate?door:null,label:isGate?(ci===2?'Bolt Gate':'Dyers’ Gate'):(['Headwall','Dyers','Bolt'][ci])+' bay '+(parts.length+1),wardGate:door||gates[2],wardTiles:L.slice(Math.max(0,gi-5),Math.max(8,gi+8))});}
}
export function loomPlots(m,p){
 for(const [ax,az,X,Z]of [[166,284,173,286],[169,281,174,294],[172,303,151,294],[164,309,155,293]]){const t=p.find(t=>t.x===ax&&t.z===az&&t.kind==='tower');if(t)Object.assign(t,{x:X,z:Z,cx:X+1,cz:Z+1});}
 let id=1+Math.max(0,...p.map(t=>t.id));p.push({id:id++,kind:'mill',name:'Madder Retting Yard',x:185,z:295,cx:186,cz:296,size:2,loomYard:true,tier:0,paid:0,branch:null});
 const Q=[[163,292]],seen=new Set([key(Q[0])]);for(let i=0;i<Q.length;i++){const [x,z]=Q[i];for(const [dx,dz]of [[0,1],[0,-1],[-1,0],[1,0]]){const X=x+dx,Z=z+dz,k=key([X,Z]);if(Math.abs(X-162)>38||Math.abs(Z-297)>34||seen.has(k)||all.has(k)||!m.isWalkable(X,Z))continue;seen.add(k);Q.push([X,Z]);}}
 const busy=(X,Z)=>p.some(t=>!t.ruinSection&&X>=t.x&&X<t.x+t.size&&Z>=t.z&&Z<t.z+t.size);
 for(const a of parts){const [x,z]=a.gate||a.tiles[a.tiles.length>>1],wallWalk=[];if(!a.gate)for(const [X,Z]of a.tiles){const d=[[0,1],[0,-1],[1,0],[-1,0]].find(([dx,dz])=>seen.has(key([X+dx,Z+dz]))&&!busy(X+dx,Z+dz));if(d)wallWalk.push([X,Z,...d]);}
 p.push({id:id++,kind:'wall',role:'rampart',name:a.label,x,z,size:1,cx:x+.5,cz:z+.5,...a,arch:a.gate?a.tiles:[],anchor:[x,z],wallWalk,ruinSection:true,clickRebuild:true,tier:0,paid:0,branch:null});}
 return p;
}
const lane=[[151,300],[151.5,296.8],[155.3,293],[161.7,292.1],[165.2,294],[170.6,292.5],[175.4,289.4],[181.5,290.4],[185.9,296.5]];
function trace(x,z){let r=99;for(let i=1;i<lane.length;i++){const [a,b]=lane[i-1],[c,d]=lane[i],v=Math.min(1,Math.max(0,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)));r=Math.min(r,Math.hypot(x-a-v*(c-a),z-b-v*(d-b)));}return r;}
const yards=[[160.8,288.15,3.75,1.72],[165.2,291.3,2.2,1.24],[172.5,291.6,2.75,1.42]];
export function gradeLoom(m){if(m.size!==384)return;m.loomField=new Uint8Array(m.size*m.size);m.loomWear=new Uint8Array(m.size*m.size);
 for(let z=271;z<=314;z++)for(let x=136;x<=192;x++){const i=m.idx(x,z),t=m.tiles[i];if(t===TILE.WATER)continue;
 const fade=Math.max(0,Math.min(1,(x-136)/6,(192-x)/6,(z-271)/5,(314-z)/5)),d=trace(x+.5,z+.5);
 const shoulder=2.6*Math.exp(-((x-153)**2/72+(z-295)**2/33))+2.5*Math.exp(-((x-174)**2/77+(z-286)**2/75));
 let cut=0;for(const [X,Z,A,B]of yards){const r=((x-X)/A)**2+((z-Z)/B)**2;cut+=1.4*Math.exp(-r*.7);}
 m.ledgeH[i]+=fade*(.85+shoulder-cut-1.24*Math.exp(-d*d/3));
 if(t===TILE.FOREST&&x>=155&&x<=168&&z>=299&&z<=308){m.tiles[i]=TILE.MOUNTAIN;m.ledgeH[i]+=fade*1.42;}
 m.loomField[i]=Math.round(255*fade);m.loomWear[i]=Math.round(255*fade*Math.exp(-d*d/3.2)*(.86+.14*Math.sin(.4*x+.25*z)));}
}
// Place broad upright shoes and raking supports on the natural rock,
 // not on a nearby traversable apron. Check a complete pad at the chosen center.
export function loomShoe(m,x,z,r=.67){
 const fits=(a,b)=>{for(let X=Math.floor(a-r);X<=Math.floor(a+r);X++)for(let Z=Math.floor(b-r);Z<=Math.floor(b+r);Z++)if(m.isWalkable(X,Z))return false;return true;};
 if(fits(x,z))return [x,z];let best=null,bd=Infinity;
 for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){const a=x+i*.25,b=z+j*.25,d=i*i+j*j;if(d<bd&&fits(a,b)){best=[a,b];bd=d;}}
 if(!best)throw Error('P17 loom support lacks a solid seat');return best;
}
export function syncLoom(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'P17');const g=a.game;if(!a.terrain||!g.mourningLoom)return;let root=a.terrain.userData.mourningLoom,show=landmarkInSight(a.map,'P17',vision);if(!show&&!root)return;
 if(!root){root=new T.Group();a.terrain.userData.mourningLoom=root;a.terrain.add(root);const m=a.map,H=(x,z)=>m.groundY(x,z);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.91,side:T.DoubleSide}),stone=mat(0x716f6b),coping=mat(0xaa9981),wood=mat(0x745744),iron=mat(0x4d5054),brass=mat(0xba9466),rope=mat(0xb8a784),bone=mat(0xcbbe9e),blue=mat(0x596687),madder=mat(0x9c5355),moss=mat(0x60716b),ash=mat(0x9a8d7d);
 function node(x,z,name){const n=new T.Group();n.userData.at=[x,z];n.userData.name=name;root.add(n);return n;}
 function mesh(n,geo,M,x,y,z){const b=new T.Mesh(geo,M);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;n.add(b);return b;}
 function box(n,M,x,y,z,w,h,d){return mesh(n,new T.BoxGeometry(w,h,d),M,x,y,z);}
 function beam(n,M,A,B,w,h=w){const u=new T.Vector3(...A),v=new T.Vector3(...B),d=v.clone().sub(u),p=u.clone().lerp(v,.5);const b=box(n,M,p.x,p.y,p.z,w,h,d.length());b.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());return b;}
 function canvas(n,x,y,z,w,h,M,turn,style=0){const vs=[],ix=[],A=7,B=4;for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const u=i/A,v=j/B,curl=(.14+.75*v)*Math.sin(u*4.4+style*1.3)+.16*Math.sin(j*.8),xx=(u-.5)*w;
 const hem=.37*Math.sin(i*1.02)+.17*Math.cos(i*2.1)+((i+style)%6===0?.7:0);
 vs.push(x+xx*Math.cos(turn)+curl*Math.sin(turn),y-h*v+v**3*hem,z-xx*Math.sin(turn)+curl*Math.cos(turn));
 if(i<A&&j<B){const q=j*(A+1)+i;ix.push(q,q+1,q+A+1,q+1,q+A+2,q+A+1);}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setIndex(ix);geo.computeVertexNormals();const b=new T.Mesh(geo,M);n.add(b);b.receiveShadow=true;b.castShadow=true;}
 for(const p of parts){const [X,Z]=p.tiles[p.tiles.length>>1],n=node(X+.5,Z+.5,p.label),we=p.tiles.length<2||p.tiles[0][1]===p.tiles[1][1];for(const [i,[x,z]]of p.tiles.entries()){const Y=H(x+.5,z+.5),h=p.gate?.18:.39+(x*3+z)%5*.13;box(n,stone,x+.5,Y+h/2,z+.5,we?.97:.73,h,we?.73:.97);
 if(i===0||i===p.tiles.length-1){const ht=p.gate?.98:.45;const b=box(n,p.gate?madder:coping,x+.5,Y+h+ht/2,z+.5,.52,ht,.54);b.rotation.y=(i%3)*.11;}}}
 // The summit treadle loom is not a gateway. The rear raked pair brace
 // the two tall, splayed uprights; the heddle, shuttle and warp hang between.
 const X=160.1,Z=302.85,Y=H(X,Z),turn=-.42,n=node(X,Z),P=(u,v,w)=>[X+u*Math.cos(turn)+w*Math.sin(turn),Y+v,Z-u*Math.sin(turn)+w*Math.cos(turn)];
 for(const side of [-1,1]){const p=P(side*3.55,0,-.85),q=P(side*3.32,8.5,0),seat=loomShoe(m,p[0],p[2]),f=H(...seat);box(n,stone,seat[0],f+.43,seat[1],1.28,.92,1.35);beam(n,wood,[seat[0],f+.39,seat[1]],q,.54,.70);
 const v=P(side*3.35,0,2.47),toe=loomShoe(m,v[0],v[2],.33);beam(n,wood,[toe[0],H(...toe),toe[1]],P(side*3.32,6.75,.04),.41,.5);for(const h of [2.6,5.9,7.85]){const p=P(side*3.35,h,0);box(n,iron,...p,.65,.23,.88);}}
 beam(n,wood,P(-3.93,8.1,0),P(3.96,8.1,0),.72,.59);beam(n,brass,P(-3.60,7.56,-.13),P(3.40,7.56,-.13),.29);beam(n,iron,P(-3.05,1.01,1.22),P(3.29,1.01,1.22),.6,.71);
 for(let i=0;i<14;i++){const u=-2.89+i*.44;beam(n,rope,P(u,7.56,-.16),P(u+.12,1.12,1.32),.047);}
 for(const [u,w,h,M,st]of [[-2.1,1.65,5.22,blue,2],[.03,2.3,4.7,bone,1],[2.11,1.1,2.9,madder,0]]){const p=P(u,7.5,-.47);canvas(n,...p,w,h,M,turn,st);}
 // A row of broken heddle eyes and a loose madder wrapping distinguish the
 // machine from a gallows or hanging banner, even across the court.
 for(let i=0;i<8;i++){const u=-2.71+i*.77;const loop=mesh(n,new T.TorusGeometry(.22,.045,4,8),brass,...P(u,3.85,-.54));loop.rotation.y=turn;}
 for(const [u,y]of [[-3.37,6.45],[3.35,6.75],[-3.44,3.3]]){const p=P(u,y,-.03);const wrap=box(n,madder,...p,.72,.38,.82);wrap.rotation.y=turn;}
 beam(n,wood,P(-3.4,3.51,-.56),P(3.55,3.85,-.49),.29,.37);beam(n,iron,P(-2.75,1.21,.99),P(2.44,.72,2.32),.25,.38);
 for(const side of [-1,1]){const p=P(side*3.68,1.94,1.16);const drum=mesh(n,new T.CylinderGeometry(.84,.84,.55,10),wood,...p);drum.rotation.z=Math.PI/2;drum.rotation.y=turn;for(let j=0;j<3;j++){const q=P(side*(3.45+.17*j),1.94,1.16),b=mesh(n,new T.TorusGeometry(.84,.065,6,10),rope,...q);b.rotation.y=Math.PI/2+turn;}}
 // Oval settling pans follow the contour rather than a rectangular farm grid.
 // Each has a broken hoop of stones, stained mud, and a clear binding apron.
 for(const [j,[x,z,rx,rz]] of yards.entries()){const v=node(x,z),theta=-.29+j*.13,pts=[],faces=[],colors=[],N=28;
 const pt=(u,w)=>[x+u*Math.cos(theta)+w*Math.sin(theta),z-u*Math.sin(theta)+w*Math.cos(theta)];
 for(let k=0;k<=4;k++)for(let i=0;i<N;i++){const ang=i*2*Math.PI/N,r=[.012,.32,.64,.9,1][k]*(1+.18*Math.sin(ang*3+.7*j)+.07*Math.cos(ang*5-j));const [A,B]=pt(rx*r*Math.cos(ang),rz*r*Math.sin(ang));pts.push(A,H(A,B)+.045,B);
 const shades=[[0x454958,0x53576a,0x646879,0x847c79,0x9b8e77],[0x584642,0x6e504c,0x855d54,0x968374,0xab997f],[0x485353,0x5c6664,0x717d73,0x8b8d7d,0x9e987f]];
 const c=new T.Color(shades[j][k]);c.multiplyScalar(1+.07*Math.sin(i*1.55+k*1.24));colors.push(c.r,c.g,c.b);
 if(k){const a=k*N+i,b=k*N+(i+1)%N;faces.push(a,b,a-N,b,b-N,a-N);}
 if(k===4&&i%9!==0&&i%9!==1){const [c,d]=pt(rx*r*Math.cos(ang+.24),rz*r*Math.sin(ang+.24));beam(v,i%3?stone:coping,[A,H(A,B)+.22,B],[c,H(c,d)+.22,d],.34,.43);}}
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pts,3));geom.setIndex(faces);geom.computeVertexNormals();geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));const b=new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));v.add(b);b.receiveShadow=true;
 // Fallen agitator blades, the mineral crust and a worn gangplank clarify
 // their scale as working pits, not decoratively colored circles.
 for(let d=0;d<5;d++){const [A,B]=pt((d-2)*.46,-rz*1.18);const o=box(v,d%2?wood:ash,A,H(A,B)+.16,B,.36,.2,1.18);o.rotation.y=theta+.08*Math.sin(d);}
 const [A,B]=pt(-rx*.52,rz*.5),[C,D]=pt(rx*.39,rz*.14);beam(v,wood,[A,H(A,B)+.18,B],[C,H(C,D)+.28,D],.15);const bld=box(v,wood,C,H(C,D)+.28,D,.78,.11,.31);bld.rotation.y=theta;
 for(let d=0;d<7;d++){const t=d*.93+.1*j,[A,B]=pt(rx*.72*Math.cos(t),rz*.70*Math.sin(t));const ro=mesh(v,new T.DodecahedronGeometry(.18+(d%3)*.1,0),d%2?ash:coping,A,H(A,B)+.06,B);ro.scale.set(1.55,.42,.86);}
 // Two of the vats retain their hand-cranked drain box, the third a snapped
 // stump. Broken boards stay below standing height in the playable yard.
 const [ax,az]=pt(rx*1.03,.14);const h=H(ax,az);for(const d of [-1,1])box(v,stone,ax+d*.33,h+.48,az,.32,.94,.64);if(j!==2){const wh=mesh(v,new T.CylinderGeometry(.35,.35,.31,8),wood,ax,h+.85,az);wh.rotation.z=Math.PI/2;beam(v,iron,[ax-.56,h+.87,az],[ax+.57,h+.87,az],.10);}
 }
 // A winding low rack on the back wall warms the last patches in daylight.
 for(const [j,[x,z]]of [[0,[154.1,277.7]],[1,[157.0,278.0]],[2,[159.7,277.5]]]){const v=node(x,z),y=H(x,z);for(const dx of [-1.1,1.1])beam(v,wood,[x+dx,y-.1,z],[x+dx,y+1.78,z],.16);beam(v,rope,[x-1.1,y+1.59,z],[x+1.1,y+1.59,z],.08);canvas(v,x,y+1.54,z,.97,1.01,j%2?madder:bone,-.08,j);}
 // The outer bank is an old bleacher's terrace: short retaining toes and
 // grass shelves on the contours, not an extra perimeter for units to shoot.
 for(let i=0;i<14;i++){const t=-.25+i*.13,u=t+.10, x=170.6+5.4*Math.cos(t),z=287.5+2.4*Math.sin(t),X=170.6+5.4*Math.cos(u),Z=287.5+2.4*Math.sin(u);
 if(x>173.4&&z<288.5||i===6||i===9)continue;const a=node(x,z);beam(a,stone,[x,H(x,z)+.15,z],[X,H(X,Z)+.18,Z],.38,.36);}
 // Small piles of folded stretcher fabric beneath the rock loom.
 for(let j=0;j<3;j++){const [x,_,z]=P(-2.5+j*1.28,0,1.84);const n=node(x,z),h=H(x,z);for(let k=0;k<3-j%2;k++){const b=box(n,k%2?bone:blue,x+.1*k,h+.15+k*.19,z,.98,.19,.57);b.rotation.y=turn+.09*k;}}
 const yard=node(186.5,298.3),y=H(186.5,298.3);for(let j=0;j<3;j++){const xx=185.4+j*.65;beam(yard,wood,[xx,y+.15,297.9],[xx+.15,y+.19,299.7],.18);const bundle=box(yard,j%2?madder:bone,xx,y+.38,298.8,.43,.37,1.22);bundle.userData.paid=true;}
 }
 root.visible=show;if(!show)return;const wet=sitePlots.some(p=>p.loomYard&&p.tier&&!p.ruined);
 for(const n of root.children){const [x,z]=n.userData.at,p=n.userData.name&&sitePlots.find(p=>p.name===n.userData.name);n.userData.plotId=p?.id;n.visible=(!p?.tier||p.ruined)&&vision.some(v=>Math.hypot(v.x-x,v.z-z)<v.radius);for(const c of n.children)if(c.userData.paid)c.visible=wet;}
}
