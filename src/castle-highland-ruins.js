// The Quiet Line: iron towers carried the convoy signal over the natural neck.
// Solid supports fit only on blocked shelf. Ground markings follow walkable tread.
import * as T from 'three';
import {civicPavers,makeSurveyPalette} from './castle-settlement-art.js';
import {quietLineDefenseBlueprint} from './castle-north-ravine.js';
import { HIGHLAND_RUINS } from './castle-highland-stories.js';
const mat=(color)=>new T.MeshLambertMaterial({color});
const palette=()=>({shoe:mat(0x8d8a76),iron:mat(0x524b43),oxide:mat(0xad7148),ceramic:mat(0xccc6ac),blue:mat(0x527478),wire:mat(0x343a36),signal:new T.MeshBasicMaterial({color:0x93eadb})});
function piece(g,geo,m,x,y,z){let a=new T.Mesh(geo,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;g.add(a);return a}
function block(g,m,x,y,z,w,h,d){return piece(g,new T.BoxGeometry(w,h,d),m,x,y,z)}
function rod(g,m,a,b,r=.06){let p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.sub(p),l=v.length();let o=piece(g,new T.CylinderGeometry(r,r,l,5),m,0,0,0);o.position.copy(p).addScaledVector(v,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
function lattice(g,m,h,w){
 for(let i=0;i<4;i++){let x=i&1?1:-1,z=i&2?1:-1;
 block(g,m.shoe,x*w,.12,z*w,.37,.24,.37);rod(g,m.iron,[x*w,.24,z*w],[x*w*.36,h,z*w*.36],.085);
 for(let j=0;j<3;j++){let u=j/3,v=(j+1)/3,a=w*(1-.64*u),b=w*(1-.64*v);
 rod(g,m.oxide,[x*a,.24+(h-.24)*u,z*a],[(i&1?x:-x)*b,.24+(h-.24)*v,(i&1?-z:z)*b],.047)}
 }
 block(g,m.iron,0,h,0,1.5,.16,.63);
}
export function makeHighlandRuin(id,stage='ruin'){
 if(!HIGHLAND_RUINS[id])return null;
 const g=new T.Group(),m=palette(),live=['rebuilt','restored'].includes(stage);
 g.name='quiet-line-'+stage;lattice(g,m,live?3.9:2.05,.58);
 // Cracked porcelain, snapped aerial lying against the base, and a cable drum.
 for(let i=-1;i<2;i++){let x=i*.54,h=live?4.09:2.22;
 piece(g,new T.CylinderGeometry(.12,.15,.28,8),m.ceramic,x,h,0);
 rod(g,live?m.signal:m.iron,[x,h,0],[x+(live?0:i*.21),h+(live?.98:.18),0],.035)}
 if(!live){rod(g,m.oxide,[-.64,.16,-.7],[.63,1.85,.25],.10);for(let i=0;i<3;i++)block(g,m.ceramic,-.48+i*.50,.17,-.68,.24,.18,.26)}
 // Receivers have a real open parabolic face; the sheared sector faces
 // the keeper's approach. Diameter above the support never blocks a lane.
 const dish=new T.Group();dish.position.set(0,live?4.88:2.67,0);dish.rotation.set(live?.61:1.06,-.48,live?0:-.24);g.add(dish);
 const rr=live?1.42:1.32,pt=(q,t)=>[q*rr*Math.cos(t),q*q*.55,q*rr*Math.sin(t)];
 for(let i=0;i<14;i++){
  if(!live&&i>=1&&i<=4)continue;
  let a=i*Math.PI/7,b=(i+1)*Math.PI/7;
  const V=[];for(let j=0;j<3;j++){
   let r=j/3,R=(j+1)/3;
   for(const P of [pt(r,a),pt(R,a),pt(R,b),pt(r,a),pt(R,b),pt(r,b)])V.push(...P);
  }
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(V,3));geo.computeVertexNormals();
  const surface=i%4?m.ceramic:m.blue;surface.side=T.DoubleSide;piece(dish,geo,surface,0,0,0);
  rod(dish,m.iron,pt(0,a),pt(1,a),.035);rod(dish,m.oxide,pt(1,a),pt(1,b),.045)
 }
 for(const t of [0,Math.PI*.67,Math.PI*1.33])rod(dish,m.oxide,pt(1,t),[0,1.47,0],.041);
 piece(dish,new T.SphereGeometry(.18,8,6),live?m.signal:m.iron,0,1.47,0);
 if(!['ruin','abandoned'].includes(stage)){let flag=block(g,live?m.signal:m.blue,.39,1.37,-.37,.86,.36,.05);flag.rotation.z=-.12}
 return g
}
function suspended(g,m,a,b,sag,broken=false){
 const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*sag*t*(1-t),a[2]+(b[2]-a[2])*t];
 for(let i=0;i<8;i++){if(broken&&i>=5)break;rod(g,m,at(i/8),at((i+1)/8),.053)}
}
export function addNorthRavineScenery(g,map,fit){
 const site=map.sites.find(s=>s.referenceId==='P06');if(!site)return;
 const m=palette(),x=site.x,z=site.z,anchors=[];
 // The convoy barricade survives as a broken sill on its actual defensible
 // footprint. Open gate tiles remain empty. Dressing is nonblocking, below
 // the rebuilt parapet, and fits under its stones rather than beside it.
 const oldWall=quietLineDefenseBlueprint(site);
 for(const cell of oldWall){
  if(cell.kind!=='wall')continue;
  const X=cell.x+.5,Z=cell.z+.5,Y=map.groundY(X,Z);
  const across=cell.ward==='signal-cut',seed=(cell.x*13+cell.z*19)%5;
  const sill=block(g,m.shoe,X,Y+.095,Z,across?.88:.52,.20,across?.52:.88);
  sill.rotation.y=(seed-2)*.025;
  const gateFlank=oldWall.some(c=>c.kind==='gate'&&Math.abs(c.x-cell.x)+Math.abs(c.z-cell.z)===1);
  if(gateFlank){
   block(g,m.shoe,X,Y+.48,Z,.65,.88,.65);
   const crown=block(g,m.oxide,X,Y+.98,Z,.63,.20,.62);crown.rotation.z=.10;
  }
  if(seed!==2&&!gateFlank){
   const off=(seed-2)*.072;
   const fr=block(g,m.oxide,X+(across?off:0),Y+.32,Z+(across?0:off),across?.54:.34,.40+seed*.065,across?.34:.54);
   fr.rotation.z=across?(seed-2)*.05:0;fr.rotation.x=across?0:(seed-2)*.05;
  }
 }
 // Supported pylons mark the two sides of the cliff below the final radio hut.
 // The western leg ends in a broken hook above stone, never across a hero lane.
 for(const [dx,dz,h] of [[-15,10,3.2],[-7,15,5.0],[1,24,3.6]]){
  const p=fit(x+dx,z+dz,5,3,3);if(!p)continue;
  const station=new T.Group(),y=map.groundY(...p);
  station.position.set(p[0],y,p[1]);g.add(station);lattice(station,m,h,.83);
  for(let j=-1;j<=1;j+=2){
   piece(station,new T.CylinderGeometry(.17,.21,.25,8),m.ceramic,j*.59,h+.19,0);
   piece(station,new T.CylinderGeometry(.24,.16,.12,8),m.ceramic,j*.59,h+.35,0)
  }
  anchors.push([p[0],y+h+.4,p[1]]);
 }
 for(let i=1;i<anchors.length;i++)for(const side of [-.59,.59]){
  let a=[...anchors[i-1]],b=[...anchors[i]];a[0]+=side;b[0]+=side;suspended(g,m.wire,a,b,.87,i===1)
 }
 // The last freight carriage stopped halfway over the switchback. The
 // suspension clamps sit on the intact cable pair, with a high clear span;
 // no collision-free lane is dressed with a solid object at troop height.
 if(anchors.length>=3){
  const [a,b]=anchors.slice(-2),u=.48,px=a[0]+(b[0]-a[0])*u,pz=a[2]+(b[2]-a[2])*u;
  const cy=a[1]+(b[1]-a[1])*u-4*.87*u*(1-u),floor=cy-2.39;
  if(floor>map.groundY(px,pz)+2.2){
   const car=new T.Group();car.position.set(px,floor,pz);car.rotation.y=Math.atan2(b[0]-a[0],b[2]-a[2]);g.add(car);
   block(car,m.iron,0,.12,0,1.78,.22,3.20);
   for(const side of [-1,1]){
    block(car,m.oxide,side*.80,.48,0,.15,.63,3.08);
    for(const end of [-1,1])rod(car,m.iron,[side*.78,.20,end*1.47],[side*.49,2.34,end*.58],.078);
    block(car,m.ceramic,side*.875,.55,-.42,.045,.19,1.04);
    piece(car,new T.CylinderGeometry(.26,.26,.16,8),m.iron,side*.49,2.32,0).rotation.z=Math.PI/2;
   }
   block(car,m.blue,0,.41,-1.48,1.52,.53,.14);
   for(const end of [-1,1])block(car,m.iron,0,2.33,end*.56,1.14,.14,.18);
   const spool=piece(car,new T.CylinderGeometry(.43,.43,1.06,12),m.oxide,0,.65,.42);spool.rotation.z=Math.PI/2;
   for(const side of [-1,1])piece(car,new T.CylinderGeometry(.56,.56,.10,12),m.iron,side*.54,.65,.42).rotation.z=Math.PI/2;
  }
 }
 // Basalt foliation on existing crag reads along, not across, the switchback.
 for(const [dx,dz,yaw,n] of [[-19,8,-.64,3],[-11,13,-.77,3],[-4,18,-.5,2],[12,-13,-1.18,2]]){
  const p=fit(x+dx,z+dz,4,3,3);if(!p)continue;
  for(let i=0;i<n;i++){let X=p[0]+(i-1)*.62,Z=p[1]+i*.17;const h=1.25+(2-i)*.28;
   const stone=piece(g,new T.CylinderGeometry(.53,.67,h,5),i%2?m.shoe:m.iron,X,map.groundY(X,Z)+h*.42,Z);stone.scale.z=.70;stone.rotation.set(.10,yaw+i*.13,-.16)}
 }
 // Entrance to the discarded relay yard: raised head-house embedded in the east
 // shoulder. Northern lead and bell towers can be seen from the natural apron.
 const crown=[];
 for(const [dx,dz,h]of [[-8,-14,5.2],[6,-14,6.8],[13,-6,5.1]]){
  const p=fit(x+dx,z+dz,5,3,3);if(!p)continue;
  const st=new T.Group();st.position.set(p[0],map.groundY(...p),p[1]);g.add(st);
  block(st,m.shoe,0,.25,0,2.82,.65,2.58);lattice(st,m,h,1.12);
  block(st,m.oxide,0,h-.64,0,2.42,.55,1.12);
  for(const j of [-1,0,1]){
   const ins=piece(st,new T.CylinderGeometry(.23,.31,.56,7),m.ceramic,j*.87,h+.13,0);
   ins.rotation.z=j*.14;
  }
  crown.push([p[0],st.position.y+h+.4,p[1]]);
 }
 // A relay gallery crosses the old convoy gate overhead. Its spine is
 // deliberately incomplete: lantern housings and diagonal steel continue
 // to the sheared edge, the broken span never masquerades as a bridge.
 if(crown.length>=2){
  const [a,b]=crown,at=(t,off=0,dy=0)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+dy,a[2]+(b[2]-a[2])*t+off];
  for(const [u,v]of [[0,.55],[.72,1]])for(const side of [-.52,.52]){
   rod(g,m.iron,at(u,side,-.55),at(v,side,-.55),.18);rod(g,m.oxide,at(u,side,.74),at(v,side,.74),.18);
   for(let i=0;i<4;i++){const f=u+(v-u)*i/4,F=u+(v-u)*(i+1)/4;
    rod(g,m.ceramic,at(f,side,.72),at(F,side,-.55),.09);
    rod(g,m.iron,at(f,side,-.55),at(f,side,.72),.095);
   }
  }
  for(const t of [.12,.31,.44,.86]){let [X,Y,Z]=at(t);block(g,m.blue,X,Y+.87,Z,1.04,.22,1.43);block(g,m.shoe,X,Y-.68,Z,.88,.37,1.33)}
 }
 for(let i=1;i<crown.length;i++)for(const d of [-.83,.83]){
  let a=crown[i-1].slice(),b=crown[i].slice();a[0]+=d;b[0]+=d;suspended(g,m.wire,a,b,1.65,i===2)
 }
 const head=fit(x+14,z-3,6,4,4);
 if(head){
  const st=new T.Group();st.position.set(head[0],map.groundY(...head),head[1]);g.add(st);
  block(st,m.shoe,0,.42,0,3.9,.86,3.75);
  block(st,m.shoe,0,1.48,-1.42,3.75,2.34,.53);
  for(const i of [-1,1])block(st,m.shoe,i*1.58,1.28,0,.58,1.8,3.31);
  const canopy=block(st,m.blue,.18,2.6,-.28,2.95,.24,2.33);canopy.rotation.z=-.17;
  for(let i=-1;i<2;i++){block(st,m.oxide,i*.9,1.28,-.6,.22,1.83,.55);block(st,m.ceramic,i*.9,1.48,-.71,.56,.38,.40)}
 }
 // The ruined long-baseline receiver projects over the shelf from bedrock.
 // Two steel backstays and a box girder physically connect the hanging
 // antenna to the concrete head-house. The space below stays passable.
 if(head){
  const ax=head[0],az=head[1],base=map.groundY(ax,az),bx=x+7.4,bz=z+1.8;
  const foot=[ax,base+.8,az],tip=[bx,Math.max(base+3.45,map.groundY(bx,bz)+5.95),bz];
  for(const off of [-.57,.57]){
   const a=[foot[0],foot[1]+2.3,foot[2]+off],b=[tip[0],tip[1],tip[2]+off];
   const at=(t,up)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+up,a[2]+(b[2]-a[2])*t];
   rod(g,m.iron,a,b,.14);rod(g,m.oxide,at(0,1.18),at(1,1.18),.13);
   for(let i=0;i<6;i++)rod(g,m.ceramic,at(i/6,i%2?1.18:0),at((i+1)/6,i%2?0:1.18),.105);
   rod(g,m.iron,[foot[0]+.8,foot[1],foot[2]+off],at(.46,0),.19);
  }
  const dish=new T.Group();dish.position.set(tip[0],tip[1]-.60,tip[2]);dish.rotation.set(.71,-.70,-.26);g.add(dish);
  const R=2.48,pt=(r,t)=>[R*r*Math.cos(t),r*r*.90,R*r*Math.sin(t)];
  for(let k=0;k<14;k++){
   if(k===2||k===3||k===4)continue;
   let a=k*Math.PI/7,b=(k+.95)*Math.PI/7,V=[];
   for(let j=0;j<3;j++)for(const P of [pt(j/3,a),pt((j+1)/3,a),pt((j+1)/3,b),pt(j/3,a),pt((j+1)/3,b),pt(j/3,b)])V.push(...P);
   let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(V,3));geo.computeVertexNormals();
   let paint=k%4===0?m.blue:m.ceramic;paint.side=T.DoubleSide;piece(dish,geo,paint,0,0,0);
   rod(dish,m.iron,pt(.18,a),pt(1,a),.065);rod(dish,m.oxide,pt(1,a),pt(1,b),.09);
   let back=pt(.67,a);back[1]-=.31;
   rod(dish,m.iron,[0,-.47,0],back,.073);rod(dish,m.iron,back,pt(1,a),.084);
   rod(dish,m.blue,pt(.63,a),pt(.63,b),.045);
  }
  for(const t of [0,Math.PI*.68,Math.PI*1.34])rod(dish,m.oxide,pt(.90,t),[0,1.93,0],.075);
  piece(dish,new T.CylinderGeometry(.26,.39,.44,9),m.iron,0,1.85,0);
  piece(dish,new T.CylinderGeometry(.57,.33,.59,12),m.oxide,0,-.30,0);
  for(const u of [-.41,.41]){let pivot=piece(dish,new T.CylinderGeometry(.34,.34,.21,12),m.blue,u,-.30,0);pivot.rotation.z=Math.PI/2}
  // A remnant of the cliffward convoy checkpoint. The large pale lintel
  // and two blast shutters face the player, not hidden toward the rock.
  const bunk=fit(x-11,z-14,6,4,3);
  if(bunk){const X=bunk[0],Z=bunk[1],Y=map.groundY(X,Z);
   block(g,m.shoe,X,Y+.51,Z,3.87,1.04,2.81);
   const west=block(g,m.shoe,X-1.40,Y+1.91,Z-.10,.79,2.53,2.38);west.rotation.z=.05;
   block(g,m.iron,X+.34,Y+1.82,Z-.36,2.39,1.88,1.48);
   for(const n of [-.48,.48])block(g,m.blue,X+.30+n,Y+1.79,Z+.43,.83,1.14,.19);
   block(g,m.oxide,X+.10,Y+2.75,Z-.04,3.59,.41,2.01);
   for(const n of [-1,0,1])block(g,m.ceramic,X+n*.8,Y+3.03,Z-.22,.55,.17,1.63);
  }
 }
 const traces=[
 [[-26,-.3],[-19,-.6],[-13,2.1],[-8,3.2],[-3.5,3.7],[.4,4.1],[4.1,2.8],[5.1,-.4],[5.3,-4.2],[3.5,-8.5],[1.05,-12.2],[.4,-19.5]],
 [[5.1,-.4],[9.1,-.7],[12.7,-2.6],[15.2,-3.5]],
 [[.4,4.1],[4.2,8.4],[8.5,10.5],[15.4,11.3],[20.0,9.8]]
 ];

 // A torn field cable and pale oxide rim in the wheel ruts; intermittent
 // traces do not read as competing asphalt roads or new collision.
 const road=makeSurveyPalette();
 for(const r of traces)civicPavers(g,map,r.map(([dx,dz])=>[x+dx,z+dz]),.79,road);
 // Make the eastern haul-road hairpin legible from inside the gate. The
 // inner trail wraps the signal shelf; outside, it turns north between
 // two stone spurs rather than pointing uselessly into their cliff faces.
 const switchback=[[216.5,106.5],[219.5,108.3],[222.8,107.3],[224.5,108.75],[224.55,110.5],[225.6,111.8],[227.65,113.7],[230.7,114.0],[232.7,112.5],[231.9,110.0],[230.5,108.2],[231.3,106.6]];
 civicPavers(g,map,switchback,2.55,road);
 const verts=[],colors=[];
 const plate=(coords,color)=>{
   if(!coords.every(([dx,dz])=>map.isWalkable(Math.floor(x+dx),Math.floor(z+dz))))return;
   const c=new T.Color(color);for(const i of [0,2,1,0,3,2]){let [dx,dz]=coords[i];verts.push(x+dx,map.groundY(x+dx,z+dz)+.078,z+dz);colors.push(c.r,c.g,c.b);}
 };
 // The shelter was cut INTO the station apron: its flush circular vault
 // door becomes the Keep's foundation when claimed. No tall blockers inside
 // the playable floor. Cantilevered stud/rib fragments survive where the
 // old arc banked against the cliff.
 for(let k=0;k<29;k++){let a=k*Math.PI*2/29,b=(k+.94)*Math.PI*2/29;if(k===3||k===8||k===21)continue;
  const ring=(r,R,c)=>plate([[Math.cos(a)*r,Math.sin(a)*r],[Math.cos(b)*r,Math.sin(b)*r],[Math.cos(b)*R,Math.sin(b)*R],[Math.cos(a)*R,Math.sin(a)*R]],c);
  ring(3.45,3.78,k%5?0x4e5e5a:0x886b48);ring(3.80,4.48,k%7?0x929185:0x777963);
  if(k%4!==1)ring(4.51,4.61,0xad8c55);
  if(k%4===1)ring(1.2,3.3,0x6a7770)
 }
 // The convoy once brought receiver sections up the bend on a two-rail
 // transfer carriage. Broken sleepers and sunken twin rails follow the
 // actual paved approach; no prop narrows the live firing/traffic apron.
 const track=[[-20,-.65],[-15,.92],[-10,2.42],[-5,3.38],[-1,4.04],[2,3.75],[4.2,2.6],[5.1,-.45],[5.25,-3.7],[4.3,-6.8],[2.24,-10.5]];
 let cumulative=0;
 for(let i=1;i<track.length;i++){
  const [ax,az]=track[i-1],[bx,bz]=track[i],len=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/len,dz=(bz-az)/len;
  const at=(d,t)=>[ax+dx*d-dz*t,az+dz*d+dx*t];
  const rect=(a,b,l,r,color)=>plate([at(a,l),at(b,l),at(b,r),at(a,r)],color);
  for(let d=.45-(cumulative%1.07);d<len-.16;d+=1.07){
   if(d<0||((Math.round((d+cumulative)/1.07)+3)%9===0))continue;
   rect(d,d+.17,-.77,.77,0x6d6556);
  }
  for(const o of [-.52,.52]){
   rect(.06,len-.08,o-.077,o+.077,0x645044);
   rect(.08,len-.12,o-.027,o+.023,0xb6ac94);
  }
  cumulative+=len;
 }
 // Slabs of the abandoned motor court stop at the salvage track. Broken
 // corners and plant-filled gaps interrupt the grid as it approaches turf.
 for(let row=0;row<4;row++)for(let col=0;col<6;col++){
  if((row+col*7)%13===0||row===3&&col>3)continue;
  let X=-13.25+col*1.62+row*.11,Z=-5.8+row*1.38,cr=(row+col)%4;
  plate([[X+.10,Z],[X+1.53,Z+.07],[X+1.47,Z+1.27],[X+(cr===1?.41:.05),Z+1.25]],cr===1?0x7c8173:cr===2?0x9c9a86:0x8c9080);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();const emblem=new T.Mesh(geo,road.street);emblem.receiveShadow=true;g.add(emblem);
 return anchors
}
