import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// Original Iron Rain history; the documented cove, not the other settlement
// south of it. Keep surveyed grass, coast, hard west boundary and gates intact.
import {TILE} from './config.js';
export const saddleStory='The dispatch riders never came home. Their empty saddle stands above the cove. A sunken post road leads to their two old supply mills.';
const gates=[[63,105],[58,114],[74,113],[65,122]],parts=[];
for(const[i,line]of [[[57,105],[71,105]],[[56,109],[57,109],[57,111],[58,111],[58,118],[56,118],[56,119]],[[74,110],[74,114],[78,114]],[[59,122],[76,122]]].entries()){
 const tiles=[line[0]];for(const[X,Z]of line.slice(1)){let[x,z]=tiles.at(-1);while(x!==X||z!==Z){x+=Math.sign(X-x);z+=Math.sign(Z-z);tiles.push([x,z]);}}
 const gi=tiles.findIndex(a=>String(a)===String(gates[i]));for(let j=0;j<tiles.length;){const s=j,g=j===gi;j++;if(!g){const d=tiles[j]&&[tiles[j][0]-tiles[s][0],tiles[j][1]-tiles[s][1]];while(j<tiles.length&&j!==gi&&j-s<4&&tiles[j][0]-tiles[j-1][0]===d[0]&&tiles[j][1]-tiles[j-1][1]===d[1])j++;}
 parts.push({name:['Cairn','Cove','Dispatch','Stable'][i]+(g?' arch':' remnant '+(s+1)),i,gate:g?gates[i]:null,wardGate:gates[i],wardTiles:tiles.slice(Math.max(0,gi-4),gi+5),tiles:tiles.slice(s,j)});}}
export function saddlePlots(m,plots){for(const[id,x,z]of [[5,65,107],[11,60,113],[17,72,114],[19,66,119]]){const p=plots.find(p=>p.kind==='tower'&&p.id===id);if(p)Object.assign(p,{x,z,cx:x+1,cz:z+1});}
 let id=Math.max(0,...plots.map(p=>p.id))+1;for(const a of parts){const tiles=a.tiles.filter(([x,z])=>m.isWalkable(x,z));if(!tiles.length)continue;const[x,z]=tiles[tiles.length>>1],d=[[0,1],[1,0],[-1,0],[0,-1]][a.i];
 plots.push({...a,tiles,id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,x,z,cx:x+.5,cz:z+.5,size:1,anchor:[x,z],arch:a.gate?tiles:[],wallWalk:a.gate?[]:tiles.filter(([x,z])=>m.isWalkable(x+d[0],z+d[1])).map(([x,z])=>[x,z,...d]),tier:0,paid:0,branch:null});}return plots;}
const road=[[[64.1,100.7],[63.5,105.5],[63.8,107.8],[63.5,110.1],[62.7,112.9],[64.2,115.5],[65.8,117.1],[65.4,120],[65.5,122.5],[66.3,125.8]],[[55.6,114.8],[58.5,114.5],[60.6,113.9],[62.7,112.9]],[[64.2,115.5],[66.6,116.7],[69.4,116.55],[71.7,115.2],[73.0,113.5],[74.5,113.5],[78.0,111.7],[81.1,108.6],[83.4,105.8]]];
const dist=(x,z)=>{let best=1e4;for(const l of road)for(let i=1;i<l.length;i++){const[a,b]=l[i-1],[c,d]=l[i],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));best=Math.min(best,(x-a-u*t)**2+(z-b-v*t)**2);}return best;};
export function gradeSaddle(m){m.emptySaddle=true;for(let z=96;z<133;z++)for(let x=48;x<=87;x++){const k=m.idx(x,z),tile=m.tiles[k];if(tile===TILE.WATER||tile===TILE.SHALLOW)continue;
 const f=Math.max(0,Math.min(1,(x-48)/5,(87-x)/5,(z-96)/5,(133-z)/5)),knoll=Math.exp(-((x-72.4)**2/32+(z-109.1)**2/26)),lower=Math.exp(-((x-63.2)**2/36+(z-120.4)**2/24));
 const hummock=(X,Z,A,B)=>Math.exp(-((x-X)**2/A+(z-Z)**2/B));
 m.ledgeH[k]+=f*(3.65*hummock(59.0,122,14,25)+3.17*hummock(71.1,121.9,12,19)+.24*hummock(65.5,122.3,8,29)+.68*hummock(65.4,126.3,23,9)+4.50*knoll+1.38*Math.exp(-((x-57)**2/33+(z-109)**2/32))+.87*lower-.46*Math.exp(-dist(x+.5,z+.5)/2.4));
 // Only an existing blocked stand under the monument becomes its stone base.
 if(tile===TILE.FOREST&&x>=71&&x<=75&&z>=108&&z<=110){m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=.44;}}}
