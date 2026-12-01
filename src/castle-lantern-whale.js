import {TILE} from './config.js';
// New Iron Rain fiction, not a claim about the source CCD site.
export const whaleStory='The whale died before the first settlers came. In the winter blackout its keepers hung lamps from the ribs to guide the final convoy. The last ambergrit lies outside the eastern gate.';
const key=xy=>xy.join(),gates=[null,[303,298],[269,301],null];
const chains=[[[268,296],[268,288],[273,288],[273,282],[280,282],[280,281],[286,281]],[[288,281],[295,281],[295,284],[300,284],[300,290],[303,290],[303,303],[301,303],[301,309],[298,309]],[[269,299],[269,304],[271,304],[271,313]],[[291,320],[292,320],[292,317],[294,317],[294,314]]];
const parts=[],all=new Set();
for(const [ci,corners]of chains.entries()){
 const L=[corners[0]];for(let j=1;j<corners.length;j++){let[x,z]=L.at(-1),[X,Z]=corners[j];while(x!==X||z!==Z){x+=Math.sign(X-x);z+=Math.sign(Z-z);L.push([x,z]);}}
 const door=gates[ci],gi=door?L.findIndex(p=>key(p)===key(door)):-1;for(let i=0;i<L.length;){const s=i,isGate=i===gi;i+=isGate?2:1;if(!isGate){const dx=L[i]?.[0]-L[s][0],dz=L[i]?.[1]-L[s][1];while(i<L.length&&i!==gi&&i-s<6&&L[i][0]-L[i-1][0]===dx&&L[i][1]-L[i-1][1]===dz)i++;}
 const tiles=L.slice(s,i);tiles.forEach(p=>all.add(key(p)));parts.push({tiles,gate:isGate?door:null,label:isGate?(ci===2?'Whalefall Gate':'Amber Gate'):(['Sounding','Amber','Whalefall','Nightwatch'][ci])+' bay '+(parts.length+1),wardGate:door||gates[2],wardTiles:L.slice(Math.max(0,gi-5),Math.max(8,gi+8))});}
}
export function whalePlots(m,p){
 for(const [ax,az,X,Z]of [[292,289,274,298],[296,307,273,303]]){const t=p.find(t=>t.x===ax&&t.z===az&&t.kind==='tower');if(t)Object.assign(t,{x:X,z:Z,cx:X+1,cz:Z+1});}
 let id=1+Math.max(0,...p.map(t=>t.id));p.push({id:id++,kind:'mine',name:'Ambergrit Dig',x:309,z:303,cx:310,cz:304,size:2,whaleDig:true,tier:0,paid:0,branch:null});
 const Q=[[282,297]],seen=new Set([key(Q[0])]);for(let i=0;i<Q.length;i++){const [x,z]=Q[i];for(const [dx,dz]of [[0,1],[0,-1],[-1,0],[1,0]]){const X=x+dx,Z=z+dz,k=key([X,Z]);if(Math.abs(X-286)>38||Math.abs(Z-301)>34||seen.has(k)||all.has(k)||!m.isWalkable(X,Z))continue;seen.add(k);Q.push([X,Z]);}}
 const busy=(X,Z)=>p.some(t=>!t.ruinSection&&X>=t.x&&X<t.x+t.size&&Z>=t.z&&Z<t.z+t.size);
 for(const a of parts){const [x,z]=a.gate||a.tiles[a.tiles.length>>1],wallWalk=[];if(!a.gate)for(const [X,Z]of a.tiles){const d=[[0,1],[0,-1],[1,0],[-1,0]].find(([dx,dz])=>seen.has(key([X+dx,Z+dz]))&&!busy(X+dx,Z+dz));if(d)wallWalk.push([X,Z,...d]);}
 p.push({id:id++,kind:'wall',role:'rampart',name:a.label,x,z,size:1,cx:x+.5,cz:z+.5,...a,arch:a.gate?a.tiles:[],anchor:[x,z],wallWalk,ruinSection:true,clickRebuild:true,tier:0,paid:0,branch:null});}
 return p;
}
const drainage=[[260.6,285.4],[263.1,287.6],[267.8,292.5],[271.4,296.9],[273.4,300.6],[279.9,302.8],[286,302.33],[291.3,300],[298.5,298.8],[303.6,299.1],[309.8,303.8]];
function trace(x,z){let r=99,along=0;for(let i=1;i<drainage.length;i++){const [a,b]=drainage[i-1],[c,d]=drainage[i],v=Math.min(1,Math.max(0,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2))),dd=Math.hypot(x-a-v*(c-a),z-b-v*(d-b));if(dd<r){r=dd;along=i+v;}}return {r,along};}
// Quarry surveyed from west to east in world coordinates. The excavators
// benched the north face, carted on the flat chalk floor and dumped the
// overburden in a separate, broader south ridge. The gate lands on the floor.
const works=[[274.0,300.85,1.65],[277.2,302.1,2.05],[280.6,302.95,2.65],[285.6,302.65,3.05],[290.7,300.65,3.40],[294.5,298.55,3.00],[298.7,298.1,2.58],[303.35,299.2,1.80],[306.2,300.74,2.18],[309.8,303.70,2.61],[314.1,304.66,1.72]];
const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x);};
function cutAt(x){
 let j=1;while(j<works.length-1&&x>works[j][0])j++;const A=works[j-1],B=works[j],P=works[Math.max(0,j-2)],Q=works[Math.min(works.length-1,j+1)],d=B[0]-A[0],t=sat((x-A[0])/d);
 // Cubic Hermite interpolation preserves the turning radii, unlike mitered
 // offsets on the tight eastern bend.
 const calc=k=>(2*t*t*t-3*t*t+1)*A[k]+(t*t*t-2*t*t+t)*d*(B[k]-P[k])/(B[0]-P[0])+(-2*t*t*t+3*t*t)*B[k]+(t*t*t-t*t)*d*(Q[k]-A[k])/(Q[0]-A[0]);
 return {z:calc(1),w:calc(2),fade:smooth((x-274.0)/7.6)*smooth((314.1-x)/3.2)};
}
// Re-entrant bays left by three separate quarry cuts. Their brow should not
// read as two parallel rows of stones. Preserve a green tongue above the east run.
const northOffset=x=>.52*Math.sin(x*.68)+.32*Math.sin(x*1.05+.2)+1.17*Math.exp(-(((x-292.2)/2.3)**2))-.64*Math.exp(-(((x-300.3)/1.9)**2));
function excavation(x,z){const c=cutAt(x),s=z-c.z,noise=northOffset(x);
 // Smooth steps except at the two short daylighting benches on the north face.
 const upper=smooth((-s-c.w-.35-noise)/3.35),lip=Math.exp(-(((-s-c.w-3.72-noise)/1.55)**2));
 const crest=c.w+3.45+noise+.55*Math.sin(x*.30),spoil=Math.exp(-(((s-crest)/(2.27+.36*Math.cos(x*.41)))**2));
 const shoulder=[.66,1.03,.85][Math.floor(x/6)%3],open=smooth((c.w+1.32-Math.abs(s))/1.6);
 const blend=smooth((11.2-Math.abs(s))/3.5);return {height:c.fade*blend*(3.12*upper+1.73*lip+3.65*spoil*shoulder-.40*open),stone:c.fade*blend*(.51*upper+.68*lip),south:c.fade*spoil,open:c.fade*open,crest,...c};}
