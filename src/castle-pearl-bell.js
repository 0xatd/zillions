import {portageWear,syncPortage} from './castle-pearl-portage.js';
import {pondSurveyOwner} from './castle-pond-survey.js';
// Southwest: preserve the registered pond shelf, western step, separated income annex and source waterways.
// The pearl divers and their bell are Iron Rain fiction; no photographed player towers are copied.
import {TILE} from './config.js';
export const caissonStory='A diver was still inside when the west shelf evacuated. Her great bronze diving bell waits on its derrick above the pearl pond.';
const gates=[[79,223],[90,228],[109,230]],parts=[];
for(const[i,line]of [[[79,213],[79,230],[84,230]],[[85,228],[95,228]],[[102,230],[116,230]]].entries()){
 const tiles=[line[0]];for(const[X,Z]of line.slice(1)){let[x,z]=tiles.at(-1);while(x!==X||z!==Z){x+=Math.sign(X-x);z+=Math.sign(Z-z);tiles.push([x,z]);}}
 const gi=tiles.findIndex(a=>String(a)===String(gates[i]));for(let j=0;j<tiles.length;){const s=j,g=j===gi;j++;if(!g){const d=tiles[j]&&[tiles[j][0]-tiles[s][0],tiles[j][1]-tiles[s][1]];while(j<tiles.length&&j!==gi&&j-s<4&&tiles[j][0]-tiles[j-1][0]===d[0]&&tiles[j][1]-tiles[j-1][1]===d[1])j++;}
 parts.push({name:['Portage','Pearl','Reed'][i]+(g?' arch':' remnant '+(s+1)),i,gate:g?gates[i]:null,wardGate:gates[i],wardTiles:tiles.slice(Math.max(0,gi-4),gi+5),tiles:tiles.slice(s,j)});}}
export function caissonPlots(m,plots){for(const[id,x,z]of [[11,81,220],[12,83,224],[13,91,225],[15,109,227]]){const p=plots.find(p=>p.kind==='tower'&&p.id===id);if(p)Object.assign(p,{x,z,cx:x+1,cz:z+1});}
 for(const[id,x,z] of [[6,102,246],[10,94,216],[17,96,221]]){const p=plots.find(p=>p.id===id);if(p)Object.assign(p,{x,z,cx:x+1,cz:z+1});}
 let id=Math.max(0,...plots.map(p=>p.id))+1;for(const a of parts){const tiles=a.tiles.filter(([x,z])=>m.isWalkable(x,z));if(!tiles.length)continue;const[x,z]=tiles[tiles.length>>1],d=[[1,0],[0,-1],[0,-1]][a.i];
 plots.push({...a,tiles,id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,x,z,cx:x+.5,cz:z+.5,size:1,anchor:[x,z],arch:a.gate?tiles:[],wallWalk:a.gate?[]:tiles.filter(([x,z])=>m.isWalkable(x+d[0],z+d[1])).map(([x,z])=>[x,z,...d]),tier:0,paid:0,branch:null});}return plots;}

