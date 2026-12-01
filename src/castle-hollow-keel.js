import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// P05, The Hollow Keel — original Zillions history, not an original-map claim.
// A refugee convoy dismantled its last landing barge here. The crew left the
// keel in its salt-cut cradle and dragged the armor into two broken bulkheads.
import {TILE} from './config.js';
const across=(x,z,n)=>Array.from({length:n},(_,i)=>[x+i,z]),down=(x,z,n)=>Array.from({length:n},(_,i)=>[x,z+i]);
const dockWards=[
 ['Convoy Door',[across(145,86,3),across(148,86,2),across(150,86,2),across(152,86,3),across(155,86,2)],2,0,1],
 ['Slip Gate',[across(145,93,3),across(148,93,3),across(151,93,2),across(153,93,3),across(156,93,3),down(158,87,3),down(158,90,3)],2,0,-1]
];
export function keelSections(plots){
 let id=Math.max(0,...plots.map(p=>p.id))+1;
 for(const [name,pieces,arch,dx,dz]of dockWards){const wardGate=pieces[arch][0],wardTiles=pieces.flat();for(const [i,tiles]of pieces.entries()){
 const [x,z]=tiles[tiles.length>>1],isGate=i===arch,alongSide=name==='Slip Gate'&&i>=5;
 const slots=isGate?[]:tiles.map(([u,v])=>[u,v,alongSide?-1:dx,alongSide?0:dz]).filter(([u,v,ax,az])=>!wardTiles.some(([x,z])=>x===u+ax&&z===v+az));
 plots.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,name:name+(isGate?'':' · bulkhead '+(i+1)),tiles,gate:isGate?wardGate:null,arch:isGate?tiles:[],wardTiles,wardGate,wallWalk:slots,x,z,size:1,cx:x+.5,cz:z+.5,anchor:[x,z],tier:0,paid:0,branch:null});
 }}return plots;
}
// Hull axis and launch bed continue through the southern two-cell arch.
// A nearly straight 31-unit slip is distinct from the curving access road.
const slipFrame=(x,z)=>{const X=x-134,Z=z-86.7;return {t:X*.94+Z*.341,n:-X*.341+Z*.94};};
const slipPoint=(t,n)=>[134+t*.94-n*.341,86.7+t*.341+n*.94];
export const KEEL_SERVICE_WAY=[[150.9,88.1],[150.6,89.9],[150.65,91.1],[151.75,92.55],[152.45,93.6],[153.25,94.65],[153.45,96.1],[153.55,97.45],[154,98.2],[155.2,98.5]];
export function gradeKeel(m){
 if(m.size!==384)return;
 for(let z=66;z<=106;z++)for(let x=127;x<=172;x++){
 const k=m.idx(x,z),e=Math.max(0,Math.min(1,(x-127)/5,(172-x)/6,(z-66)/5,(106-z)/5));if(!e)continue;
 const {t,n}=slipFrame(x+.5,z+.5),r=Math.abs(n);
 // The yard is graded across, not just north-to-south: a high working head
 // drops to the mud apron. The native global grade limiter still applies.
 const longitudinal=Math.max(.05,Math.min(4.95,4.95-.185*t)),cross=Math.min(.9,Math.max(0,r-2.15)*.14);
 const old=Math.min(2.55,Math.max(0,(101-z)*.15)),weight=Math.max(0,Math.min(1,(t+9)/5,(38-t)/7,(19-r)/7));
 const basin=Math.max(.05,Math.min(7,(101-z)*.16+Math.max(0,94-z)*.60));
 m.ledgeH[k]+=e*Math.min(basin,(1-weight)*old+weight*(longitudinal+cross));
 // Hew a high-sided channel out of *existing* closed ground. The two broken
 // retaining lips frame the keel, not a fake barrier crossing a legal road.
 if(m.tiles[k]===TILE.FOREST&&t>=-4.5&&t<12&&r<5.0){
 m.tiles[k]=TILE.MOUNTAIN;
 if(r>1.9)m.ledgeH[k]+=Math.min(2.85,(r-1.9)*1.5)*(1-Math.max(0,t-7)/6);
 }
 // Chipped eastern rock shoulder, still blocked. It turns the silhouette of
 // the upper convoy court; the visible right wall now terminates in a bank.
 if(m.tiles[k]===TILE.FOREST&&z>80&&z<89&&x>153&&x<164&&Math.abs(x-157.8-(z-85)*.56)<3.7){
 m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=Math.max(0,3.4-.51*Math.abs(x-159)-.24*Math.abs(z-85));
 }
 }}
