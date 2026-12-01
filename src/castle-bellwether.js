import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// Original Iron Rain history, not recovered CCD geometry or narration.
// The furnace crew swung the last warning bell out over the casting pit.
// When the trench alarms stopped, they barred their two narrow dray passes.
import {TILE} from './config.js';
export const bellStory='The bellfounders cast a warning for a town already gone. Their last bell still hangs over the casting pit; ore carts once climbed from the lower gate.';
const wards=[{label:'Oil Gate',gate:[218,294],coords:[[218,293],[218,294],[218,295]],inside:[1,0]},
{label:'Foundry Gate',gate:[224,302],coords:Array.from({length:14},(_,j)=>[218+j,302]),inside:[0,-1]}];
export function bellPlots(map,plots){
 // Inner faces of the two passes, rather than scattered outside the neck.
 for(const [id,x,z]of [[7,224,291],[11,218,298],[15,218,300],[16,223,300]]){const p=plots.find(t=>t.id===id&&t.kind==='tower');Object.assign(p,{x,z,cx:x+1,cz:z+1});}
 let id=Math.max(...plots.map(p=>p.id))+1;for(const w of wards)for(const [i,tile]of w.coords.entries()){const [x,z]=tile,gate=x===w.gate[0]&&z===w.gate[1];if(!map.isWalkable(x,z))continue;plots.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,name:w.label+(gate?'':' · rivet '+(i+1)),x,z,cx:x+.5,cz:z+.5,size:1,tiles:[tile],anchor:tile,wardGate:w.gate,wardTiles:w.coords,gate:gate?tile:null,arch:gate?[tile]:[],wallWalk:gate?[]:[[x,z,...w.inside]],tier:0,paid:0,branch:null});}return plots;
}
const tow=[[209.2,291.2],[212.7,292.1],[214.6,293.8],[218.5,294.5],[220.1,295.4],[220.3,297.5],[221.4,299.6],[222.8,301.2],[224.5,302.5],[224.6,305.9],[225.1,309.3],[226.7,311.1]];
function dist(x,z){let d=1e6;for(let i=1;i<tow.length;i++){const [a,b]=tow[i-1],[c,e]=tow[i],u=c-a,v=e-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));d=Math.min(d,(x-a-t*u)**2+(z-b-t*v)**2);}return d;}
export function gradeBell(m){m.bellTrench=true;for(let z=279;z<=316;z++)for(let x=199;x<=242;x++){const k=m.idx(x,z);if(m.tiles[k]===TILE.WATER)continue;const f=Math.max(0,Math.min(1,(x-199)/6,(242-x)/5,(z-279)/6,(316-z)/6));
 const spine=Math.exp(-((x-229-(z-295)*.26)**2/15+(z-295)**2/110)),bank=Math.exp(-((x-216)**2/38+(z-298)**2/38)),shelf=Math.exp(-((x-215)**2/60+(z-292)**2/16));
 m.ledgeH[k]+=f*(3.2*spine+1.75*bank+.95*shelf-.47*Math.exp(-dist(x,z)/3));
 if(m.tiles[k]===TILE.FOREST&&((x>=227&&x<=235&&z>=289&&z<=300)||(x>=213&&x<=217&&z>=296&&z<=300)||(x>=218&&x<=222&&z>=289&&z<=292))){m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=.6;}}}