const ways=[[[73,224],[79.5,223.5],[83,223.1],[86,222.2],[88.4,224.2],[92,224.9],[95.7,225.6],[98.6,225.4],[103.3,225.5],[106.8,227.8],[109.5,230.5],[109.6,234.5],[106.1,240.4],[103,246.4]],[[88.4,224.2],[89.1,226.0],[90.5,228.5],[90.8,231.9]]];
function roadDist(x,z){let D=100;for(const line of ways)for(let j=1;j<line.length;j++){let [a,b]=line[j-1],[c,d]=line[j],u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));D=Math.min(D,Math.hypot(x-a-t*u,z-b-t*v));}return D;}
export function caissonWear(x,z,old){if(x<72||x>113||z<214||z>250)return old;return Math.max(portageWear(x,z,old),.76*Math.exp(-(roadDist(x+.5,z+.5)**2)/1.55));}
export function gradeCaisson(m){m.pearlBell=true;/* Leave recorded shelf heights and all tile classifications intact. */}
export function syncCaisson(a,T,vis){const g=a.game;if(!a.terrain||!g.pearlBell)return;syncPortage(a,T,vis);let root=a.terrain.userData.pearlBell;const show=pondSurveyOwner(g,a.map.sites,a.myHero?.())==='played-SW';if(!show||!vis.some(v=>Math.abs(v.x-95)<v.radius+23&&Math.abs(v.z-228)<v.radius+20)){if(root)root.visible=false;return;}
 if(!root){root=new T.Group();a.terrain.add(root);a.terrain.userData.pearlBell=root;const M=c=>new T.MeshStandardMaterial({color:c,roughness:.79,side:T.DoubleSide}),stone=M(0x616e70),chalk=M(0xaaad98),bronze=M(0x4f9389),brass=M(0xc6a266),wood=M(0x896747),dark=M(0x34474b),gold=M(0xc5ac73),yellow=M(0xd5af5a),rope=M(0x433f30);
 const H=(x,z)=>a.map.groundY(x,z),G=(x,z,name)=>{const q=new T.Group();root.add(q);q.position.set(x,H(x,z),z);q.userData.at=[x,z];q.userData.name=name;return q;};
 const mesh=(q,geo,x,y,z,m)=>{const e=new T.Mesh(geo,m);q.add(e);e.position.set(x,y,z);e.castShadow=e.receiveShadow=true;return e;},box=(q,x,y,z,w,h,d,m)=>mesh(q,new T.BoxGeometry(w,h,d),x,y,z,m);
 function beam(q,A,B,r,R,m){const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a),c=a.lerp(b,.5),o=mesh(q,new T.CylinderGeometry(R,r,v.length(),7),c.x,c.y,c.z,m);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
 function ovoid(q,x,y,z,w,h,d,m){const o=mesh(q,new T.SphereGeometry(1,10,7),x,y,z,m);o.scale.set(w,h,d);return o;}
 for(const p of caissonPlots(a.map,[])){const q=G(p.cx,p.cz,p.name);for(const [i,[x,z]]of p.tiles.entries()){const A=x+.5-q.position.x,B=z+.5-q.position.z,Y=H(x+.5,z+.5)-q.position.y;box(q,A,Y+.19,B,.93,.38,.75,stone);box(q,A-.11,Y+.49,B,.71,.21,.68,chalk);if(!i)box(q,A+.21,Y+(p.gate?.36:.71),B,.31,p.gate?.64:1.11,.46,p.gate?gold:bronze);}}

 // The derrick straddles an existing unwalkable pond rim, not the ground of the court.
 const q=G(98.6,227.8),rig=[[-2.25,-1.3],[1.38,-1.03],[-.54,2.52]];
 const foot=(x,z)=>H(x+98.6,z+227.8)-q.position.y;
 for(const[x,z]of rig){const y=foot(x,z);box(q,x,y+.19,z,1.10,.39,1.06,stone);beam(q,[x,y+.36,z],[x*.65,5.16,z*.65],.27,.19,wood);beam(q,[x*.85,1.96,z*.85],[x*.65,5.19,z*.65],.15,.12,brass);}
 beam(q,[-1.64,5.16,-.85],[1.32,5.16,1.17],.28,.28,dark);beam(q,[-1.15,4.85,-.70],[.15,6.88,2.18],.26,.20,wood);
 beam(q,[.15,6.88,2.18],[1.92,4.80,2.17],.18,.15,bronze);beam(q,[1.92,4.80,2.17],[.97,2.06,-.78],.17,.17,wood);
 const ring=(gp,x,y,z,r,th,m,angle=0)=>{const mesh1=mesh(gp,new T.TorusGeometry(r,th,7,24),x,y,z,m);mesh1.rotation.x=angle;return mesh1;};
 ring(q,.15,6.76,2.15,.36,.13,brass);beam(q,[.15,6.54,2.20],[.15,5.80,2.20],.070,.070,rope);
 const bell=G(98.75,230);bell.position.y=q.position.y;const cap=mesh(bell,new T.SphereGeometry(1,20,9,0,Math.PI*2,0,Math.PI*.50),0,3.87,0,yellow);cap.scale.set(1.48,1.18,1.48);
 mesh(bell,new T.CylinderGeometry(1.49,1.73,1.36,20,1,true),0,3.20,0,bronze);
 for(const[y,r]of [[2.52,1.77],[2.72,1.69],[3.88,1.49],[4.25,1.40]])ring(bell,0,y,0,r,.115,brass,Math.PI/2);
 for(let k=0;k<8;k++){let t=k*Math.PI/4,u=Math.sin(t),v=Math.cos(t);beam(bell,[u*1.71,2.61,v*1.71],[u*1.46,3.88,v*1.46],.066,.066,brass);
 const dial=ring(bell,u*1.56,3.38,v*1.56,.31,.092,yellow);dial.rotation.y=t;const eye=mesh(bell,new T.SphereGeometry(.30,8,6),u*1.55,3.38,v*1.55,dark);}
 ring(bell,0,5.26,0,.36,.12,brass);beam(bell,[0,5.57,0],[0,5.80,0],.085,.085,dark);
 // The waterline is visible under the bell. Follow the bank with low curved landing
 // planks clamped to ground, rather than filling the pond or connecting the annex.
 for(let k=0;k<22;k++){let t=2.86+k*.085,X=99.7+3.95*Math.cos(t),Z=232.2+5.14*Math.sin(t);
 const p=G(X,Z);const deck=box(p,0,.10,0,1.06,.20,.36,k%4?wood:brass);deck.rotation.y=-t;
 if(k%4===0){box(p,0,.58,0,.19,1.15,.20,wood);ring(p,0,.97,.13,.15,.045,brass);}}
 // A curved shelldrying bank carries abandoned oyster baskets at the foot of the
 // transfer crane. The distant annex's two racks vanish only on its paid mill.
 for(const[x,z,id]of [[96.3,227,0],[95.6,229,0],[101.9,246.2,6],[103.1,247.2,6]]){const r=G(x,z);r.userData.annex=id;
 for(const a of [-.70,.70])for(const b of [-.40,.40])box(r,a,.53,b,.13,1.04,.14,wood);box(r,0,.79,0,1.73,.15,1.06,wood);
 for(let i=0;i<5;i++){let sh=ovoid(r,(i%3-.85)*.42,.97,(i%2-.5)*.41,.26,.15,.30,i%2?chalk:bronze);sh.rotation.z=-.29;}}
 for(const[x,z] of [[97,230],[97.3,231.5],[97.15,233.4],[99.9,234.3],[100.1,230.2],[101.3,233.0]]){const r=G(x,z);for(let j=0;j<5;j++){const X=.17*Math.sin(j*2),Z=.18*Math.cos(j*2);beam(r,[X,-.04,Z],[X+.10,.65+.15*(j%3),Z+.11],.039,.02,bronze);}}
 for(const line of ways)for(let j=1;j<line.length;j++){const[A,B]=line[j-1],[C,D]=line[j],u=C-A,v=D-B,L=Math.hypot(u,v);for(let i=0;i<L;i+=1.12){const X=A+u*i/L,Z=B+v*i/L;if(i===0||roadDist(X,Z)>.4)continue;const p=G(X-v*.65/L,Z+u*.65/L);const o=box(p,0,.04,0,.18,.08,.44,wood);o.rotation.y=Math.atan2(u,v)+.03*Math.sin(i);}}}
 root.visible=true;for(const q of root.children){const[x,z]=q.userData.at,p=q.userData.name&&g.plots.find(p=>p.name===q.userData.name);q.userData.plotId=p?.id;const annex=q.userData.annex&&g.plots.find(p=>p.id===q.userData.annex);q.visible=(!annex?.tier||annex.ruined)&&(!p?.tier||p.ruined)&&vis.some(s=>Math.hypot(s.x-x,s.z-z)<s.radius);}
}
