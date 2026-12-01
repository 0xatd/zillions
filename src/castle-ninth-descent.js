import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// Original Iron Rain story: the ninth deep survey never returned to port.
// Its pressure globe washed back ashore with the recorder, and no crew.
import {TILE} from './config.js';
export const descentStory='The ninth pressure globe washed ashore empty. Its recorder is still sealed. Restart the pump mill beyond the south seal to light the portholes.';
const gates=[[338,192],[330,200],[340,204]],parts=[];
for(const [i,L]of [[[332,192],[343,192]],[[330,198],[330,202],[333,202]],[[337,204],[343,204]]].entries()){const tiles=[L[0]];for(const [X,Z]of L.slice(1)){let[x,z]=tiles.at(-1);while(x!==X||z!==Z){x+=Math.sign(X-x);z+=Math.sign(Z-z);tiles.push([x,z]);}}
 const gi=tiles.findIndex(x=>String(x)===String(gates[i]));for(let n=0;n<tiles.length;){const j=n,g=n===gi;n++;if(!g){const d=tiles[n]&&[tiles[n][0]-tiles[j][0],tiles[n][1]-tiles[j][1]];while(n<tiles.length&&n!==gi&&n-j<3&&tiles[n][0]-tiles[n-1][0]===d[0]&&tiles[n][1]-tiles[n-1][1]===d[1])n++;}
 parts.push({name:['Cable','Ridge','Pump'][i]+(g?' seal':' strake '+(j+1)),w:i,gate:g?gates[i]:null,wardGate:gates[i],wardTiles:tiles.slice(Math.max(0,gi-4),gi+5),tiles:tiles.slice(j,n)});}}
export function descentPlots(m,ps){for(const[id,x,z]of [[14,335,193],[15,339,194],[17,331,197],[18,339,201]]){const p=ps.find(t=>t.id===id&&t.kind==='tower');if(p)Object.assign(p,{x,z,cx:x+1,cz:z+1});}
 let id=Math.max(0,...ps.map(p=>p.id))+1;for(const a of parts){const tiles=a.tiles.filter(([x,z])=>m.isWalkable(x,z));if(!tiles.length)continue;const[x,z]=tiles[tiles.length>>1],inside=a.w===0?[0,1]:a.w===1?[1,0]:[0,-1];ps.push({...a,tiles,id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,x,z,size:1,cx:x+.5,cz:z+.5,anchor:[x,z],arch:a.gate?tiles:[],wallWalk:a.gate?[]:tiles.filter(([x,z])=>m.isWalkable(x+inside[0],z+inside[1])).map(([x,z])=>[x,z,...inside]),tier:0,paid:0,branch:null});}return ps;}
const roads=[[[342.4,186.2],[339.8,188.4],[338.4,192.4],[337.4,194.2],[335.4,195.1],[333.1,196.6],[332.8,198.8],[330.4,200.4],[327.7,201.25],[325.5,203.0],[323.5,207.9]],[[332.8,198.8],[334.3,200.6],[337.0,201.3],[339.1,202.4],[340.5,204.6],[341.1,206.9],[339.9,209.2],[336.1,214.2]],[[337.0,201.3],[339.6,199.4],[342.0,197.4],[345,195.9]]];
const d2=(x,z)=>{let best=1e4;for(const l of roads)for(let i=1;i<l.length;i++){const[a,b]=l[i-1],[c,d]=l[i],u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));best=Math.min(best,(x-a-t*u)**2+(z-b-t*v)**2);}return best;};
export function gradeDescent(m){m.ninthDescent=true;for(let z=179;z<217;z++)for(let x=313;x<352;x++){const k=m.idx(x,z),t=m.tiles[k];if(t===TILE.WATER)continue;
 const fade=Math.min(1,(x-313)/5,(352-x)/5,(z-179)/5,(217-z)/5),cliff=Math.exp(-((x-329.6)**2/29+(z-193.4)**2/64)),bench=Math.exp(-((x-336.4)**2/47+(z-200.8)**2/19)),shore=Math.exp(-((x-342)**2/14+(z-197.7)**2/26));
 m.ledgeH[k]+=fade*(3.45*cliff+1.75*bench-1.12*shore-.52*Math.exp(-d2(x+.5,z+.5)/2.3));
 if(t===TILE.FOREST&&((x>=324&&x<=332&&z>=188&&z<=199)||(x>=330&&x<=337&&z>=202&&z<=206))){m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=.83;}}}