export function bellWear(x,z,prior){if(x<203||x>238||z<282||z>314)return prior;return Math.max(prior,.75*Math.exp(-dist(x+.5,z+.5)/3.3));}
export function syncBell(a,T,v){
 const sitePlots=landmarkPlots(a.game,a.map,'P18');
 const g=a.game;if(!a.terrain||!g.bellTrench)return;
 const show=landmarkInSight(a.map,'P18',v);let root=a.terrain.userData.bellTrench;if(!show&&!root)return;
 if(!root){root=new T.Group();a.terrain.add(root);a.terrain.userData.bellTrench=root;const M=c=>new T.MeshStandardMaterial({color:c,roughness:.83,side:T.DoubleSide}),bone=M(0xddd1aa),weather=M(0xb5a187),iron=M(0x47575b),slate=M(0x70767b),brass=M(0xba783b),verd=M(0x618d83),amber=M(0xf2be69);
 const H=(x,z)=>a.map.groundY(x,z),G=(x,z,n)=>{const q=new T.Group();root.add(q);q.position.set(x,H(x,z),z);q.userData.xy=[x,z];q.userData.name=n;return q;};
 const mesh=(g,geo,x,y,z,m)=>{const p=new T.Mesh(geo,m);g.add(p);p.position.set(x,y,z);p.castShadow=p.receiveShadow=true;return p;},box=(g,x,y,z,w,h,d,m)=>mesh(g,new T.BoxGeometry(w,h,d),x,y,z,m);
 function limb(q,A,B,r,R,m){const a=new T.Vector3(...A),b=new T.Vector3(...B),d=b.clone().sub(a),p=a.lerp(b,.5),v=mesh(q,new T.CylinderGeometry(R,r,d.length(),7),p.x,p.y,p.z,m);v.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return v;}
 for(const p of bellPlots(a.map,[{id:7,kind:'tower'},{id:11,kind:'tower'},{id:15,kind:'tower'},{id:16,kind:'tower'}]).filter(p=>p.ruinSection)){
 const q=G(p.cx,p.cz,p.name);q.rotation.y=p.wardGate[0]===218?Math.PI/2:0;box(q,0,.19,0,.94,.38,.75,slate);box(q,.2,.5,.04,.37,.37,.76,bone);
 if(!p.gate){box(q,-.28,.61,-.08,.22,.99,.67,iron);limb(q,[-.38,.67,.12],[.30,1.06,.12],.10,.07,brass);}else box(q,-.40,.55,0,.14,.62,.67,brass);}
 // A ruptured bell foundry carved into the eastern brow. Three kilns
 // step down the cliff toward the cracked casting pit and leaning sheerlegs.
 // The last shift cast large public warning bells.
 const hearth=(x,z,r,height,broken)=>{const q=G(x,z);mesh(q,new T.CylinderGeometry(r*1.05,r*1.33,.60,8),0,.25,0,slate);
 mesh(q,new T.CylinderGeometry(r*.85,r*1.06,height,8),0,.49+height*.5,0,brass);
 for(const y of [.76,height*.77,height+.39])mesh(q,new T.CylinderGeometry(r*.99,r*1.01,.16,8),0,y,0,iron);
 mesh(q,new T.CylinderGeometry(r*.78,r*.9,.28,8),0,height+.62,0,weather);
 mesh(q,new T.CylinderGeometry(r*.61,r*.61,.12,8),0,height+.77,0,iron);
 box(q,0,1.00,r*.93,.84,1.02,.20,iron);box(q,0,.78,r*1.06,.62,.31,.13,brass);
 if(!broken){mesh(q,new T.CylinderGeometry(.31,.42,1.27,8),r*.6,height+1.25,-r*.4,iron);
 mesh(q,new T.CylinderGeometry(.44,.40,.16,8),r*.6,height+1.93,-r*.4,brass);} };
 hearth(228.9,289.7,1.35,2.60,false);hearth(229.5,292.3,1.54,3.73,false);hearth(231.4,294.2,1.38,2.22,true);
 const derrick=G(230.1,298.6);
 for(const s of [-1,1]){
  const A=[s*2.05,.15,-1.0],B=[s*.67,6.55,-.67],C=[s*1.85,.15,2.05];
  limb(derrick,A,B,.31,.22,iron);limb(derrick,C,B,.34,.25,weather);
  for(let j=0;j<4;j++){const t=.10+j*.2,w=2.05-1.38*t,z=-1+t*.33;limb(derrick,[s*w,.15+6.4*t,z],[s*(w-.24),.96+6.4*t,1.55-2.14*t],.108,.10,brass);}
 }
 limb(derrick,[-1.09,6.62,-.68],[1.15,6.62,-.68],.29,.29,weather);
 limb(derrick,[-1.64,.51,2.11],[1.32,7.52,-1.95],.33,.21,iron);
 const line=[[1.32,7.52,-1.95],[.15,6.71,-.73],[-.1,5.35,.10]];
 for(let i=1;i<line.length;i++)limb(derrick,line[i-1],line[i],.069,.06,iron);
 // Freshly cast bronze bell remains tilted at the pit. Dark cavity, broad
 // polished flared mouth, engraved band and clapper read from scouting angle.
 const casting=new T.Group();derrick.add(casting);casting.position.set(-.1,1.7,1.11);casting.rotation.x=1.07;casting.rotation.z=-.32;
 mesh(casting,new T.CylinderGeometry(.68,1.23,1.6,16),0,.74,0,verd);
 mesh(casting,new T.CylinderGeometry(1.25,2.00,1.05,18),0,-.58,0,verd);
 mesh(casting,new T.CylinderGeometry(2.04,2.12,.23,18),0,-1.20,0,brass);
 mesh(casting,new T.CylinderGeometry(1.89,1.89,.07,18),0,-1.34,0,iron);
 limb(casting,[0,-1.34,0],[0,-1.87,0],.12,.26,brass);
 mesh(casting,new T.TorusGeometry(.38,.095,7,12),0,1.78,0,brass);
 limb(derrick,[-.1,5.35,.10],[-.29,3.57,2.17],.06,.05,iron);
 for(let i=0;i<7;i++){const t=.32+i*.43;const block=box(derrick,Math.cos(t)*2.24,.23,1.19+Math.sin(t)*1.99,.9,.46,.67,slate);block.rotation.y=-t;}
 const b=G(227.4,294.2);for(const s of [-1,1]){box(b,s*1.82,2.0,.0,.37,4.08,.47,iron);limb(b,[s*1.8,.18,.8],[s*1.8,2.8,.0],.17,.09,brass);}box(b,0,4.23,0,4.19,.47,.65,iron);limb(b,[0,3.7,0],[0,4.19,0],.15,.15,brass);
 mesh(b,new T.CylinderGeometry(.47,.85,1.38,14),0,2.96,0,brass);mesh(b,new T.CylinderGeometry(.84,1.30,.62,16),0,1.99,0,brass);mesh(b,new T.CylinderGeometry(1.30,1.34,.15,16),0,1.61,0,amber);mesh(b,new T.CylinderGeometry(1.18,1.18,.08,16),0,1.52,0,iron);limb(b,[0,1.60,0],[0,1.14,0],.08,.23,brass);
 // A narrow working towpath skirts the actual keep footprint; graded timber
 // steps vary with the descent. Its path leads to the lower ore hoist.
 for(let j=1;j<tow.length;j++){const[x,z]=tow[j-1],[X,Z]=tow[j],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),nx=dz/L,nz=-dx/L,q=G((x+X)/2,(z+Z)/2),loc=(x,z,l)=>[x-q.position.x,H(x,z)-q.position.y+l,z-q.position.z];const n=Math.ceil(L/.7);
 for(let i=0;i<n;i++){const t=(i+.5)/n,A=x+dx*t,B=z+dz*t;const sleeper=box(q,...loc(A,B,.05),1.36,.10,.34,i%3?slate:weather);sleeper.rotation.y=Math.atan2(dx,dz);}
 if(j%2===0){for(const t of [.15,.83]){const A=x+t*dx+nx*.9,B=z+t*dz+nz*.9;
 limb(q,loc(A,B,0),loc(A,B,.73),.10,.08,iron);}
 const A=x+.15*dx+nx*.9,B=z+.15*dz+nz*.9,C=x+.83*dx+nx*.9,D=z+.83*dz+nz*.9;limb(q,loc(A,B,.59),loc(C,D,.59),.045,.045,brass);}
 }
 for(const [x,z,sz] of [[216.9,298.7,1.35],[214.3,297.1,.96],[216.5,295.9,.80],[221.5,291.8,1.33]]){const q=G(x,z);box(q,0,.23,0,1.79,.46,1.28,slate);limb(q,[0,.43,-.37],[0,.43,1.05],sz*.50,sz*.48,verd);for(const s of [-1,1])limb(q,[0,.43,s*.55+.31],[0,.43,s*.55+.38],sz*.57,sz*.58,brass);}
 }
 root.visible=show;if(!show)return;for(const q of root.children){const [x,z]=q.userData.xy,p=q.userData.name&&sitePlots.find(p=>p.name===q.userData.name);q.userData.plotId=p?.id;q.visible=(!p?.tier||p.ruined)&&v.some(s=>Math.hypot(s.x-x,s.z-z)<s.radius);}
}
