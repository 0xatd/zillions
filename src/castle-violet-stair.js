import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// Original Iron Rain fiction. A seam of violet halite fed three gravity pans.
// The last salters pinned their rakes in the fault and fled down the ash stair.
import {TILE} from './config.js';
export const violetStory='The salters opened a violet seam above three brine terraces. Their last rake still points down the split stair, toward the two salt mills.';
const gates=[[61,341],[52,359],[69,359]],rows=[[60,67,341],[47,53,359],[68,70,359]];
export function violetPlots(m,ps){for(const [id,x,z]of [[8,52,355],[13,60,343],[16,66,344],[17,68,355]]){const p=ps.find(v=>v.id===id&&v.kind==='tower');if(p)Object.assign(p,{x,z,cx:x+1,cz:z+1});}
 let id=1+Math.max(0,...ps.map(p=>p.id));rows.forEach(([a,b,z],wi)=>{const tiles=Array.from({length:b-a+1},(_,j)=>[a+j,z]),inside=wi?-1:1;for(const t of tiles){const [x]=t;if(!m.isWalkable(x,z))continue;const gate=x===gates[wi][0],stem=['Spring','Rake','Ash'][wi];ps.push({id:id++,name:stem+(gate?' door':' curb '+(x-a+1)),x,z,cx:x+.5,cz:z+.5,size:1,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,tiles:[t],anchor:t,wardGate:gates[wi],wardTiles:tiles,gate:gate?t:null,arch:gate?[t]:[],wallWalk:gate?[]:[[x,z,0,inside]],tier:0,paid:0,branch:null});}});return ps;}
const lines=[[[61.3,337.8],[61.55,341.6],[62.5,344],[60.9,346.3],[58.2,347.6],[54.7,348.3],[53.6,351.0],[53.7,353.6],[52.7,356.1],[52.4,359.4],[50.3,360.3],[48,361.0]],
 [[61.1,346.2],[62.4,349.1],[64.9,351.8],[66.6,352.7],[67.9,354.1],[68.4,357.0],[69.4,359.4],[68.4,361.85],[66.7,363.9]]];
function dist(x,z){let best=1e3;for(const l of lines)for(let i=1;i<l.length;i++){const[a,b]=l[i-1],[c,d]=l[i],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));best=Math.min(best,(x-a-t*u)**2+(z-b-t*v)**2);}return best;}
export function gradeViolet(m){m.violetStair=true;for(let z=330;z<=370;z++)for(let x=39;x<=79;x++){const k=m.idx(x,z);if(m.tiles[k]===TILE.WATER)continue;
 const fade=Math.max(0,Math.min(1,(x-39)/6,(79-x)/6,(z-330)/5,(370-z)/6)),shelf=Math.exp(-((x-54.9)**2/57+(z-342.3)**2/35)),step=Math.exp(-((x-70.3)**2/46+(z-349.8)**2/80)),rim=Math.exp(-((z-354.2)**2/4+(x-64.6)**2/86));
 m.ledgeH[k]+=fade*(3.65*shelf+1.29*step*(.35+Math.min(2,Math.max(0,(351-z)/3)))+.89*rim-.60*Math.exp(-dist(x+.5,z+.5)/2.8));
 if(m.tiles[k]===TILE.FOREST&&((x>=48&&x<=59&&z>=339&&z<=344)||(x>=68&&x<=76&&z>=344&&z<=354)||(x>=54&&x<=61&&z>=357&&z<=360))){m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=.53;}}}