export function syncKeel(a,T,sources){
 const sitePlots=landmarkPlots(a.game,a.map,'P05');
 if(!a.game.keelSections||!a.terrain)return;
 const show=landmarkInSight(a.map,'P05',sources);
 let g=a.terrain.userData.hollowKeel;if(!show&&!g)return;
 if(!g){
 g=new T.Group();a.terrain.add(g);a.terrain.userData.hollowKeel=g;const m=a.map,ground=(x,z)=>m.groundY(x,z);
 const mat=(color,metalness=.12)=>new T.MeshStandardMaterial({color,roughness:.81,metalness});
 const dark=mat(0x414f55,.45),teal=mat(0x447f78,.32),ivory=mat(0xc3b7a0),brass=mat(0x94764e,.45),rust=mat(0x815743),red=mat(0x9b4f3b),sand=mat(0xa59475);
 function patch(x,z){const p=new T.Group();p.userData.at=[x,z];g.add(p);return p;}
 function box(p,x,y,z,w,h,d,ma){const b=new T.Mesh(new T.BoxGeometry(w,h,d),ma);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;p.add(b);return b;}
 function spar(p,A,B,w,d,ma){const v=new T.Vector3(...A),end=new T.Vector3(...B),dir=end.clone().sub(v);const b=box(p,0,0,0,w,dir.length(),d,ma);b.position.copy(v.lerp(end,.5));b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return b;}
 // Keel rib geometry follows a tapered hull, with the stripped side open
 // toward the haul court. Not another tower, mine headframe, or rectangular ruin.
 const hull=patch(139,88),X=139.2,Z=88.1,Y=ground(X,Z)+.2;
 const wp=(l,h,b)=>[X+l*.958-b*.285,Y+h-l*.115,Z+l*.285+b*.958];
 const ribs=[];for(let i=0;i<9;i++){
 const l=-5.9+i*1.43,t=i/8,beam=.32+1.53*Math.sin(Math.PI*t)**.7,bottom=.26+.75*(Math.abs(t-.5)*2)**2,top=2.6+1.3*(Math.abs(t-.5)*2)**1.4;
 const rim=[];for(const sign of [-1,1]){const low=wp(l,bottom,0),mid=wp(l,bottom+.56,sign*beam*.73),hi=wp(l,top*(sign===1&&i>2&&i<6?.57:1),sign*beam);
 spar(hull,low,mid,.25,.32,dark);spar(hull,mid,hi,.23,.32,i%3===0?ivory:teal);rim.push(hi);}
 ribs.push({l,t,beam,bottom,top,rim});
 if(i){const r=ribs[i-1];spar(hull,wp(r.l,r.bottom,0),wp(l,bottom,0),.34,.38,dark);
 for(const side of [-1,1]){if(side===1&&(i===4||i===5))continue;spar(hull,r.rim[side===1?1:0],rim[side===1?1:0],.16,.20,brass);
 if(side<0||i<3||i>6){const seg=[wp(r.l,r.bottom+.34,side*r.beam*.54),wp(l,bottom+.34,side*beam*.54),wp(l,top-.25,side*beam*.98),wp(r.l,r.top-.25,side*r.beam*.98)];
 const geo=new T.BufferGeometry().setFromPoints([0,1,2,0,2,3,2,1,0,3,2,0].map(k=>new T.Vector3(...seg[k])));geo.computeVertexNormals();const b=new T.Mesh(geo,i===7?ivory:teal);b.castShadow=true;hull.add(b);}
 }}
 }
 // Fractured bow and a canted transponder on the surviving stern gantry.
 spar(hull,wp(-5.9,.6,0),wp(-6.8,4.65,0),.34,.45,ivory);
 spar(hull,wp(3.8,1.1,-.6),wp(4.25,5.65,-.8),.27,.30,dark);
 spar(hull,wp(3.28,4.85,-.8),wp(5.3,5.18,-.8),.16,.20,ivory);
 for(let i=0;i<3;i++){const l=-3.6+i*3.05;for(const sign of [-1,1])spar(hull,wp(l,-.13,sign*1.76),wp(l,.78,sign*.75),.4,.42,rust);}
 // Caisson wall remnants stay exactly on the future built defenses.
 const hash=(x,z)=>{const n=Math.sin(x*153.21+z*63.71)*9134.47;return n-Math.floor(n);};
 for(const p of keelSections([])){const sc=patch(p.cx,p.cz);sc.userData.name=p.name;const side=p.tiles.every(t=>t[0]===p.tiles[0][0]),cen=p.tiles.reduce((a,[x,z])=>[a[0]+(x+.5)/p.tiles.length,a[1]+(z+.5)/p.tiles.length],[0,0]);
 // One warped skin plate per surviving section, not a picket per tile.
 const y=ground(...cen),n=hash(...cen),span=p.tiles.length,skin=box(sc,cen[0],y+(p.gate?.10:.31),cen[1],side?.52:span-.14,p.gate?.19:.58,side?span-.14:.52,p.gate?dark:teal);
 skin.rotation.z=side?0:(n-.5)*.081;skin.rotation.x=side?(n-.5)*.081:0;
 for(let j=0;j<p.tiles.length;j++){const [u,v]=p.tiles[j],x=u+.5,z=v+.5,h=ground(x,z),r=hash(u,v);
 if(p.gate){const b=box(sc,x+(j?1:-1)*.35,h+.45,z,.25,.9,.67,brass);b.rotation.z=(j?1:-1)*.14;continue;}
 if(j===0||r>.71){const b=box(sc,x,h+.56,z,side?.65:.21,.94,side?.21:.65,j===0?ivory:rust);b.rotation.z=(r-.5)*.39;}
 else {const b=box(sc,x+(side?.19:0),h+.34,z+(side?0:.19),side?.65:.75,.12,side?.75:.65,rust);b.rotation.x=(r-.5)*.68;}
 }}
 // Salt scars taper round the tidal cradle and mark the height of the former
 // waterline. Translucent vertex coverage, not a flat plaza or a water obstacle.
 const sediment=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 for(let Z0=77;Z0<101;Z0+=4)for(let X0=132;X0<163;X0+=4){
 const verts=[],cs=[];let alpha=0;
 function sample(x,z){const n=hash(x,z),ell=((x-147)/13.8)**2+((z-89.1)/8.1)**2,salt=Math.exp(-((ell-.72+.04*Math.cos(z*1.6))**2)/.014),clay=Math.exp(-ell*1.32),wash=Math.exp(-((x-150.2-(z-84)*.16)**2)/4.7);
 const c=new T.Color(0xab9173).lerp(new T.Color(0xdbd0b0),Math.min(.85,salt*.8+.17*n)).lerp(new T.Color(0x738c87),wash*.36);const a=Math.min(.80,clay*.67+salt*.35)*(.83+.17*n);return [[x,ground(x,z)+.022,z],[...c.toArray(),a]];}
 for(let z=Z0;z<Z0+4;z+=.65)for(let x=X0;x<X0+4;x+=.65){if(!m.isWalkable(x|0,z|0))continue;const e=Math.min(.65,X0+4-x),f=Math.min(.65,Z0+4-z);
 for(const [dx,dz]of [[0,0],[0,f],[e,0],[e,0],[0,f],[e,f]]){const [pt,col]=sample(x+dx,z+dz);verts.push(...pt);cs.push(...col);alpha=Math.max(alpha,col[3]);}}
 if(alpha<.09)continue;const p=patch(X0+2,Z0+2),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(cs,4));geo.computeVertexNormals();p.add(new T.Mesh(geo,sediment));}
 // Wear follows two actual destinations: north to the fuel reserve, and south
 // past the keep to the first working mill on the old launch incline.
 const ruts=new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 for(const path of [[[151,74],[147.8,76.8],[147.8,81.4],[150.4,84.8],[150.8,87.2],[150.8,90],[151.6,93.7],[153.1,96.7],[154.9,98.6]],[[145,88],[145.6,91.5],[148.2,92],[151.5,92.2]],[[151.8,95],[156.2,96.9],[159.7,99.5],[163,102.2]]]){
 for(let j=1;j<path.length;j++){const [x,z]=path[j-1],[u,v]=path[j],L=Math.hypot(u-x,v-z),N=Math.ceil(L*2),xv=(v-z)/L,zv=(x-u)/L;
 const p=patch((x+u)/2,(z+v)/2),verts=[],colors=[],tint=new T.Color();
 for(let n=0;n<N;n++)for(let k=0;k<4;k++)for(const [di,dj]of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){const t=(n+di)/N,l=(k+dj-2)*.65,A=x+(u-x)*t+xv*l,B=z+(v-z)*t+zv*l;
 tint.setHex(Math.abs(l)<.4?0xa29479:0x877f70);verts.push(A,ground(A,B)+.025,B);colors.push(...tint.toArray(),Math.abs(l)>1?.02:.66);}
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,4));geom.computeVertexNormals();p.add(new T.Mesh(geom,ruts));}}
 // Several narrow, worn granite beds form the inclined plane, with a broken
 // course at the tide line. Fine cross joints run perpendicular to the hull.
 // Bake continuous height-following strips; no square decal, no floating ties.
 const bedMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 function ribbons(start,end,profile,colors,material=bedMat){
 for(let lo=start;lo<end;lo+=3){const hi=Math.min(end,lo+3),steps=Math.ceil((hi-lo)*3),P=slipPoint((lo+hi)/2,0),p=patch(...P),V=[],C=[],color=new T.Color();
 for(let i=0;i<steps;i++)for(let j=0;j<profile.length-1;j++)for(const [di,dj]of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){
 const t=lo+(hi-lo)*(i+di)/steps,k=j+dj,ends=Math.min(1,Math.max(.34,(end-t)/2.8)),n=(profile[k]+(Math.abs(profile[k])>1.5?.11*Math.sin(t*.84+k):0))*ends;
 const [x,z]=slipPoint(t,n),joint=(t+.16)%1.59<.17,raised=Math.abs(n)>.72&&Math.abs(n)<1.16;
 const h=ground(x,z)+.06+(raised?.075:0);
 color.setHex(colors[j]).multiplyScalar((joint?.75:.98)+hash(Math.floor(t*2),j)*.07);
 V.push(x,h,z);C.push(...color.toArray());}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(V,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.computeVertexNormals();const b=new T.Mesh(geo,material);b.receiveShadow=true;p.add(b);
 }}
 ribbons(-2.8,29.3,[-1.65,-1.19,-.96,-.77,-.53,.53,.77,.96,1.19,1.65],
 [0x89785c,0x423f3a,0x737574,0xc0aa86,0xb6a484,0xc0aa86,0x737574,0x423f3a,0x89785c]);
 // Cast expansion joints across the skid floor and diagonal brass scuff bars
 // betray the uninterrupted downhill pull even at ordinary play distance.
 for(let j=0;j<12;j++){const t=-1+j*2.4,pp=slipPoint(t,0),p=patch(...pp);
 for(const side of [-1,1]){const l=slipPoint(t-.20,side*.22),r=slipPoint(t+.21,side*.72);
 spar(p,[l[0],ground(...l)+.105,l[1]],[r[0],ground(...r)+.105,r[1]],.07,.09,brass);}}
 // Short retaining segments on the blocked upper face expose a drop at the
 // working end; the stone battered faces step down toward the open gate.
 for(let j=0;j<6;j++)for(const side of [-1,1]){const t=-2+j*1.66,[x,z]=slipPoint(t,side*2.5);
 if(m.isWalkable(x|0,z|0))continue;const p=patch(x,z),gnd=ground(x,z),H=1.05-j*.085;
 box(p,x,gnd+H*.4,z,1.5,H,.46,j%3===1?ivory:sand).rotation.y=-.348;
 box(p,x,gnd+H*.93,z,1.54,.14,.53,dark).rotation.y=-.348;}
 // A low, parallel towpath peels away outside the slip gate and ends at the
 // *door*, not the middle, of the mill. Sandy gravel between irregular kerbs.
 const service=KEEL_SERVICE_WAY;
 const roadMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-2});
 for(let q=1;q<service.length;q++){const [x,z]=service[q-1],[u,v]=service[q],L=Math.hypot(u-x,v-z),nx=(v-z)/L,nz=(x-u)/L,p=patch((x+u)/2,(z+v)/2),V=[],C=[],color=new T.Color(),N=Math.ceil(L*2.5);
 for(let j=0;j<N;j++)for(let k=0;k<3;k++)for(const [di,dj]of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){const f=(j+di)/N,l=[-.67,-.47,.47,.67][k+dj],a=x+(u-x)*f+nx*l,b=z+(v-z)*f+nz*l;
 color.setHex(k===1?0xb79565:0x847456).multiplyScalar(.91+.13*hash(q,j+di));V.push(a,ground(a,b)+.047,b);C.push(...color.toArray());}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(V,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.computeVertexNormals();p.add(new T.Mesh(geo,roadMat));}
 // Massive worn slip blocks on the quay, and their shorn steel tether rings.
 for(const [x,z]of [[145.3,90.6],[152.9,91.5],[153.65,95.4]]){const p=patch(x,z),y=ground(x,z);box(p,x,y+.21,z,.83,.42,.80,sand);const ring=new T.Mesh(new T.TorusGeometry(.27,.08,6,10),brass);ring.position.set(x,y+.56,z);ring.rotation.y=.21;p.add(ring);}
 }
 g.visible=show;if(!show)return;
 for(const p of g.children){const xy=p.userData.at,sec=p.userData.name&&sitePlots.find(v=>v.name===p.userData.name);p.userData.plotId=sec?.id;p.visible=!sec?.tier&&sources.some(v=>Math.hypot(v.x-xy[0],v.z-xy[1])<v.radius);}
}
