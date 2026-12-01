import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
import {TILE} from './config.js';
import {splitWardSections} from './castle-wall-walk.js';
// Original Iron Rain story: when ash hid the evac ships, the lenskeepers
// stripped their light to mark the last ferry. Its ribs survived on the
// eastern scarp. The keep reclaims the old lens-grinding court; outside
// the sea wicket, the glass-salt beds offer the first risky expansion.
export const stormglassStory='The lenskeepers carried their stormlight down to guide the last ferry. Their empty lantern still overlooks the glass-salt beds.';
export function gradeStormglass(m){
 if(m.size!==384)return;
 m.stormglassWear=new Uint8Array(m.size*m.size);
 for(let z=52;z<=93;z++)for(let x=293;x<=344;x++){
 const i=m.idx(x,z),t=m.tiles[i],fade=Math.max(0,Math.min(1,(x-293)/6,(344-x)/5,(z-52)/5,(93-z)/5));
 if(t===TILE.WATER)continue;
 const drift=Math.max(0,Math.min(1,(x-318 + 2.5*Math.cos(z*.38)+1.3*Math.sin(z*.7)) /21));
 const dust=.72*Math.exp(-((x-315)**2/96 + (z-72)**2/41));
 m.stormglassWear[i]=Math.round(255*fade*Math.min(1,Math.max(drift,dust)*(.84+.16*Math.sin(x*.57+z*.34))));
 const crown=Math.min(2.8,Math.max(0,(341-x)*.21));
 m.ledgeH[i]+=fade*crown;
 if(t===TILE.FOREST&&((x>=328&&x<=335&&z>=66&&z<=70)||(x>=299&&x<=308&&z>=62&&z<=65)||(x>=328&&x<=341&&z>=84&&z<=87))){
  m.tiles[i]=TILE.MOUNTAIN;m.ledgeH[i]+=fade*(1.2+1.8*Math.sin((x-298)*.32)**2);
 }
 }}