export function violetWear(x,z,b){if(x<41||x>77||z<332||z>367)return b;return Math.max(b,.79*Math.exp(-dist(x+.5,z+.5)/4.0));}
export function syncViolet(a,T,vis){
 const sitePlots=landmarkPlots(a.game,a.map,'P21');if(!a.terrain||!a.game.violetStair)return;const g=a.game,show=landmarkInSight(a.map,'P21',vis);let root=a.terrain.userData.violetStair;
 // Before discovery, avoid building a remote saltworks merely because the
 // founding phase is active. Exact per-feature vision remains authoritative.
 if(!show||!vis.some(v=>Math.abs(v.x-60)<v.radius+22&&Math.abs(v.z-349)<v.radius+20)){if(root)root.visible=false;return;}
 if(!root){root=new T.Group();a.terrain.add(root);a.terrain.userData.violetStair=root;const M=(c,opt={})=>new T.MeshStandardMaterial({color:c,roughness:.82,side:T.DoubleSide,...opt}),salt=M(0xd6cfc4),ash=M(0x676068),oxide=M(0x7f5c3f),bronze=M(0xa48051),iron=M(0x435159),mauve=M(0x9e7e9d),purple=M(0x9c739f,{roughness:.39}),violet=M(0xbb97be,{roughness:.39}),water=M(0x75958f,{roughness:.27});
 const H=(x,z)=>a.map.groundY(x,z),G=(x,z,name)=>{const q=new T.Group();q.userData.xy=[x,z];q.userData.name=name;root.add(q);q.position.set(x,H(x,z),z);return q;};
 const mesh=(q,geo,x,y,z,m)=>{const u=new T.Mesh(geo,m);q.add(u);u.position.set(x,y,z);u.castShadow=u.receiveShadow=true;return u;},box=(q,x,y,z,w,h,d,m)=>mesh(q,new T.BoxGeometry(w,h,d),x,y,z,m);
 function beam(q,A,B,r,s,m){const a=new T.Vector3(...A),b=new T.Vector3(...B),d=b.clone().sub(a),pos=a.lerp(b,.5),v=mesh(q,new T.CylinderGeometry(s,r,d.length(),7),pos.x,pos.y,pos.z,m);v.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return v;}
 for(const p of violetPlots(a.map,[])){const q=G(p.cx,p.cz,p.name);box(q,0,.19,0,.99,.39,.73,ash);box(q,.18,.51,0,.46,.35,.65,salt);if(!p.gate){box(q,-.31,.62,.04,.22,1.05,.47,iron);box(q,-.31,1.21,.04,.37,.17,.60,bronze);}else box(q,-.42,.4,0,.15,.65,.55,bronze);}
 // Fractured geode: heavy dark host rock rims a split face with a ladder
 // of milk-white and lavender seams. Interlocking cubic halite, not a row
 // of identical magical spikes. Its hollow face opens toward the lower yard.
 const q=G(55.4,342.2);
 for(const [x,y,z,w,h,d] of [[-3.4,1.29,-.2,2.8,2.8,2.9],[-2.53,2.58,-.76,2.15,2.48,2.3],[.05,2.81,-1.39,3.4,2.6,2.21],[2.25,1.98,-.89,2.29,2.9,1.98],[3.21,.95,.04,1.85,1.66,2.32],[-.68,.51,.72,3.29,1.22,2.0]]){
 const b=mesh(q,new T.DodecahedronGeometry(1),x,y,z,ash);b.scale.set(w*.66,h*.69,d*.69);b.rotation.set(.12,.60+x*.18,.12*x); }
 for(let j=0;j<14;j++){const t=Math.PI*(j+.15)/13.5,x=3.04*Math.cos(t),y=1.14+2.45*Math.sin(t);const b=box(q,x,y,.28,.65,.39,.62,j%3?mauve:salt);b.rotation.z=t-1.4;}
 for(const [x,y,z,w,h,rz]of [[-2.13,1.12,.77,1.04,1.63,.26],[-1.55,1.69,.66,1.12,1.76,.33],[-.66,2.21,.64,1.34,1.96,-.19],[.27,1.45,.99,1.38,1.73,.27],[1.18,1.83,.50,.91,1.41,-.33],[2.06,1.15,.71,.83,1.08,-.24],[-1.05,.82,1.54,.90,1.00,.24]]){
 const group=new T.Group();q.add(group);group.position.set(x,y,z);group.rotation.set(.17,-.23,rz);box(group,0,0,0,w,h,w*.9,purple);box(group,0,h*.45,.04,w+.09,.15,w*.96,salt);box(group,-w*.16,h*.62,-.03,w*.70,h*.27,w*.65,violet);}
 // Exposed stratification bends around the fracture, then takes the eye
 // down a spill of white talus to the first gate; it is not a floating rock.
 for(const [x,z,w,ang]of [[52.7,341.9,2.4,-.53],[54.3,342.9,2.6,-.46],[55.9,343.7,2.34,-.31],[57.7,343.9,1.42,-.22],[58.6,343.4,.94,.18]]){
 const l=G(x,z);for(let i=0;i<3;i++)box(l,0,.18+i*.23,0,w*(1-i*.065),.19,.52,[salt,mauve,ash][i]).rotation.y=ang;}
 // The surveyor's giant forked salt rake remains pinned diagonally into
 // the fault. A recognizable tool silhouette explains the cut at play zoom.
 beam(q,[-2.85,.58,2.08],[2.81,5.56,.33],.16,.11,bronze);beam(q,[1.91,5.37,-.5],[2.81,5.56,.33],.11,.13,iron);
 const fork=G(53.35,343.5);for(let i=0;i<5;i++)beam(fork,[-.83+i*.40,.55,.36],[-.92+i*.4,.19,1.51],.089,.068,iron);beam(fork,[-1.03,.56,.36],[1.01,.56,.36],.137,.137,bronze);
 // Low, broad gravity pans follow the EASTERN ridge in descending steps.
 // The brine surface sits inside clipped octagonal masonry, fed by raised
 // sloped launders. Nothing occupies the mobile gate or its paid tower pads.
 const pans=[[69.3,346.9,1.42],[69.9,350,1.62],[72.2,352.8,1.47]];
 for(const [j,[x,z,r]]of pans.entries()){const p=G(x,z);mesh(p,new T.CylinderGeometry(r*1.12,r*1.27,.58,8),0,.29,0,ash);
 mesh(p,new T.CylinderGeometry(r*1.15,r*1.13,.21,8),0,.68,0,salt);mesh(p,new T.CylinderGeometry(r*.96,r*.96,.095,8),0,.81,0,j===1?mauve:water);
 for(let n=0;n<4;n++){const u=n*1.57+.36,xx=Math.sin(u)*r*.79,zz=Math.cos(u)*r*.79;box(p,xx,.89,zz,.31,.13,.22,salt).rotation.y=u;}
 if(j){const [X,Z,R]=pans[j-1],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),sx=dx/L,sz=dz/L;const A=[sx*r,.79,sz*r],B=[dx-sx*R,H(X,Z)-p.position.y+.97,dz-sz*R];beam(p,A,B,.17,.16,water);for(const sign of [-1,1])beam(p,[A[0]+sz*.2*sign,A[1]+.09,A[2]-sx*.2*sign],[B[0]+sz*.2*sign,B[1]+.09,B[2]-sx*.2*sign],.075,.075,ash);}}
 // Old evaporation beds are incomplete earthen crescents, their lips lower
 // on the southern tail. Leave the open forklift apron untouched.
 for(let j=0;j<3;j++){const [cx,cz,r]=pans[j],q=G(cx,cz);for(let n=0;n<12;n++){
 const ang=-2.7+n*.29,R=r*1.54,x=cx+R*Math.cos(ang),z=cz+R*Math.sin(ang);if(a.map.isWalkable(x|0,z|0))continue;
 const v=box(q,x-cx,H(x,z)-q.position.y+.16,z-cz,.60,.32,.48,n%4?ash:salt);v.rotation.y=-ang-Math.PI/2;}}
 for(const l of lines)for(let j=1;j<l.length;j++){const [x,z]=l[j-1],[X,Z]=l[j],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),nx=dz/L,nz=-dx/L,p=G((x+X)/2,(z+Z)/2),n=Math.ceil(L/.68);
 const vs=[],cs=[],ix=[];for(let i=0;i<=n;i++)for(let k=-3;k<=3;k++){const t=i/n,w=k/3*(1.06+.11*Math.sin(j+i)),A=x+dx*t+nx*w,B=z+dz*t+nz*w;vs.push(A-p.position.x,H(A,B)-p.position.y+.055,B-p.position.z);cs.push(.49,.42,.47,(1-Math.abs(k/3)**2)*.65);const h=i*7+k+3;if(i&&k>-3)ix.push(h-8,h-7,h,h-8,h,h-1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setAttribute('color',new T.Float32BufferAttribute(cs,4));geo.setIndex(ix);p.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})));
 if(j%3!==0)for(let i=0;i<n;i++){const t=(i+.35)/n,w=(j%2?1:-1)*.92,A=x+dx*t+nx*w,B=z+dz*t+nz*w;box(p,A-p.position.x,H(A,B)-p.position.y+.09,B-p.position.z,.31,.17,.51,i%4?ash:salt).rotation.y=Math.atan2(dx,dz);}}
 }
 root.visible=show;if(!show)return;for(const q of root.children){const [x,z]=q.userData.xy,p=q.userData.name&&sitePlots.find(p=>p.name===q.userData.name);q.userData.plotId=p?.id;q.visible=(!p?.tier||p.ruined)&&vis.some(s=>Math.hypot(s.x-x,s.z-z)<s.radius);}
}
