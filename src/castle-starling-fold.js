import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
import {TILE} from './config.js';
// The Starling Fold: adaptation story, not an original CCD base or spawn.
export const starlingStory='The last seed pilot put her glider into the ridge rather than lead the Regent to the refugees. Beyond its broken wing, the seed nursery still grows.';
const corners=[[92,175],[92,179],[89,179],[89,194],[92,194],[92,199],[96,199],[96,203],[109,203],[109,204],[114,204],[114,202],[115,202]];
const line=[corners[0]];for(let j=1;j<corners.length;j++){let [x,z]=line.at(-1),[X,Z]=corners[j];while(x!==X||z!==Z){x+=Math.sign(X-x);z+=Math.sign(Z-z);line.push([x,z]);}}
const gates=[[89,187],[103,203]],key=([x,z])=>x+','+z;
function makeGroups(){
 // These are logical, independently paid masonry bays, not a single gate
 // purchase that silently builds the entire perimeter. Each door is one arch.
 const lookup=new Map(line.map((xy,i)=>[key(xy),i])),groups=[];
 let i=0;
 while(i<line.length){
  const g=gates.findIndex(pt=>lookup.get(key(pt))===i);
  if(g>=0){groups.push({tiles:line.slice(i,i+2),gate:gates[g],label:g?'Nursery Gate':'Landing Gate'});i+=2;continue;}
  const start=i,dx=line[i+1]?.[0]-line[i][0],dz=line[i+1]?.[1]-line[i][1];i++;
  while(i<line.length&&i-start<4&&!gates.some(p=>key(p)===key(line[i]))&&line[i][0]-line[i-1][0]===dx&&line[i][1]-line[i-1][1]===dz)i++;
  const t=line.slice(start,i);groups.push({tiles:t,gate:null,label:(start<35?'Landing curtain ':'Orchard curtain ')+(groups.length+1)});
 }
 return groups;
}
const groups=makeGroups(),walls=new Set(line.map(key));
// Smooth the two authored earthworks once. The scar is not a runway:
// it hooks south under the ruined court before slewing into the rock.
function curve(points){
 const list=[];
 for(let i=0;i<points.length-1;i++){const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
 for(let j=0;j<6;j++){const t=j/6;list.push([0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t)));}}
 list.push(points.at(-1));return list;
}
const skid=curve([[84.8,186.3],[89.5,187.7],[93.5,190.25],[99.3,191.05],[104.6,188.54],[108.3,190.74],[111.55,191.08],[115.15,188.78],[118.7,186.8]]);
const hollow=curve([[106.0,189.7],[106.7,192.3],[105.65,194.75],[104.55,197.35],[104.45,200.1],[103.68,201.72],[103.6,203.1],[105.35,205.9],[109.5,207.35],[113.1,205.64],[116.78,205.42],[119.05,201.64],[120.73,200.05],[122.1,197.15],[125.12,196.2],[128,194.95]]);
function sampleTrace(path,x,z){
 let best=Infinity,side=0,t=0;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],q=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz))),X=x-a[0]-dx*q,Z=z-a[1]-dz*q,d=X*X+Z*Z;
 if(d<best){best=d;side=Math.sign(dx*Z-dz*X);t=(i-1+q)/(path.length-1);}}
 return {d:Math.sqrt(best),side,t};
}
export function gradeStarlingFold(m){
 if(m.size!==384)return;m.starlingWear=new Uint8Array(m.size*m.size);m.starlingField=new Uint8Array(m.size*m.size);
 for(let z=163;z<=212;z++)for(let x=82;x<=136;x++){
 const i=m.idx(x,z),t=m.tiles[i];if(t===TILE.WATER)continue;
 const fade=Math.max(0,Math.min(1,(x-82)/7,(136-x)/6,(z-163)/7,(212-z)/7));
 // The landing turf climbs to a broken ridge. Its sheltered lee is a lower
 // nursery. Abraded stripes follow the actual approach, not the compass grid.
 m.starlingField[i]=Math.round(fade*255);
 const a=sampleTrace(skid,x+.5,z+.5),b=sampleTrace(hollow,x+.5,z+.5);
 const lift=Math.exp(-((x-104)**2/215+(z-188.7)**2/200)),shoulder=Math.exp(-((x-99)**2/42+(z-196)**2/25));
 const gouge=Math.exp(-((a.d/(1.35+.65*a.t))**2)),leeFloor=Math.exp(-((b.d/1.6)**2)),leeBank=Math.exp(-(((b.d-4.0)/2.0)**2));
 // High shoulders carry the paid tower sites above a depressed skid.
 // The apron and nursery road are carved, not merely painted brown.
 const rise=.8+3.22*lift+1.85*shoulder+1.35*Math.exp(-((x-115.5)**2/67+(z-185)**2/98));
 const belly=(1.35+2.45*a.t)*gouge,soilFan=(a.side>0?1.48:.85)*Math.exp(-(((a.d-3.55)/1.65)**2))*(.5+.5*a.t);
 const routeBank=(b.side<0?1.35:2.05)*leeBank,routeFloor=1.28*leeFloor;
 m.ledgeH[i]=Math.max(.25,m.ledgeH[i]+fade*(rise+soilFan-belly+routeBank-routeFloor));
 const grain=.84+.16*Math.sin(x*.55+z*.31),sweep=Math.exp(-((a.d/(2.0+.85*a.t))**2));
 m.starlingWear[i]=Math.round(255*fade*Math.max(sweep,leeFloor*.38)*grain);
 if(t===TILE.FOREST&&x>=116&&x<=124&&z>=177&&z<=202){
 const nose=Math.exp(-((z-187.8)**2/15));
 if(x>=118||z<185||z>190){m.tiles[i]=TILE.MOUNTAIN;m.ledgeH[i]+=fade*(1.0+3.5*nose+1.25*Math.cos((z-185)*.42)**2);}
 }
 // The low path to the nursery skirts two *existing* impassable shoulders.
 // Retype only their inside edges: both keep the same navigation graph.
 if(t===TILE.FOREST&&((x>=100&&x<=115&&z>=208&&z<=211)||(x>=116&&x<=124&&z>=195&&z<=203))){
  m.tiles[i]=TILE.MOUNTAIN;m.ledgeH[i]+=fade*(1.72+1.38*Math.sin((x+z)*.44)**2);
 }
 }}