export function saddleWear(x,z,old){if(x<50||x>86||z<96||z>131)return old;const d=dist(x+.5,z+.5),mott=.82+.12*Math.sin(x*1.4+z*.81)+.06*Math.sin(z*2.1-x*.86);return Math.max(old,.70*mott*Math.exp(-d/1.56));}
export function syncSaddle(a,T,vis){
 const sitePlots=landmarkPlots(a.game,a.map,'defended-west-cove');const g=a.game;if(!a.terrain||!g.emptySaddle)return;let root=a.terrain.userData.emptySaddle;const show=landmarkInSight(a.map,'defended-west-cove',vis);if(!show||!vis.some(v=>Math.abs(v.x-68)<v.radius+19&&Math.abs(v.z-113)<v.radius+18)){if(root)root.visible=false;return;}
 if(!root){root=new T.Group();a.terrain.add(root);a.terrain.userData.emptySaddle=root;const M=c=>new T.MeshStandardMaterial({color:c,roughness:.82,side:T.DoubleSide}),stone=M(0x737a70),chalk=M(0xcbbfa2),bronze=M(0x677f72),bronzelight=M(0x98a48c),red=M(0xad5544),wood=M(0x896e51),dark=M(0x394950),gold=M(0xb69b68);
 const H=(x,z)=>a.map.groundY(x,z),G=(x,z,name)=>{const q=new T.Group();root.add(q);q.position.set(x,H(x,z),z);q.userData.at=[x,z];q.userData.name=name;return q;};
 const mesh=(q,geo,x,y,z,m)=>{const e=new T.Mesh(geo,m);q.add(e);e.position.set(x,y,z);e.castShadow=e.receiveShadow=true;return e;},box=(q,x,y,z,w,h,d,m)=>mesh(q,new T.BoxGeometry(w,h,d),x,y,z,m);
 function beam(q,A,B,r,R,m){const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a),c=a.lerp(b,.5),o=mesh(q,new T.CylinderGeometry(R,r,v.length(),7),c.x,c.y,c.z,m);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
 function ovoid(q,x,y,z,w,h,d,m){const o=mesh(q,new T.SphereGeometry(1,10,7),x,y,z,m);o.scale.set(w,h,d);return o;}
 for(const p of saddlePlots(a.map,[])){const q=G(p.cx,p.cz,p.name);for(const [i,[x,z]]of p.tiles.entries()){const A=x+.5-q.position.x,B=z+.5-q.position.z,Y=H(x+.5,z+.5)-q.position.y;box(q,A,Y+.19,B,.93,.38,.75,stone);box(q,A-.11,Y+.49,B,.71,.21,.68,chalk);if(!i)box(q,A+.21,Y+(p.gate?.36:.71),B,.31,p.gate?.64:1.11,.46,p.gate?gold:bronze);}}
 // Riderless life-size memorial at a heroic scale. Leg joints, raised hoof,
 // ears, arched neck, empty stirrups and saddle are distinct silhouettes.
 const h=G(72.7,109.5);h.rotation.y=-.28;h.scale.setScalar(1.16);box(h,0,.24,0,4.74,.48,2.74,stone);box(h,0,.58,0,4.28,.23,2.43,chalk);
 box(h,-.1,.74,.04,3.75,.12,2.01,stone);ovoid(h,0,2.75,0,1.69,.80,.66,bronze);ovoid(h,-.83,2.73,0,.89,.89,.67,bronze);
 for(const s of [-1,1]){const z=.42*s;
 const j1=[-.97,2.65,z],j2=[-1.44,1.61,z],j3=[-1.18,1.21,z],j4=[-1.42,.83,z];beam(h,j1,j2,.36,.23,bronze);beam(h,j2,j3,.24,.13,bronzelight);beam(h,j3,j4,.15,.13,bronze);box(h,-1.39,.82,z,.38,.18,.30,dark);
 const up=s>0,A=[1.00,2.7,z],B=up?[1.69,2.10,z]:[.99,1.69,z],C=up?[1.49,1.74,z]:[.93,.91,z];beam(h,A,B,.32,.18,bronze);beam(h,B,C,.19,.125,bronzelight);box(h,C[0]+.02,C[1]-.08,z,.37,.19,.29,dark);}
 const n=ovoid(h,1.14,3.42,0,.55,1.0,.49,bronze);n.rotation.z=.44;
 const head=ovoid(h,1.55,4.12,-.015,.61,.49,.40,bronzelight);head.rotation.z=-.29;
 const muzzle=ovoid(h,2.05,3.91,0,.52,.31,.36,bronze);muzzle.rotation.z=-.30;
 for(const s of [-1,1]){const ear=mesh(h,new T.ConeGeometry(.145,.61,5),1.46,4.67,s*.19,bronze);ear.rotation.z=.18;
 mesh(h,new T.SphereGeometry(.089,7,5),1.73,4.21,s*.36,dark);mesh(h,new T.SphereGeometry(.065,6,4),2.36,3.99,s*.22,dark);}
 for(let j=0;j<5;j++){const t=j/4;ovoid(h,.54+t*.63,3.20+t*1.01,-.02,.23,.37,.25,dark);}
 beam(h,[-1.53,2.93,-.03],[-2.01,2.34,-.12],.24,.29,dark);beam(h,[-2.01,2.34,-.12],[-2.22,1.61,-.19],.31,.11,dark);
 const blanket=ovoid(h,-.14,3.37,.02,.80,.34,.72,red);for(const s of [-1,1]){box(h,-.09,3.13,s*.62,.98,.52,.12,red);beam(h,[-.10,3.26,s*.66],[-.10,2.73,s*.73],.045,.045,gold);const stir=mesh(h,new T.TorusGeometry(.17,.05,5,8),-.1,2.61,s*.73,gold);stir.scale.y=1.22;}
 ovoid(h,-.11,3.65,0,.56,.22,.55,wood);box(h,-.52,3.73,-.01,.14,.33,.8,wood).rotation.z=-.22;
 // The far-side reins dip from the brass bit to the vacant saddle and
 // the loose strap falls on the near side; the seat is intentionally empty.
 for(const s of [-1,1]){beam(h,[2.13,3.78,s*.30],[.86,3.12,s*.51],.041,.041,gold);beam(h,[.86,3.12,s*.51],[-.04,3.53,s*.54],.042,.042,wood);}
 // A ring of engraved dispatch stones and incomplete horse stalls lines the
 // keep's inland fallback. No pre-equipped stable, garrison or free tower.
 for(const [x,z,ang,sz]of [[70.1,108.3,-.41,.94],[71.3,107.8,-.19,1.09],[73.0,108,0,1.14],[74.7,109.3,.21,.94],[74.1,110.5,.50,.95],[71.8,111,.56,.89]]){
 if(a.map.isWalkable(x|0,z|0))continue;const p=G(x,z);p.rotation.y=ang;box(p,0,.19,0,.93,.38,.65,stone);box(p,0,.66,0,.64,.83,.34,chalk);box(p,0,.72,.19,.39,.09,.04,bronze);mesh(p,new T.SphereGeometry(.115,6,4),0,.90,.19,red);}
 const rack=G(56.1,108.3);box(rack,0,.21,0,2.55,.42,1.23,stone);for(const x of [-.99,.99])box(rack,x,1.31,0,.24,2.22,.27,wood);box(rack,0,2.32,0,2.48,.25,.38,wood);for(let i=0;i<3;i++){const s=mesh(rack,new T.TorusGeometry(.28,.065,6,10,Math.PI*1.69),i*.58-.56,1.74,.10,bronze);s.rotation.z=-1.07;}
 // The semicircular mounting steps on the slope point at the western cove;
 // the marching road descends to the actual mill doors, not into the sea.
 for(let j=0;j<3;j++)for(let i=0;i<13;i++){if((i===4&&j===0)||i===8)continue;const t=.34+i*.18,R=2.33+j*.63,x=72.4+R*Math.cos(t),z=109.2+R*Math.sin(t);if(dist(x,z)<1.5)continue;
 const q=G(x,z);box(q,0,.12,0,.66,.24,.49,(i+j)%4?stone:chalk).rotation.y=-t-Math.PI/2;}
 // The mills started as pasture buildings, not forts. Unclaimed box stalls
 // stay within those very plots and disappear individually on purchase.
 for(const [x,z,id]of [[64,126,8],[67,126,18]]){const q=G(x,z);q.userData.stablePlot=id;
 box(q,0,.10,0,1.93,.19,1.68,stone);for(const s of [-1,1]){box(q,s*.78,.83,-.63,.19,1.47,.21,wood);box(q,s*.78,.55,.64,.17,.93,.19,wood);
 beam(q,[s*.77,.90,-.62],[s*.77,.75,.68],.094,.094,wood);}
 box(q,0,1.47,-.64,1.76,.22,.19,wood);const beamcap=box(q,0,1.63,-.59,1.86,.12,.31,chalk);beamcap.rotation.z=-.05;
 box(q,0,.47,.59,1.15,.40,.20,wood);box(q,0,.68,.59,1.11,.09,.23,bronzelight);}
 // Pale cobble fan in front of the Stable arch. A shallow oval trough and
 // a half-ruined farrier's screen are backed by the forest, while the open
 // centre of the post road remains maneuverable.
 const tr=G(57.4,121.1);const rim=mesh(tr,new T.CylinderGeometry(1,1,.50,12),0,.34,0,stone);rim.scale.set(1.61,1,.58);
 const water=mesh(tr,new T.CylinderGeometry(1,1,.065,12),0,.615,0,bronze);water.scale.set(1.37,1,.39);
 box(tr,-.86,.78,-.3,.55,1.56,.6,stone);beam(tr,[-.88,1.32,-.29],[-.88,1.32,.15],.104,.104,bronzelight);
 for(let j=0;j<3;j++)for(let i=0;i<12;i++){if((j+i)%7===0)continue;const t=.12+i*.21,r=2.21+j*.51,x=65.3+r*Math.cos(t),z=119.1+r*Math.sin(t);
 if(!a.map.isWalkable(x|0,z|0))continue;const q=G(x,z);box(q,0,.054,0,r*.155,.107,.34,(j+i)%5===0?bronzelight:stone).rotation.y=-t-Math.PI/2;}
 // A wind-sheared shelter on each mill footprint makes one common lee yard.
 for(const [x,z,id]of [[63.98,126.16,8],[66.98,126.16,18]]){const q=G(x,z);q.userData.stablePlot=id;
 for(const a of [-1,1]){box(q,a*.96,1.14,.83,.20,2.25,.24,wood);box(q,a*.96,1.46,-.84,.22,2.92,.25,dark);}
 for(let k=0;k<5;k++){const p=box(q,k*.49-.98,2.53,(k===4?.24:0),.56,.18,k===4?1.60:2.19,k%2?wood:dark);p.rotation.x=.31;}
 for(let j=0;j<3;j++)box(q,0,.62+j*.49,-.84,2.11,.31,.16,wood);}
 // Tilted strata flank the Stable cut. The low exposed edges follow the ground;
 // they never enclose a plot or introduce a new traversability boundary.
 for(const side of [-1,1])for(let j=0;j<8;j++){const z=118.9+j*.93,x=65.55+side*(3.05+Math.pow((z-122.45)/3.4,2)*1.33);
 if(dist(x,z)<2.1)continue;const q=G(x,z);for(let k=0;k<3;k++){
 const o=mesh(q,new T.DodecahedronGeometry(1,0),side*k*.32,.11+k*.13,0,k===0?stone:k===1?M(0x83816b):M(0x777a57));o.scale.set(.68,.31+k*.14,.79);o.rotation.set(.05,j*.72,-side*.18);}}
 // Two broken wheel grooves follow the ground instead of continuous rows of
 // paved kerbs. Windblown gaps leave the track quiet away from steep pitches.
 const earth=M(0x8a795b),dust=M(0xa29572),silt=M(0x736b52);
 for(const [li,l]of road.entries())for(let j=1;j<l.length;j++){const[x,z]=l[j-1],[X,Z]=l[j],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),nx=dz/L,nz=-dx/L,q=G((X+x)/2,(Z+z)/2),n=Math.ceil(L/.42);
 for(const sign of [-1,1]){const pts=[],idx=[];for(let i=0;i<=n;i++){const t=i/n,A=x+t*dx,B=z+t*dz,v=.49+.065*Math.sin(A*1.1+B*.76+sign),width=.12+.03*Math.sin(B*2+sign);
 for(const edge of [-1,1]){const v2=sign*v+width*edge,xx=A+nx*v2,zz=B+nz*v2;pts.push(xx-q.position.x,H(xx,zz)-q.position.y+.055,zz-q.position.z);}
 if(i>0&&(j*13+li*3+i*5+(sign>0?1:0))%13>1){const k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k);}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();q.add(new T.Mesh(geo,[earth,dust,silt][(li+j+(sign>0?1:0))%3]));}}

 }
 root.visible=true;for(const q of root.children){const[x,z]=q.userData.at,p=q.userData.name&&sitePlots.find(p=>p.name===q.userData.name);q.userData.plotId=p?.id;const stable=q.userData.stablePlot&&sitePlots.find(b=>b.id===q.userData.stablePlot&&b.kind==='mill');q.visible=(!stable?.tier||stable.ruined)&&(!p?.tier||p.ruined)&&vis.some(s=>Math.hypot(s.x-x,s.z-z)<s.radius);}
}