export function gradeWhale(m){if(m.size!==384)return;m.whaleField=new Uint8Array(m.size*m.size);m.whaleDust=new Uint8Array(m.size*m.size);
 for(let z=270;z<=324;z++)for(let x=251;x<=318;x++){const i=m.idx(x,z),tile=m.tiles[i];if(tile===TILE.WATER)continue;
 // Let the original southeast ridge keep its forest, pigment and
 // elevation. Blend toward the Whale only on its own side of the watershed.
 const district=smooth((Math.hypot(x-247,z-279)-Math.hypot(x-286,z-301)-1)/8);
 if(!district)continue;
 const f=district*Math.max(0,Math.min(1,(x-251)/6,(318-x)/7,(z-270)/6,(324-z)/5)),{r,along}=trace(x+.5,z+.5);
 const bank=3.25*Math.exp(-((x-273)**2/61+(z-296)**2/91))+3.3*Math.exp(-((x-298)**2/79+(z-296.2)**2/90));
 // Chalk is lifted around the buried torso. The later workings follow the
 // same stratum downhill; they are depressions and terraces, not a road stripe.
 const seam=(along<5?2.72:1.15)*Math.exp(-(((r-3.4)/1.9)**2)),dig=(along<5?1.15:2.78)*Math.exp(-((r/2.55)**2));
 const cut=excavation(x+.5,z+.5);m.ledgeH[i]+=f*(2.52+bank+seam-dig+cut.height);
 if(tile===TILE.FOREST&&(x>=269&&x<=273&&z>=296&&z<=298)){m.tiles[i]=TILE.MOUNTAIN;m.ledgeH[i]+=1.55*f;}
 m.whaleField[i]=Math.floor(f*255);m.whaleDust[i]=Math.round(255*f*Math.min(1,Math.max(cut.stone*.85,cut.south*.87,cut.open*.91,Math.exp(-((r/(along<5?2.72:1.94))**2))*(.81+.19*Math.sin(x*.59+z*.33)))));}
}
export function syncWhale(a,T,vision){const g=a.game;if(!a.terrain||!g.lanternWhale)return;let root=a.terrain.userData.lanternWhale;const owner=g.phase!=='found'&&a.map.sites[g.site]?.referenceId==='P19',near=vision.some(v=>Math.hypot(v.x-286,v.z-301)<v.radius+38);if(!root&&!near&&!owner)return;
 if(!root){root=new T.Group();a.terrain.userData.lanternWhale=root;a.terrain.add(root);const m=a.map,H=(x,z)=>m.groundY(x,z);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.91,side:T.DoubleSide}),rock=mat(0x64686a),shale=mat(0x79817e),chalk=mat(0xc6bca1),ivory=mat(0xd7c9a5),old=mat(0xa39476),iron=mat(0x4f5051),copper=mat(0x86674c),amber=mat(0xc48a40),dark=mat(0x45483e),lamp=new T.MeshStandardMaterial({color:0xf8bc5d,emissive:0xe99b38,emissiveIntensity:1.25,roughness:.45});
 function node(x,z,name){const n=new T.Group();n.userData.at=[x,z];n.userData.name=name;root.add(n);return n;}
 function mesh(n,geo,M,x,y,z){const b=new T.Mesh(geo,M);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;n.add(b);return b;}
 function box(n,M,x,y,z,w,h,d){return mesh(n,new T.BoxGeometry(w,h,d),M,x,y,z);}
 function shaft(n,M,A,B,ra,rb=ra,faces=7){const u=new T.Vector3(...A),v=new T.Vector3(...B),d=v.clone().sub(u),p=u.clone().lerp(v,.5);const b=mesh(n,new T.CylinderGeometry(rb,ra,d.length(),faces),M,p.x,p.y,p.z);b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return b;}
 function lump(n,M,x,y,z,sx,sy,sz,t=0){const q=mesh(n,new T.IcosahedronGeometry(1,1),M,x,y,z);q.scale.set(sx,sy,sz);q.rotation.y=t;return q;}
 function bulb(n,x,y,z,sz=.36){shaft(n,iron,[x,y+.22,z],[x,y+.93,z],.046);shaft(n,copper,[x,y+.19,z],[x,y+.32,z],sz*.87,sz*1.27);for(const side of [-1,1])shaft(n,iron,[x+side*sz*.60,y-.24,z],[x+side*sz*.67,y+.20,z],.044);const wick=lump(n,dark,x,y-.04,z,sz*.18,.18,sz*.18);const b=shaft(n,lamp,[x,y-.14,z],[x,y+.15,z],sz*.54,sz*.61);b.userData.lit=true;shaft(n,iron,[x,y-.31,z],[x,y-.18,z],sz*.46,sz*.78);}
 for(const p of parts){const [X,Z]=p.tiles[p.tiles.length>>1],n=node(X+.5,Z+.5,p.label),we=p.tiles.length<2||p.tiles[0][1]===p.tiles[1][1];for(const [i,[x,z]]of p.tiles.entries()){const Y=H(x+.5,z+.5),h=p.gate?.19:.40+(x*3+z)%4*.15;box(n,rock,x+.5,Y+h/2,z+.5,we?.97:.71,h,we?.71:.97);
 if(i===0||i===p.tiles.length-1){const ht=p.gate?1.03:.31;const b=box(n,p.gate?amber:old,x+.5,Y+h+ht/2,z+.5,.53,ht,.54);b.rotation.y=(i%3)*.10;}}}
 // Two fossil outcrops separated by an eroded walking saddle. Low buried
 // centra trace its course; high crescent ribs all root in actual solid rock.
 const dir=[.705,.709],side=[.709,-.705],head=[272.87,298.17];
 const P=(x,z,u,v,y)=>[x+u*dir[0]+v*side[0],y,z+u*dir[1]+v*side[1]];
 // Five compressed pairs belong to the P19 chalk outcrop. The earlier
 // long tail was fifteen tiles nearer the southeast hall than the Whale;
 // those huge ribs invaded a different founding site. No new cliff tiles.
 const centers=[[269.15,296.35],[270.03,296.66],[270.87,297.08],[271.79,297.51],[272.63,298.06]];
 for(const [j,[x,z]]of centers.entries()){
 const n=node(x,z),blocked=!m.isWalkable(x|0,z|0),y=H(x,z),r=.61+.26*Math.sin(j*.34);
 n.userData.fossil="rib";const shell=lump(n,j%3?chalk:old,x,y+(blocked?.47:.105),z,r*1.24,blocked?.75:.29,r*.99,.71);
 if(!blocked){const rim=mesh(n,new T.TorusGeometry(r*.79,.147,6,11,Math.PI*1.47),chalk,x,y+.16,z);
 rim.rotation.set(.04,-.66,.31);rim.scale.y=.48;const X=x-.70,Z=z+.64;shaft(n,old,[x,y+.10,z],[X,H(X,Z)+.28,Z],.31,.09);}
 if(!blocked){for(let q=0;q<3;q++){const X=x+(q-1)*.59,Z=z+.37*q;const b=lump(n,old,X,H(X,Z)+.035,Z,.43,.09,.31,.72);b.rotation.z=.11;}continue;}
 const span=1.35+1.30*Math.sin(Math.PI*(j+.7)/5.5),ht=3.7+2.6*Math.sin(Math.PI*(j+.7)/5.5);
 for(const sg of [-1,1]){const broken=(j===1&&sg===1)||(j===4&&sg===-1),curve=[[0,.27,0],[-.18,.43,span*.38],[-.28,ht*.26,span*.81],[-.16,ht*.52,span], [.18,ht*.77,span*.94],[.56,ht*.93,span*.65],[1.02,ht,span*.32]];
 let before=P(x,z,curve[0][0],sg*curve[0][2],y+curve[0][1]);for(let i=1;i<curve.length-(broken?3:0);i++){const[u,h,v]=curve[i],a=P(x,z,u,sg*v,y+h),rs=[.52,.55,.50,.40,.30,.20,.051];
 shaft(n,i===3&&j%3===1?old:ivory,before,a,rs[i-1],rs[i],8);if(i<5)lump(n,ivory,...a,rs[i]*1.01,rs[i]*.96,rs[i]*1.01);before=a;}
 if((j===1||j===3)&&sg===1){const a=P(x,z,.17,span*.94,y+ht*.77);bulb(n,a[0],a[1]-.93,a[2],.60);}
 }}
 // Elongated cranium: the arched eye socket is truly open between the brow,
 // cheek and paired lower jaws. The snout ends in two tapered premaxillae.
 const [X,Z]=head,n=node(X,Z),Y=H(X,Z),A=(u,v,h)=>P(X,Z,u,v,Y+h);
 n.userData.fossil="skull";lump(n,chalk,...A(.3,0,.68),1.54,1.04,1.72,-.73);
 for(const sg of [-1,1]){const brow=[A(-.4,sg*1.08,.98),A(.4,sg*1.54,2.02),A(1.46,sg*1.57,2.40),A(2.16,sg*1.18,1.73),A(3.51,sg*.69,1.12),A(4.85,sg*.36,.78)];
 for(let i=1;i<brow.length;i++)shaft(n,ivory,brow[i-1],brow[i],.49-(i-1)*.068,.47-i*.065);
 const jaw=[A(0,sg*1.25,.72),A(.78,sg*1.73,.33),A(1.83,sg*1.60,.23),A(3.29,sg*1.02,.42),A(4.67,sg*.45,.54)];for(let i=1;i<jaw.length;i++)shaft(n,chalk,jaw[i-1],jaw[i],.35-i*.038,.38-i*.055);
 shaft(n,old,A(1.66,sg*1.61,.35),A(2.18,sg*1.13,1.68),.17,.31);for(let i=0;i<5;i++){const u=2.08+i*.44,v=sg*(1.18-i*.13);shaft(n,chalk,A(u,v,1.42-i*.095),A(u+.05,v,1.01-i*.069),.095,.035);}
 }
 // Split skull roof: two faceted plates dive to a narrow beak above the
 // lower jaw. The negative spaces either side are the eye sockets, not an
 // opaque ball with black dots. A fossil flipper fans out under its neck.
 for(const sg of [-1,1]){const verts=[],indices=[];const rows=[[-.48,1.0,1.22,1.56],[.34,1.26,2.09,1.72],[1.29,1.24,2.43,2.02],[2.11,1.03,2.01,1.53],[3.36,.71,1.46,1.04],[4.77,.30,.96,.72]];
 for(const[u,w,h,edge]of rows){verts.push(...A(u,sg*.095,h),...A(u,sg*w*.58,h+.17),...A(u,sg*w,edge));}
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<2;j++){const q=3*i+j;indices.push(q,q+3,q+1,q+3,q+4,q+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();const roof=new T.Mesh(geo,sg>0?chalk:ivory);n.add(roof);roof.castShadow=true;roof.receiveShadow=true;}
 const palmX=267.7,palmZ=295.6,fl=node(palmX,palmZ);for(let q=0;q<4;q++){let x=palmX,z=palmZ;for(let b=0;b<4;b++){const X=x-.46-.11*q,Z=z+.31+.16*q;
 shaft(fl,b%2?old:chalk,[x,H(x,z)+.14,z],[X,H(X,Z)+.14,Z],.22-b*.033,.19-b*.03);lump(fl,chalk,X,H(X,Z)+.09,Z,.21-b*.023,.105,.16-b*.02);x=X;z=Z;}}
 // Debris below the skull: a wedge of weathered chalk talus, with scattered
 // amber grains showing the reason the miners kept the outside dig open.
 for(let i=0;i<33;i++){const t=i*.56,r=.60+(i%8)*.28,x=273.8+Math.cos(t)*r,z=297.4+Math.sin(t)*r;const n=node(x,z);const b=lump(n,i%8===0?amber:i%4?chalk:shale,x,H(x,z)+.045,z,.25+(i%4)*.08,.09+(i%3)*.035,.14+(i%3)*.1);b.rotation.y=t;}
 // Exposed rock, quarry floor and overburden are a ground skin, not a
 // painted road. Sample actual terrain height at half-tile resolution. Small
 // x-chunks preserve scouting visibility. The irregular fringe fades to turf.
 const quarryMat=new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:1,polygonOffset:true,polygonOffsetFactor:-3});
 function surf(t,colors,x,z){t=Math.max(0,Math.min(colors.length-1.001,t));const k=t|0,c=new T.Color(colors[k]).lerp(new T.Color(colors[k+1]),t-k);return c.multiplyScalar(.93+.075*Math.sin(x*1.7+z*1.1)+.04*Math.sin(x*2.73-z*1.9));}
 for(let start=276;start<314;start+=3){const n=node(start+1.5,cutAt(start+1.5).z);n.userData.staticCut=true;const verts=[],rgba=[],indices=[],NR=34,NX=6;
 for(let i=0;i<=NX;i++){const x=start+i*.50,c=cutAt(x),noise=northOffset(x);
 const sec=[[-c.w-8.0-noise*.7,0],[-c.w-5.0-noise,1],[-c.w-3.8-noise,2],[-c.w-3.15-noise,3],[-c.w-2.1-noise,4],[-c.w-.65,5],[-c.w+.38,6],[.25,7],[c.w-.32,8],[c.w+.85,9],[c.w+1.9,10],[c.w+3.4+noise,11],[c.w+5.0+noise*1.2,12],[c.w+7.0+noise,13]];
 const colors=[0x839070,0xacaa88,0xa69a7d,0x465a64,0x738587,0x989385,0xa9a18c,0x897963,0x9f8d75,0x817462,0x9c8768,0xab9878,0x9d906c,0x96966e];
 for(let j=0;j<=NR;j++){const ss=13*j/NR,k=Math.min(12,Math.floor(ss)),tt=ss-k,off=sec[k][0]+(sec[k+1][0]-sec[k][0])*tt,z=c.z+off;
 const fringe=smooth(Math.min(ss/2.4,(13-ss)/1.83)),alpha=fringe*c.fade,cc=surf(ss,colors,x,z);
 if(ss>5&&ss<9){const chalkSplay=.28+.23*Math.sin(x*.59+off*.36)+.17*Math.sin(x*1.24-off*.76);cc.lerp(new T.Color(0xb5ad94),Math.max(0,chalkSplay)*.53);}

 verts.push(x,H(x,z)+.064,z);rgba.push(cc.r,cc.g,cc.b,alpha);if(i&&j){const q=i*(NR+1)+j;indices.push(q,q-1,q-NR-1,q-1,q-NR-2,q-NR-1);}}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));geo.setIndex(indices);geo.computeVertexNormals();const o=new T.Mesh(geo,quarryMat);o.receiveShadow=true;o.renderOrder=2;n.add(o);}
 // Exposed stratified north wall. Unequal length and taper follow natural
 // fracture joints; neither this face nor the spoil heaps occupies a build
 // pad, gun, passage or ladder tile. Dressing remains low enough to cross.
 const pads=[[284,299,4],[278,292,3],[292,293,3],[277,306,3],[285,287,2],[280,288,2],[297,295,2],[272,300,2],[298,300,2],[285,283,2],[277,285,2],[280,312,2],[285,313,2],[274,298,2],[274,293,2],[293,285,2],[270,292,2],[274,307,2],[273,303,2],[309,303,2]];
 const builtPad=(x,z,margin=.0)=>pads.some(([X,Z,W])=>x>=X-margin&&x<X+W+margin&&z>=Z-margin&&z<Z+W+margin)||parts.some(p=>p.tiles.some(([X,Z])=>x>=X-margin&&x<X+1+margin&&z>=Z-margin&&z<Z+1+margin));
 function face(n,M,points){const groups=(n.userData.stoneFaces??=new Map());let out=groups.get(M);if(!out){out=[];groups.set(M,out);}for(let i=1;i<points.length-1;i++)out.push(...points[0],...points[i],...points[i+1]);}

 const slate=mat(0x586a71),interBed=mat(0x928a70),buff=mat(0xb2a384),breakdark=mat(0x62625b);
 const ri=(seed,n)=>{const v=Math.sin(seed*73.16+n*31.49)*39641.17;return v-Math.floor(v);};
 function slab(n,x,z,l,w,h,ang,seed,colors){const cs=Math.cos(ang),sn=Math.sin(ang),ring=[],top=[];
 for(let i=0;i<7;i++){const a=(i+.20*ri(seed,i))*Math.PI*2/7,r=.76+.22*ri(seed,i+8),u=l*r*Math.cos(a),v=w*r*Math.sin(a),X=x+u*cs-v*sn,Z=z+u*sn+v*cs;
 ring.push([X,H(X,Z)+.02,Z]);top.push([X-.16*w*sn,H(X,Z)+h*(.60+.27*ri(seed,i+18)+.28*Math.cos(a)),Z+.16*w*cs]);}
 if(ring.some(([X,y,Z])=>builtPad(X,Z,.05)))return;
 for(let i=0;i<7;i++){const j=(i+1)%7;face(n,colors[(i+1)%colors.length],[ring[i],ring[j],top[j],top[i]]);}
 face(n,colors[0],top);}
 // A handful of genuinely fractured outcrops, long and low, with a squared
 // working face and ochre cap. These are not repeating decorative rock balls.
 const outcrops=[[280.65,2.85,.24],[284,2.3,.92],[288.0,4.12,.61],[293.1,3.30,1.15],[296.9,1.78,.92],[300.4,2.39,.85],[304.6,2.01,.55],[307.7,2.82,.96],[311.3,1.83,.64]];
 for(const [i,[x,len,h]] of outcrops.entries()){const c=cutAt(x),z=c.z-c.w-3.47-northOffset(x),n=node(x,z),angle=Math.atan2(cutAt(x+.55).z-cutAt(x-.55).z,1.1);
 // An outcrop is allowed to split at a construction pad. Each surviving
 // face is rooted locally and its fracture ends stagger between strata.
 for(let q=0;q<3;q++){const X=x+(q-1)*len*.34,cc=cutAt(X),Z=cc.z-cc.w-3.50-northOffset(X),seg=len*(.32+.14*ri(i,q)),rot=angle+.28*(ri(i,q+4)-.5);
 slab(n,X,Z-.10,seg,.71+.25*ri(i,q+2),h*(.83+.16*q),rot,i*9+q,[slate,breakdark,shale]);
 slab(n,X-.14,Z-.60,seg*.82,.53,h*.88,rot+.048,i*11+q+31,[buff,interBed,old]);
 if(q!==1)slab(n,X+.35,Z+.68,seg*.77,.35,h*.33,rot-.12,i*15+q+94,[shale,slate,interBed]);}
 }
 // Uneven overburden toes; each slide has a broad rooted slab high on the
 // slope and increasingly small, angular splinters running towards the bed.
 for(const [i,x]of [281.35,286.65,289.05,293.4,297.8,305.7,309.85,312.0].entries()){const c=cutAt(x),z=c.z+c.w+3.1+.72*Math.sin(x*.30),n=node(x,z);
 slab(n,x,z,1.67,.91,.51,.47*ri(i,2)-.23,144+i,[interBed,buff,shale]);
 for(let j=0;j<11;j++){const xx=x+(ri(i,j+10)-.52)*(3.4+.07*j),zz=z-1.62*ri(i,j+34)+.58*ri(i,j+90);slab(n,xx,zz,.16+.37*ri(i,j+87),.11+.20*ri(i,j+58),.08+.13*ri(i,j+121),.32+1.4*ri(i,j+22),344+i*18+j,[j%4?old:shale,breakdark,interBed]);}}
 // Surviving narrow-gauge track joins the loading floor, gate and mine.
 // The unused gap at the gate is deliberate: neither sleepers nor rails bury
 // a clickable footing. The lines sit flush with the ground, not as a wall.
 const trackZ=x=>cutAt(x).z+.25+.28*Math.sin(.55*x);
 for(const [p,q]of [[281.7,284.1],[287.7,292.2],[292.7,298.4],[299.1,302.1],[304.5,308.9]]){
 const n=node((p+q)/2,trackZ((p+q)/2)),count=Math.ceil((q-p)/.58);for(let j=0;j<count;j++){
 const x=p+(q-p)*j/count,X=p+(q-p)*(j+1)/count,z=trackZ(x),Z=trackZ(X);
 if(builtPad(x,z,.44)||builtPad(X,Z,.44))continue;
 const skew=.06*Math.sin(3.9*x);
 if(j%7!==5)shaft(n,copper,[x-.06,H(x-.06,z-.50)+.050,z-.50],[x+skew,H(x+skew,z+.48)+.057,z+.48],.096,.096,4);
 for(const sg of [-1,1]){if(j===count-2&&sg===1&&q<295)continue;const d=sg*.37;shaft(n,iron,[x,H(x,z+d)+.125,z+d],[X,H(X,Z+d)+.13,Z+d],.054,.054,5);}}}
 // Overturned ore skip above the amber mouth. Scale from rail gauge, with a
 // tipped open trough and one rusted wheel still on the axle, not a new plot.
 {const x=307.0,z=303.7,y=H(x,z),n=node(x,z);if(!builtPad(x,z,.6)){
 const a=box(n,breakdark,x,y+.39,z,1.12,.25,.92);a.rotation.set(.57,-.27,.13);
 for(const sg of [-1,1]){const b=box(n,iron,x+sg*.54,y+.62,z,.12,.55,.94);b.rotation.z=-sg*.25+.43;b.rotation.y=-.23;}
 shaft(n,copper,[x-.78,y+.28,z-.27],[x+.70,y+.28,z-.52],.08);const wheel=mesh(n,new T.TorusGeometry(.27,.072,5,8),copper,x+.66,y+.31,z-.51);wheel.rotation.y=Math.PI/2+.2;}}
 // Remnants of the loading chute outside the east arch end at the ore face.
 for(const [x,z]of [[305.3,302.8],[308,304.9]]){if(builtPad(x,z,.24))continue;const n=node(x,z),y=H(x,z);shaft(n,iron,[x,y+.13,z],[x+.13,y+.92,z+.09],.12,.09);shaft(n,copper,[x-.32,y+.67,z],[x+.46,y+.70,z],.10);}
 const dig=node(310,306.4);for(const q of [-1,1]){const x=310+q*.84,z=306.4,y=H(x,z);shaft(dig,copper,[x,y+.1,z],[x-q*.28,y+1.58,z],.17,.14);}
 const dy=H(310,306.4);shaft(dig,iron,[309.21,dy+1.48,306.4],[310.79,dy+1.48,306.4],.14);bulb(dig,310,dy+.59,306.4);for(let i=0;i<5;i++){const x=309+i*.43,z=307.02+.3*Math.sin(i);lump(dig,amber,x,H(x,z)+.12,z,.31,.23,.29);}
 // A fracture face is not an independent draw call. Batch opaque rock per
 // visible terrain chunk/material, while keeping each player's paid ruin a
 // separate raycast and lifecycle owner.
 for(const n of root.children)if(n.userData.stoneFaces){for(const [M,coords]of n.userData.stoneFaces){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.computeVertexNormals();const o=new T.Mesh(geo,M);o.castShadow=true;o.receiveShadow=true;n.add(o);}delete n.userData.stoneFaces;}

 }
 root.visible=owner||near;if(!root.visible)return;const wet=owner&&g.plots.some(p=>p.whaleDig&&p.tier&&!p.ruined);
 for(const n of root.children){const [x,z]=n.userData.at,p=owner&&n.userData.name&&g.plots.find(p=>p.name===n.userData.name);n.userData.plotId=p?.id;n.visible=(!p?.tier||p.ruined)&&((owner&&n.userData.staticCut)||vision.some(v=>Math.hypot(v.x-x,v.z-z)<v.radius));for(const c of n.children)if(c.userData.lit)c.visible=wet;}
}