export function starlingPlots(map,plots){
 function swap(ax,az,bx,bz){const a=plots.find(p=>p.x===ax&&p.z===az),b=plots.find(p=>p.x===bx&&p.z===bz);if(a&&b)[a.kind,b.kind]=[b.kind,a.kind];}
 swap(106,175,97,183);swap(127,186,110,199);
 let id=1+Math.max(0,...plots.map(p=>p.id));plots.push({id:id++,kind:'farm',name:'Living Cargo Nursery',x:127,z:194,size:2,cx:128,cz:195,starlingNursery:true,tier:0,paid:0,branch:null});
 // Flood only the interior, using the actual intact mound and proposed
 // curtain. Boarding and repair checks must not treat enemy frontage as inside.
 const q=[[111,190]],inside=new Set();inside.add(key(q[0]));
 for(let n=0;n<q.length;n++){const [x,z]=q[n];for(const[dx,dz]of [[0,-1],[1,0],[0,1],[-1,0]]){const X=x+dx,Z=z+dz,k=key([X,Z]);if(Math.abs(X-111)>35||Math.abs(Z-187)>35||inside.has(k)||walls.has(k)||!map.isWalkable(X,Z))continue;inside.add(k);q.push([X,Z]);}}
 const blocked=(X,Z)=>plots.some(p=>p.kind!=='wall'&&X>=p.x&&Z>=p.z&&X<p.x+p.size&&Z<p.z+p.size);
 for(const {tiles,gate,label}of groups){
 const near=gate??gates.reduce((a,b)=>Math.hypot(tiles[0][0]-a[0],tiles[0][1]-a[1])<Math.hypot(tiles[0][0]-b[0],tiles[0][1]-b[1])?a:b),[x,z]=gate||tiles[Math.floor(tiles.length/2)],span=near===gates[0]?line.slice(7,24):line.slice(38,51);
 const wallWalk=[];if(!gate)for(const[X,Z]of tiles){const choice=[[1,0],[0,-1],[-1,0],[0,1]].find(([dx,dz])=>inside.has(key([X+dx,Z+dz]))&&!blocked(X+dx,Z+dz));if(choice)wallWalk.push([X,Z,...choice]);}
 plots.push({id:id++,kind:'wall',role:'rampart',name:label,x,z,cx:x+.5,cz:z+.5,size:1,tiles,gate,arch:gate?tiles:[],wardGate:near,wardTiles:span,anchor:[x,z],wallWalk,ruinSection:true,clickRebuild:true,tier:0,paid:0,branch:null});
 }
 return plots;
}
export function syncStarling(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'P10');
 const g=a.game;if(!a.terrain||!g.starling)return;let root=a.terrain.userData.starling,show=landmarkInSight(a.map,'P10',vision);if(!show&&!root)return;
 if(!root){
 root=new T.Group();a.terrain.userData.starling=root;a.terrain.add(root);const m=a.map,H=(x,z)=>m.groundY(x,z);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.86,side:T.DoubleSide}),alu=mat(0x9ba4a3),spar=mat(0x616a6b),canvas=mat(0xd6c39a),red=mat(0x963f36),soil=mat(0x9f8f69),stone=mat(0x7e7c73),iron=mat(0x4d5454),green=mat(0x5b7857);
 function group(x,z,part=null){const n=new T.Group();n.userData.at=[x,z];n.userData.name=part;root.add(n);return n;}
 function mesh(n,geo,material,x,y,z){const b=new T.Mesh(geo,material);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;n.add(b);return b;}
 function box(n,M,x,y,z,w,h,d){return mesh(n,new T.BoxGeometry(w,h,d),M,x,y,z);}
 function beam(n,M,A,B,w,h=w){const u=new T.Vector3(...A),v=new T.Vector3(...B),d=v.clone().sub(u),p=u.clone().lerp(v,.5);
 const b=box(n,M,p.x,p.y,p.z,w,h,d.length());b.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());return b;}
 function panel(n,pts,M){const coords=[];for(const i of [0,1,2,2,3,0])coords.push(...pts[i]);const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.computeVertexNormals();const o=new T.Mesh(geo,M);o.castShadow=true;o.receiveShadow=true;n.add(o);return o;}
 for(const part of groups){const [cx,cz]=part.tiles[Math.floor(part.tiles.length/2)],n=group(cx+.5,cz+.5,part.label);
 for(const [i,[x,z]]of part.tiles.entries()){const X=x+.5,Z=z+.5,y=H(X,Z),iLine=line.findIndex(xy=>xy[0]===x&&xy[1]===z),adj=line[iLine+1]||line[iLine-1],along=adj[0]!==x;
 if(part.gate){for(let k=0;k<3;k++){const off=(k-1)*.25;box(n,k===1?spar:stone,X+(along?off:0),y+.16,Z+(along?0:off),along?.23:.82,.31,along?.82:.23);}
 // Only the abutment stumps remain. The center stays visually open,
 // not a mysteriously solid wall where the future gate belongs.
 const sign=i===0?-1:1,px=X+(along?sign*.34:0),pz=Z+(along?0:sign*.34);box(n,iron,px,y+.72,pz,.47,1.45,.47);box(n,red,px,y+1.47,pz,.50,.17,.50);continue;}
 const h=.32+.13*((x+z)%4)+(i===0?.34:0);
 box(n,stone,X,y+h/2,Z,along?.99:.62,h,along?.62:.99);if(i===0||i===part.tiles.length-1){const b=box(n,alu,X+.04,y+h+.09,Z-.02,.56,.16,.58);b.rotation.z=.09*((x%3)-1);}
 }}
 const X=119.25,Z=186.6,Y=H(X,Z),wreck=group(X,Z);
 // Wings point along the broken ridge. The nose sits low in crushed
 // undergrowth; the long taper and twin tail booms must read at play zoom.
 const P=(u,v,w)=>[X+u*.25-w*.97,Y+v+.16*u,Z+u*.97+w*.25];
 beam(wreck,iron,P(0,.51,-4.25),P(0,1.20,4.4),.84,.64);
 const nose=mesh(wreck,new T.SphereGeometry(1,8,6),alu,...P(0,.64,-3.22));nose.scale.set(.91,.72,2.04);nose.rotation.y=-1.32;
 const windshield=mesh(wreck,new T.SphereGeometry(1,8,5),spar,...P(.01,1.17,-2.96));windshield.scale.set(.68,.41,.92);windshield.rotation.y=-1.32;
 for(const side of [-1,1]){
 const span=side<0?7.65:5.8;
 const W=(d,c)=>P(side*d,1.67+side*.18*d+(side>0?.066*d*d:0)-.28*c, -1.52+d*.31+c*(3.52-d*.26));
 for(let j=0;j<6;j++){const a=span*j/6,b=span*(j+1)/6;
 beam(wreck,alu,W(a,.04),W(b,.04),.16);beam(wreck,spar,W(a,.97),W(b,.97),.11);beam(wreck,spar,W(a,.04),W(a,.96),.095);
 if(!(side>0&&j>=4)&&!(side<0&&j===1))panel(wreck,[W(a,.05),W(b,.05),W(b,j===2?.72:.94),W(a,.94)],j===4?red:canvas);}
 for(const t of [.10,.85])beam(wreck,iron,W(0,t),P(side*1.24,1.60,5.83),.21);
 for(let j=0;j<4;j++){const q=span*(j+.5)/6;beam(wreck,iron,W(q,0),W(q,.98),.055);}
 // Bracing holds the low wing off the forest floor; the high wing has
 // only two torn cables and a shard of its outer fabric panel.
 beam(wreck,spar,P(0,.48,.17),W(span*.49,.32),.14);beam(wreck,iron,P(0,1.65,.20),W(span*.83,.72),.068);
 }
 panel(wreck,[P(-2.2,1.61,4.8),P(2.05,1.76,4.78),P(1.55,1.78,6.05),P(-1.94,1.60,6.10)],canvas);
 panel(wreck,[P(-.08,1.70,4.73),P(-.05,4.11,6.14),P(-.05,3.92,6.70),P(-.08,1.68,6.34)],red);
 beam(wreck,spar,P(-.08,1.72,4.69),P(-.05,4.1,6.15),.12);
 // A cradle wedge and the broken wheel hold the fuselage against the scarp.
 for(const side of [-1,1]){
 panel(wreck,[P(side*1.34,1.54,5.1),P(side*1.37,2.62,5.91),P(side*1.37,2.64,6.39),P(side*1.34,1.64,6.03)],red);
 beam(wreck,alu,P(side*.58,1.40,-3.55),P(side*.57,1.70,-2.50),.10);
 }
 const tire=mesh(wreck,new T.TorusGeometry(.54,.17,6,10),iron,...P(-.76,.31,-2.65));tire.rotation.set(.32,.88,0);
 for(let j=0;j<7;j++){const x=117.3+(j%3)*.8,z=181.8+j*1.07;if(m.isWalkable(x|0,z|0))continue;const r=mesh(wreck,new T.DodecahedronGeometry(.62+(j%2)*.17,0),stone,x,H(x,z)+.1,z);r.scale.set(1.32,.72,1);r.rotation.y=j*.7;}
 // The impact peeled back the ridge. Jagged strata frame the leading
 // edge, and two split seed caskets lie in the lower turf beneath it.
 for(let j=0;j<12;j++){
 const x=117.55+(j%3)*.58,z=180.9+j*.94;if(m.isWalkable(x|0,z|0))continue;
 const r=mesh(wreck,new T.DodecahedronGeometry(.75+(j%3)*.24,0),j%3===1?alu:stone,x,H(x,z)+.36,z);
 r.scale.set(1.45,.87,1.19);r.rotation.set(.19,j*.81,.12);}
 for(const [x,z,yaw]of [[115.65,185.35,-.43],[114.65,188.65,.24]]){
 const n=group(x,z),y=H(x,z);
 for(const side of [-1,1]){const b=box(n,iron,x,y+.46,z+side*.59,1.44,.66,.15);b.rotation.y=yaw*.24;}
 const v=box(n,red,x-.63,y+.47,z,.13,.71,1.11);v.rotation.z=.21;
 const lid=box(n,canvas,x+.36,y+.45,z+.66,1.19,.12,.79);lid.rotation.set(.65,yaw,.04);
 for(let j=0;j<4;j++){const seed=mesh(n,new T.IcosahedronGeometry(.16+(j%2)*.053),soil,x+(j%3)*.29,y+.25,z-.12+(j>>1)*.38);seed.scale.z=1.41;}
 }
 // The landing crew cut a vaulted storm cellar into the northern tree
 // line. Its dark door faces the strip; it is scenery on impassable rock.
 const hang=group(104.8,173.35),hy0=H(104.8,173.35);
 box(hang,stone,104.8,hy0+.81,173.35,4.35,1.61,2.65);
 box(hang,iron,104.8,hy0+.69,174.71,2.66,1.27,.12);
 for(let j=0;j<8;j++){const t=j*Math.PI/7,o=box(hang,j%3?stone:alu,104.8+1.48*Math.cos(t),hy0+.57+1.14*Math.sin(t),174.76,.55,.41,.40);o.rotation.z=t-Math.PI/2;}
 const hood=box(hang,green,104.85,hy0+1.68,173.45,4.12,.22,2.35);hood.rotation.z=.04;
 for(let j=0;j<4;j++)box(hang,spar,103.88+j*.61,hy0+.57,174.84,.095,1.0,.09);
  // Torn linen wind sock: after restoring the nursery, its surviving
 // pennant marks the approach again. No simulation wind or new tower.
 const sock=group(114.8,183.3),hy=H(114.8,183.3);beam(sock,spar,[114.8,hy,183.3],[114.55,hy+3.4,183.2],.115);
 panel(sock,[[114.55,hy+3.4,183.2],[112.6,hy+3.21,182.95],[112.85,hy+2.69,182.92],[114.55,hy+2.81,183.2]],red).userData.restored=true;
 // Torn-out subsoil and sidecast sod, tapering into the crash. Surface
 // color and width vary continuously; there are no runway markings or flat
 // road rectangles. Vertices sit on the actual graded simulation surface.
 function scuffedGround(path,isScar){
 const M=new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const strata=isScar?[-1,-.80,-.48,-.25,-.09,.14,.39,.58,.83,1]:[-1,-.68,-.24,.29,.74,1];
 function row(i){
 const c=path[i],prior=path[Math.max(0,i-1)],next=path[Math.min(path.length-1,i+1)],D=Math.hypot(next[0]-prior[0],next[1]-prior[1]),nx=-(next[1]-prior[1])/D,nz=(next[0]-prior[0])/D,u=i/(path.length-1);
 return strata.map((v,j)=>{const shape=isScar?(.58+1.86*Math.sin(u*Math.PI*.78)+.40*u):(.56+.41*Math.sin(u*Math.PI));
 const displacement=(Math.sin(i*.93+j*.62)*.19+Math.sin(i*2.07-j*1.31)*.11)*(.15+Math.abs(v));
 const w=v*(shape+displacement)+(isScar?.19*Math.sin(u*16+v*1.6):.08*Math.sin(i*.6));
 const x=c[0]+nx*w,z=c[1]+nz*w;
 const seam=.5+.5*Math.sin(v*11+u*9+1.53*Math.sin(u*16)),fleck=.5+.5*Math.sin(i*1.7+j*2.48);
 const color=new T.Color(isScar?(Math.abs(v)>.79?0x987e58:seam>.68?(fleck<.28?0x9d8460:0x766650):(fleck<.37?0x847355:0xa48b64)):(Math.abs(v)>.67?0x9b9874:0x958a6a));
 color.multiplyScalar(.83+.22*fleck);
 const alpha=Math.max(0,Math.min(1,(1-Math.abs(v))*(isScar?5.2:2.6)))*(isScar?(.71+.25*u):(.32+.42*fleck));
 return {xyz:[x,H(x,z)+.064,z],rgba:[...color.toArray(),alpha]};});
 }
 for(let i=0;i+1<path.length;i+=4){const [x,z]=path[i],n=group(x,z),verts=[],cols=[];for(let ii=i;ii<Math.min(path.length-1,i+4);ii++){const a=row(ii),b=row(ii+1);
 for(let j=0;j<strata.length-1;j++)for(const e of [a[j],b[j],b[j+1],a[j],b[j+1],a[j+1]]){verts.push(...e.xyz);cols.push(...e.rgba);}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,4));geo.computeVertexNormals();const ribbon=new T.Mesh(geo,M);ribbon.receiveShadow=true;n.add(ribbon);}
 }
 scuffedGround(skid,true);scuffedGround(hollow,false);
 // A belly skid throws turf to one side while the snapped outer wing
 // gouges a shorter parallel furrow. Raised, dark-soiled banks carry turf
 // on their crowns; clumps thin near the mouth instead of fencing it.
 const sub=mat(0x76634c),turf=mat(0x7e885e),rootmat=mat(0x5d5548);
 for(let i=4;i<skid.length-1;i+=2){if(i===8||i===14||i===20||i===24||i===40)continue;const [x,z]=skid[i],[X,Z]=skid[i+1],d=Math.hypot(X-x,Z-z),nx=-(Z-z)/d,nz=(X-x)/d,side=(i%8===0?-1:1),u=i/(skid.length-1),off=side*(1.45+1.43*Math.sin(u*Math.PI*.73)+.39*Math.sin(i*.83));
 const a=x+nx*off,b=z+nz*off,n=group(a,b);if(!m.isWalkable(a|0,b|0))continue;const h=.18+.45*Math.sin(u*Math.PI*.76)**2,r=.43+.38*u;
 const o=mesh(n,new T.DodecahedronGeometry(r,0),sub,a,H(a,b)+.10,b);o.scale.set(1.1+.48*Math.sin(i),h/r, .55+.23*Math.cos(i*.8));o.rotation.y=-Math.atan2(Z-z,X-x);
 const cap=mesh(n,new T.DodecahedronGeometry(r*.86,0),turf,a+.04,H(a,b)+h*.69,b+.05);cap.scale.set(.87+.40*Math.sin(i),.24,.51+.17*Math.cos(i*.8));cap.rotation.copy(o.rotation);
 if(i>26&&i%6===0){const splinter=box(n,rootmat,a,H(a,b)+h*.66,b,.12,.14,1.21);splinter.rotation.set(.26,.58,.18);}
 }
 // Pieces of the upper lip fracture into staggered turf ledges. These
 // are ground-backed, low shelves, not rock props spattered down a road.
 for(const [i,side,length]of [[14,-1,2.8],[24,1,3.5],[32,1,2.0],[39,-1,3.25],[45,1,1.45]]){
 const [x,z]=skid[i],[X,Z]=skid[i+1],d=Math.hypot(X-x,Z-z),dx=(X-x)/d,dz=(Z-z)/d,nx=-dz*side,nz=dx*side,n=group(x+nx*2.9,z+nz*2.9);
 const at=(l,w,h)=>{const px=x+dx*l+nx*w,pz=z+dz*l+nz*w;return [px,H(px,pz)+h,pz];};
 for(let j=0;j<3;j++){const l0=(j/3-.5)*length,l1=((j+1)/3-.5)*length,w=2.43+.24*Math.sin(j+i);
 panel(n,[at(l0,w,.02),at(l1,w+.06,.02),at(l1,w+.31,.46),at(l0,w+.28,.36)],sub);
 panel(n,[at(l0,w+.28,.36),at(l1,w+.31,.46),at(l1,w+.93,.025),at(l0,w+.84,.028)],turf);}
 }
  // A broken gouge on the near bank converges with the wreck's torn wing.
 scuffedGround(curve([[101.4,194.45],[105.5,191.9],[109.1,193.38],[112.4,192.95],[115.0,190.3],[116.7,189.35]]),false);
 // The outside nursery track hugs the curved cliff toe. Exposed pale rock
 // on one side and the old windbreak on the other make the shelter legible.
 for(const [x,z]of [[103.5,208.7],[106,209.6],[108.5,210.2],[111,209.5],[114,210.3],[116.5,201.5],[116.5,198.6],[118.5,196.9],[120.5,194.5]]){
 if(m.isWalkable(x|0,z|0))continue;const n=group(x,z),r=mesh(n,new T.DodecahedronGeometry(1.1,0),stone,x,H(x,z)+.18,z);r.scale.set(1.54,.83,.84);r.rotation.set(.06,x*.37,.12);}
 // Ditch-edge alder coppice at the nursery: limited to the solid ridge,
 // so foliage never pretends to block traversable ground.
 for(const [x,z]of [[117.5,198.5],[118.5,197.5],[119.5,195.5],[120.5,194.5]]){
 if(m.isWalkable(x|0,z|0))continue;const n=group(x,z),y=H(x,z);beam(n,rootmat,[x,y,z],[x+.21,y+1.62,z-.19],.16);const crown=mesh(n,new T.IcosahedronGeometry(.86,0),green,x+.17,y+1.76,z-.12);crown.scale.set(.9,1.14,.74);}
  // One small fallow seed bed with bent shade hoops survives outside the
 // seventy-year-old windbreak. The working farm is a paid building plot.
 const shed=group(126.5,197.2),hs=H(126.5,197.2);
 for(let j=0;j<4;j++){const x=125.8+j*.49;box(shed,green,x,hs+.15,197.3,.35,.24,1.7);if(j%2===0){beam(shed,spar,[x,hs+.17,196.5],[x,hs+1.05,196.9],.08);beam(shed,spar,[x,hs+1.05,196.9],[x,hs+.2,198.05],.08);}}
 }
 root.visible=show;if(!show)return;const rebuilt=sitePlots.some(p=>p.starlingNursery&&p.tier);
 for(const n of root.children){const [x,z]=n.userData.at,p=n.userData.name&&sitePlots.find(p=>p.name===n.userData.name);n.userData.plotId=p?.id;n.visible=(!p?.tier||p.ruined)&&vision.some(v=>Math.hypot(v.x-x,v.z-z)<v.radius);
 if(n.children.length===2&&n.children[1].userData.restored)n.children[1].visible=rebuilt;}
}