export function descentWear(x,z,b){if(x<314||x>348||z<180||z>216)return b;return Math.max(b,.82*Math.exp(-d2(x+.5,z+.5)/4));}
export function syncDescent(a,T,v){
 const sitePlots=landmarkPlots(a.game,a.map,'P27');
 const game=a.game;if(!a.terrain||!game.ninthDescent)return;let root=a.terrain.userData.ninthDescent;const show=landmarkInSight(a.map,'P27',v);if(!show||!v.some(s=>Math.abs(s.x-333)<s.radius+22&&Math.abs(s.z-197)<s.radius+19)){if(root)root.visible=false;return;}
 if(!root){root=new T.Group();a.terrain.add(root);a.terrain.userData.ninthDescent=root;
 const M=(c,opt={})=>new T.MeshStandardMaterial({color:c,roughness:.79,side:T.DoubleSide,...opt}),slate=M(0x697875),pale=M(0xd5c8a7),hull=M(0x668d8b),bronze=M(0xb78954),iron=M(0x38464b),wood=M(0x7e6346),black=M(0x29373e),red=M(0xa04d37),glow=new T.MeshBasicMaterial({color:0xf8bd67});
 const H=(x,z)=>a.map.groundY(x,z),G=(x,z,name)=>{const q=new T.Group();q.position.set(x,H(x,z),z);root.add(q);q.userData.name=name;q.userData.at=[x,z];return q;};
 const mesh=(q,geo,x,y,z,m)=>{const p=new T.Mesh(geo,m);p.position.set(x,y,z);q.add(p);p.castShadow=p.receiveShadow=true;return p;},box=(q,x,y,z,w,h,d,m)=>mesh(q,new T.BoxGeometry(w,h,d),x,y,z,m);
 function rod(q,A,B,r,s,m){const u=new T.Vector3(...A),b=new T.Vector3(...B),d=b.clone().sub(u),c=u.lerp(b,.5),p=mesh(q,new T.CylinderGeometry(s,r,d.length(),9),c.x,c.y,c.z,m);p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return p;}
 for(const p of descentPlots(a.map,[])){const q=G(p.cx,p.cz,p.name);for(const [i,[x,z]]of p.tiles.entries()){const X=x+.5-q.position.x,Z=z+.5-q.position.z,Y=H(x+.5,z+.5)-q.position.y;box(q,X,Y+.22,Z,.93,.44,.72,slate);const rib=box(q,X+.22,Y+(p.gate?.38:.68),Z,.23,p.gate?.52:1.03,.62,iron);rib.rotation.z=.10;box(q,X-.17,Y+.55,Z,.55,.17,.65,p.gate?bronze:pale);}}
 // Curved reinforced launching slip extends from the shoreline into actual
 // water. The lower rails remain behind the pressure hull rather than ending
 // in floating, disconnected decorations. No new walkable crossing.
 const sub=G(345.38,195.98);sub.position.y=.15;sub.rotation.y=-.51;sub.rotation.z=-.16;
 const body=mesh(sub,new T.SphereGeometry(2.03,18,12),0,2.02,0,hull);body.scale.set(1.03,1,.95);
 const band=mesh(sub,new T.TorusGeometry(2.06,.13,7,24),0,2.02,0,bronze);band.rotation.x=Math.PI/2;
 for(const ang of [-1.08,1.08]){const rib=mesh(sub,new T.TorusGeometry(2.03,.095,6,24),0,2.02,0,iron);rib.rotation.y=ang;}
 // Large main viewing port with bolted flange, cracked hood and recessed
 // glass. The second porthole faces inland. Both physically light when the
 // paid pump mill is standing, darkening again if the mill is destroyed.
 const lit=new T.Group();sub.add(lit);sub.userData.lit=lit;
 for(const [angle,y,r]of [[0,2.10,.91],[-1.12,2.37,.62],[1.25,2.48,.46]]){
 const q=new T.Group();sub.add(q);q.rotation.y=angle;q.position.y=y;
 const ring=mesh(q,new T.TorusGeometry(r,.15,7,20),0,0,2.04,bronze);
 const pane=mesh(q,new T.CircleGeometry(r*.96,20),0,0,2.055,black);
 for(let n=0;n<8;n++){const t=n*.785;mesh(q,new T.SphereGeometry(.071,6,4),r*Math.cos(t),r*Math.sin(t),2.16,pale);}
 const a2=new T.Group();lit.add(a2);a2.rotation.y=angle;a2.position.y=y;mesh(a2,new T.CircleGeometry(r*.78,18),0,0,2.073,glow);
 rod(q,[-r*.68,0,2.175],[r*.68,0,2.175],.044,.044,iron);rod(q,[0,-r*.72,2.175],[0,r*.72,2.175],.044,.044,iron);}
 mesh(sub,new T.CylinderGeometry(.57,.74,.35,12),0,4.0,0,iron);const hatch=mesh(sub,new T.TorusGeometry(.50,.12,7,12),0,4.64,-.18,pale);hatch.rotation.y=.37;
 rod(sub,[-1.58,.72,-.80],[-1.66,.44,1.48],.16,.16,iron);rod(sub,[1.53,.72,-.80],[1.64,.44,1.48],.16,.16,iron);
 // A striped crane is unnecessary: the failed survey raised its globe using
 // a cliff-head capstan and a pair of tracks. Give the waterline a real lip.
 const slip=G(342.0,197.3);const dry=H(340.25,198.75)+.12;
 const offs=[[-.68,-.64],[.68,.64]];for(const[ox,oz]of offs){const A=[339.9+ox,dry,198.95+oz],B=[348.0+ox,-.18,194.65+oz];const loc=([x,y,z])=>[x-slip.position.x,y-slip.position.y,z-slip.position.z];rod(slip,loc(A),loc(B),.12,.12,iron);
 for(let j=0;j<9;j++){const t=j/9,X=A[0]+(B[0]-A[0])*t,Z=A[2]+(B[2]-A[2])*t,Y=A[1]*(1-t)+B[1]*t;const b=box(slip,X-slip.position.x,Y-slip.position.y-.07,Z-slip.position.z,.30,.20,.72,wood);b.rotation.y=-.47;}}
 const winch=G(329.4,194.7);box(winch,0,.26,0,3.1,.52,2.8,slate);for(const x of [-1.08,1.08]){box(winch,x,1.24,0,.41,2.0,.53,iron);rod(winch,[x,.43,1.07],[x,2.24,0],.17,.15,bronze);}
 rod(winch,[-1.34,1.60,0],[1.34,1.60,0],.67,.67,wood);for(let j=0;j<7;j++){const ring=mesh(winch,new T.TorusGeometry(.70,.093,6,16),-.91+j*.29,1.60,0,iron);ring.rotation.y=Math.PI/2;}
 // The cable hangs in short spans over the descending haul route then
 // disappears at the buoy on the beach; smaller return stairs flank it.
 const cable=[[329.55,195.25],[332.1,195.55],[334.3,194.8],[337.2,194.2],[340.2,194.83],[342.8,195.77],[344.5,196.2]];for(let i=1;i<cable.length;i++){const[x,z]=cable[i-1],[X,Z]=cable[i],q=G((x+X)/2,(z+Z)/2),aY=H(x,z)+.43,bY=H(X,Z)+.43,Y=q.position.y;
 rod(q,[x-q.position.x,aY-Y,z-q.position.z],[0,(aY+bY)/2-Y-.18,0],.056,.056,iron);rod(q,[0,(aY+bY)/2-Y-.18,0],[X-q.position.x,bY-Y,Z-q.position.z],.056,.056,iron);rod(q,[X-q.position.x,bY-Y-.44,Z-q.position.z],[X-q.position.x,bY-Y+.08,Z-q.position.z],.095,.07,bronze);}
 // The court's black recorder is still lashed to its copper chart table.
 // A rolled sounding trace, broken depth rings and launch marks tell the
 // player where to look from the keep through the pump seal to the globe.
 const record=G(335.5,203.7);box(record,0,.34,0,2.26,.68,1.5,iron);box(record,0,.75,0,2.4,.18,1.62,bronze);
 box(record,-.50,1.13,0,.76,.61,.89,black);for(const x of [-.78,-.24])box(record,x,1.42,.03,.12,.080,.86,bronze);
 box(record,.56,.881,0,1.07,.07,1.04,pale);for(const s of [-1,1])rod(record,[.13,.96,s*.47],[1.02,.96,s*.47],.13,.13,pale);
 for(let j=0;j<4;j++)box(record,.55,.926,-.26+j*.15,.67,.025,.035,red).rotation.y=-.2+j*.12;
 for(const [x,z,r]of [[331,193.9,1.17],[329.2,196.5,.96],[331.8,203,1.13]]){const q=G(x,z);box(q,0,.20,0,1.67,.39,1.18,slate);for(let i=0;i<2;i++){const ring=mesh(q,new T.TorusGeometry(r*.49,.107,6,12),i*.53-.26,.59,.05,pale);ring.rotation.y=.29;}}
 // Submerged rock chocks cradle the descent sled. Broken surf and fixed
 // depth staffs register the waterline and prevent the hull reading as a
 // levitating ball on two disconnected rails.
 const chocks=G(345.4,196);chocks.position.y=0;for(const [x,z,w,d]of [[-1.58,-.63,1.12,1.16],[1.43,-.38,1.18,1.39],[-.92,1.06,1.07,1.36],[1.23,.98,1.43,1.1]]){const ck=mesh(chocks,new T.DodecahedronGeometry(1),x,.11,z,slate);ck.scale.set(w,.51,d);}
 const ripple=new T.MeshStandardMaterial({color:0x97c9c7,roughness:.42,transparent:true,opacity:.68});
 for(const[rr,off,arc]of [[2.31,.0,1.38],[2.68,1.02,1.44],[2.40,3.31,1.19]]){const q=mesh(chocks,new T.TorusGeometry(rr,.045,4,18,arc),0,.19,0,ripple);q.rotation.set(Math.PI/2,0,off);}
 for(const [x,z,h]of [[342.5,199.2,1.57],[345.1,194.0,1.23],[347.35,194.75,1.03]]){const stick=G(x,z);stick.position.y=0;
 for(let j=0;j<6;j++)box(stick,0,(j+.5)*h/6,0,.12,h/6,.14,j%2?red:pale);}
 for(const l of roads)for(let j=1;j<l.length;j++){const[x,z]=l[j-1],[X,Z]=l[j],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),nx=dz/L,nz=-dx/L,p=G((x+X)/2,(z+Z)/2),n=Math.ceil(L/.78);
 for(let i=0;i<n;i++){const t=(i+.5)/n,A=x+t*dx,B=z+t*dz;const s=j%2?1:-1,xx=A+nx*s*.82,zz=B+nz*s*.82;
 box(p,xx-p.position.x,H(xx,zz)-p.position.y+.10,zz-p.position.z,.33,.2,.61,i%3?pale:slate).rotation.y=Math.atan2(dx,dz);
 if(j%3===0){box(p,A-p.position.x,H(A,B)-p.position.y+.045,B-p.position.z,1.33,.09,.23,wood).rotation.y=Math.atan2(dx,dz);}}}
 }
 root.visible=true;const powered=game.phase==='live'&&sitePlots.some(p=>p.id===19&&p.kind==='mill'&&p.tier&&!p.ruined);for(const q of root.children){const[x,z]=q.userData.at,p=q.userData.name&&sitePlots.find(b=>b.name===q.userData.name);q.userData.plotId=p?.id;q.visible=(!p?.tier||p.ruined)&&v.some(s=>Math.hypot(s.x-x,s.z-z)<s.radius);if(q.userData.lit)q.userData.lit.visible=powered;}
}