export function stormglassPlots(plots){
 let id=Math.max(0,...plots.map(p=>p.id))+1;
 plots.push({id:id++,kind:'mine',name:'Glass-salt landing',x:338,z:77,cx:339,cz:78,size:2,tier:0,paid:0,branch:null,stormglassLanding:true});
 const runs=[['Lantern Gate',Array.from({length:6},(_,i)=>[330,70+i]),2,-1,0],['Grinding Court Gate',Array.from({length:5},(_,i)=>[309+i,63]),2,0,1]];
 for(const [name,tiles,i,dx,dz]of runs){const gate=tiles[i], [x,z]=gate;plots.push({id:id++,kind:'wall',role:'rampart',name,x,z,cx:x+.5,cz:z+.5,size:1,tiles,anchor:gate,gate,arch:[gate],wallWalk:tiles.filter(t=>t!==gate).map(([x,z])=>[x,z,dx,dz]),tier:0,paid:0,branch:null});}
 return splitWardSections(plots,runs.length);
}
export function syncStormglass(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'P04');
 let group=a.terrain?.userData.stormglass;const g=a.game;if(!a.terrain||!g.stormglass)return;
 const show=landmarkInSight(a.map,'P04',vision);
 if(!show&&!group)return;
 if(!group){
 group=new T.Group();a.terrain.add(group);a.terrain.userData.stormglass=group;
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.83}),slate=mat(0x485159),chalk=mat(0xb9b4a4),bronze=mat(0x876447),glass=mat(0x56a89c),salt=mat(0xc1c2ac),road=mat(0x908b7c),blue=mat(0x36585f);
 const m=a.map, Y=(x,z)=>m.groundY(x,z);
 function node(x,z){const n=new T.Group();n.userData.at=[x,z];group.add(n);return n;}
 function mesh(n,geom,x,y,z,material){const b=new T.Mesh(geom,material);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;n.add(b);return b;}
 function box(n,x,y,z,w,h,d,material){return mesh(n,new T.BoxGeometry(w,h,d),x,y,z,material);}
 function rod(n,p,q,w,material){const A=new T.Vector3(...p),B=new T.Vector3(...q),v=B.clone().sub(A),M=A.clone().lerp(B,.5),o=box(n,M.x,M.y,M.z,w,v.length(),w,material);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());}
 for(const p of stormglassPlots([]).filter(p=>p.ruinSection)){
 const s=node(p.cx,p.cz);s.userData.name=p.name;
 const along=p.wardTiles[0][0]!==p.wardTiles[1][0];
 for(let j=0;j<3;j++){const off=(j-1)*.3,H=p.gate?[.48,.18,.46][j]:[.62,1.0,.79][(j+p.id)%3],x=p.cx+(along?off:0),z=p.cz+(along?0:off);box(s,x,Y(x,z)+H/2,z,along?.31:.73,H,along?.73:.31,j===1?bronze:chalk);}
 }
 // The eight-sided lighthouse sits within the natural headland, not on a plot.
 const X=332.15,Z=68.45,H=Y(X,Z),rig=node(X,Z);
 const drum=(r,R,h,y,material)=>mesh(rig,new T.CylinderGeometry(r,R,h,8),X,H+y,Z,material);
 drum(1.94,2.42,1.55,.46,slate);drum(1.56,1.96,3.1,2.62,chalk);drum(1.52,1.57,.57,3.88,blue);
 drum(1.23,1.51,2.0,5.05,chalk);drum(1.68,1.48,.35,6.12,bronze);
 for(let i=0;i<8;i++){const t=i*Math.PI/4,x=X+1.28*Math.cos(t),z=Z+1.28*Math.sin(t);rod(rig,[x,H+6.21,z],[x,H+(i===2?7.07:8.04),z],.14,bronze);
 if(i!==2&&i!==3)rod(rig,[x,H+8.04,z],[X,H+8.58,Z],.16,bronze);}
 const lens=mesh(rig,new T.OctahedronGeometry(.72),X,H+7.12,Z,glass);lens.scale.y=1.42;lens.userData.lens=true;
 // Cut stone ribs, narrow windows and an incomplete gallery break the broad drum.
 for(let j=0;j<8;j++){let t=j*Math.PI/4,c=Math.cos(t),v=Math.sin(t);
  const b=box(rig,X+c*1.55,H+2.66,Z+v*1.55,.34,4.36,.57,slate);b.rotation.y=-t;
  if(j%2===0){const w=box(rig,X+c*1.52,H+4.94,Z+v*1.52,.23,.82,.48,blue);w.rotation.y=-t;}}
 for(let j=0;j<7;j++){let a=j*Math.PI/4,b=(j+1)*Math.PI/4;rod(rig,[X+1.74*Math.cos(a),H+6.76,Z+1.74*Math.sin(a)],[X+1.74*Math.cos(b),H+6.76,Z+1.74*Math.sin(b)],.09,bronze);}
 const keel=node(327.4,68.9),K=Y(327.4,68.9);
 for(let j=0;j<4;j++){let x=326.15+j*.84;box(keel,x,K+.42,69.3,.79,.83,1.02,j%2?chalk:slate);if(j!==1)box(keel,x,K+1.06,69.3,.73,.43,.92,chalk);}
 const hinge=mesh(keel,new T.TorusGeometry(.75,.10,7,12),327.35,K+1.68,69.24,bronze);hinge.rotation.y=.34;
 // Ground-hugging stonework sampled across each quad, with natural broken edges.
 function paving(n,corners,material,lift=.09){
  const coords=[];for(const i of [0,2,1,0,3,2]){const [x,z]=corners[i];coords.push(x,Y(x,z)+lift,z);}
  const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(coords,3));b.computeVertexNormals();const f=new T.Mesh(b,material);material.side=T.DoubleSide;f.receiveShadow=true;n.add(f);
 }
 function trail(pts,width,material){for(let j=1;j<pts.length;j++){const [x,z]=pts[j-1],[X,Z]=pts[j],L=Math.hypot(X-x,Z-z),steps=Math.ceil(L/.75),dx=(X-x)/L,dz=(Z-z)/L;
 for(let k=0;k<steps;k++){const d=L*k/steps,px=x+dx*d,pz=z+dz*d;if(!m.isWalkable(px|0,pz|0))continue;
 const n=node(px,pz),pos=(u,w)=>[px+dx*u+dz*w,pz+dz*u-dx*w];
 for(let h=0;h<3;h++){let w=width*(h/3-.5),W=w+width/3-.025;if((h===0||h===2)&&(j+k+h)%12===1)continue;
 paving(n,[pos(.02,w),pos(L/steps-.01,w),pos(L/steps-.01,W),pos(.02,W)],material,.105);}
 }}}
 trail([[311.5,59],[311.5,64],[314,67],[319,69.2],[324.3,71.7],[330.5,72.6],[335.3,74.8],[339.2,77.6],[342.6,79.6]],1.9,road);
 // Tumbled wheel races, not a second bright founding ring.
 for(let i=0;i<46;i++){if(i%7===2||i%11===6)continue;const a=i*Math.PI*2/46,b=(i+.95)*Math.PI*2/46,pt=(t,r)=>[316+Math.cos(t)*r,74+Math.sin(t)*r],n=node(...pt(a,5.45));
 paving(n,[pt(a,5.05),pt(b,5.05),pt(b,5.55),pt(a,5.55)],road,.095);
 if(i%3===0)paving(n,[pt(a,4.73),pt(b,4.73),pt(b,4.88),pt(a,4.88)],slate,.10);}
 // Raised northern lens shop: curved ruins, not usable free defences.
 const shop=node(306,63.6),S=Y(306,63.6);
 for(let j=0;j<9;j++){let a=.48+j*.25,x=306+2.15*Math.cos(a),z=63+1.38*Math.sin(a),y=Y(x,z),h=.65+(j%4)*.46;
 const b=box(shop,x,y+h*.5,z, .66,h,.68,chalk);b.rotation.y=-a;
 if(j%3){const cap=box(shop,x,y+h+.08,z,.70,.17,.69,slate);cap.rotation.y=-a;}}
 const wheel=mesh(shop,new T.TorusGeometry(1.04,.21,7,14),306.3,S+1.37,63.2,slate);wheel.rotation.set(.24,.28,.16);
  // Salt-weathered limestone strata tie the beacon to both shoulders of the headland.
 // Their foundations are barriers rather than invisible obstacles in the salt road.
 for(const [cx,cz,chain]of [[332,68,13],[334,85,22],[304,63,12]])for(let k=0;k<chain;k++){
 const x=cx+(k-chain*.5)*.78,z=cz+.7*Math.sin(k*.8);
 if(m.isWalkable(Math.floor(x),Math.floor(z)))continue;
 const n=node(x,z),r=.48+.5*(.5+.5*Math.cos(k*2.3)),y=Y(x,z);
 const stone=mesh(n,new T.DodecahedronGeometry(r,0),x,y+.16,z,k%4===0?chalk:slate);
 stone.scale.set(1.4,.65+.28*Math.sin(k),1);stone.rotation.set(.14,k*.71,.12);
 }
 // The settling pans descend from a broken saltern gatehouse: two slotted
 // masonry piers and the half wheel that once hoisted the paddles.
 const gateworks=node(340,82.65),qy=Y(340,82.65);
 for(const side of [-1,1]){box(gateworks,340+side*.92,qy+.70,82.65,.48,1.4,.92,slate);box(gateworks,340+side*.92,qy+1.48,82.65,.62,.16,1.03,chalk);}
 rod(gateworks,[338.98,qy+1.59,82.64],[340.75,qy+2.02,82.64],.18,bronze);
 const pulley=mesh(gateworks,new T.TorusGeometry(.57,.095,6,10,Math.PI*1.61),339.7,qy+1.8,82.8,bronze);pulley.rotation.y=.14;
  // Amber brine channels descend from the extraction plot to the water.
 for(let i=0;i<3;i++){const x=338+i*1.8,z=81.7-i*.6,n=node(x,z),y=Y(x,z);box(n,x,y+.045,z,1.55,.12,3.4,slate);box(n,x,y+.13,z,1.31,.08,3.15,i===1?salt:glass);}
 const dock=node(342.6,79.8);for(let i=0;i<6;i++){const x=341.4+i*.62,y=Y(x,79.8);box(dock,x,y+.32,79.8,.59,.17,1.73,bronze);if(i%2===0)for(const d of [-.7,.7])box(dock,x,y+.03,79.8+d,.18,.98,.18,slate);}
 }
 group.visible=show;if(!show)return;
 const lit=sitePlots.some(p=>p.stormglassLanding&&p.tier);
 for(const s of group.children){const [x,z]=s.userData.at,p=s.userData.name&&sitePlots.find(p=>p.name===s.userData.name);s.visible=!p?.tier&&vision.some(v=>Math.hypot(v.x-x,v.z-z)<v.radius);s.userData.plotId=p?.id;
 if(s.children.length>10){const lens=s.children.find(c=>c.userData.lens);if(lens)lens.visible=lit;}
 }}
