import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
import {TILE} from './config.js';
const row=(x,z,n)=>Array.from({length:n},(_,i)=>[x+i,z]);
const col=(x,z,n)=>Array.from({length:n},(_,i)=>[x,z+i]);
// Original ridge refuge lore. No tile reclassification: retain the played
// open grass battle frontage, forest/rock boundary and ridge alignment.
const wards=[
 ['Feast Gate',0,1,[['Hearth · western tie',row(239,270,4)],['Feast Gate',row(243,270,2)],['Hearth · turn',row(245,270,2)],['Court · northeast bench',row(246,271,6)]]],
 ['Pantry Gate',-1,0,[['Pantry · curb',col(251,272,1)],['Pantry Gate',col(251,273,2)],['Pantry · joint',row(251,275,3)],['Pantry · buttress',col(253,276,3)]]]
];
export function hearthWorks(plots){let id=Math.max(0,...plots.map(p=>p.id))+1;
const guns=[['Banner Bastion',242,273,'Feast Gate'],['Hearth Bastion',246,273,'Pantry Gate'],['Grazer Watch',239,264,'north farm'],['Drovers Watch',258,268,'east farm']];
for(const [i,p]of plots.filter(v=>v.kind==='tower').entries()){const [name,x,z,serves]=guns[i];Object.assign(p,{name,x,z,serves,cx:x+1,cz:z+1,hearthGun:i<2,hearthOutpost:i>=2});}
for(const [g,dx,dz,parts]of wards){const gate=parts.find(p=>p[0]===g)[1][0],ext=parts.flatMap(p=>p[1]);for(const [name,tiles]of parts){const [x,z]=tiles[tiles.length>>1],entry=name===g;plots.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,name,x,z,size:1,cx:x+.5,cz:z+.5,anchor:[x,z],tiles,gate:entry?gate:null,arch:entry?tiles:[],wardGate:gate,wardTiles:ext,wallWalk:entry?[]:tiles.map(([a,b])=>[a,b,dx,dz]),tier:0,paid:0,branch:null});}}return plots;}

export const HEARTH_ROUTES={
 feast:[[243.4,268.35],[243.45,270.55],[243.72,271.8],[244.5,273.1],[244.5,275.6],[249.35,276.45],[249.6,279.2],[249.7,281.45]],
 pantry:[[254.25,273.1],[252.65,273.4],[251.5,273.55],[249.75,273.58],[249.5,275.4],[249.35,276.45],[249.6,279.2],[249.7,281.45]],
 larder:[[249.7,281.45],[248.35,283.23],[246.42,284.9],[245.22,287.22],[245.28,289.35],[245.16,291.52]]};
export function gradeHearth(m){if(m.size!==384)return;m.hearthField=new Uint8Array(m.size*m.size);m.hearthWear=new Uint8Array(m.size*m.size);
for(let z=263;z<304;z++)for(let x=228;x<265;x++){const k=m.idx(x,z),fade=Math.max(0,Math.min(1,(x-228)/5,(265-x)/5,(z-263)/5,(304-z)/5));if(!fade||m.tiles[k]===TILE.WATER)continue;
const terrace=Math.exp(-((x-251.2)**2/45+(z-284.8)**2/53)),larder=Math.exp(-((x-246)**2/21+(z-291.4)**2/32)),shoulder=Math.exp(-((x-241)**2/21+(z-274.0)**2/55));
m.ledgeH[k]+=fade*(3.35*terrace+1.56*shoulder-.63*larder);if(m.isWalkable(x,z))m.ledgeH[k]=Math.max(.51,m.ledgeH[k]);
m.hearthField[k]=fade*255;m.hearthWear[k]=fade*255*Math.exp(-((x-249.9)**2/8+(z-281)**2/43));}}
export function syncHearth(a,T,vision){
 const sitePlots=landmarkPlots(a.game,a.map,'played-SE');if(!a.game.hartsTable||!a.terrain)return;const show=landmarkInSight(a.map,'played-SE',vision);let root=a.terrain.userData.hartsTable;if(!root&&!show)return;
 if(!root){root=new T.Group();a.terrain.add(root);a.terrain.userData.hartsTable=root;const m=a.map,Y=(x,z)=>m.groundY(x,z),mat=h=>new T.MeshStandardMaterial({color:h,roughness:.93,side:T.DoubleSide}),chalk=mat(0xcec3a7),sand=mat(0xb2a38e),shale=mat(0x777873),black=mat(0x464842),rust=mat(0x986948),oak=mat(0x725d49),green=mat(0x718383);
 const patch=(x,z)=>{const g=new T.Group();root.add(g);g.userData.at=[x,z];return g;},mesh=(g,geo,ma,x,y,z)=>{const b=new T.Mesh(geo,ma);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;g.add(b);if(g.userData.cell!=null){b.userData.cell=g.userData.cell;b.userData.pick=b.raycast;}return b;},
 box=(g,x,y,z,w,h,d,ma,yaw=0)=>{const b=mesh(g,new T.BoxGeometry(w,h,d),ma,x,y,z);b.rotation.y=yaw;return b;},
 rod=(g,A,B,r,R,ma,n=7)=>{const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a),o=mesh(g,new T.CylinderGeometry(R,r,v.length(),n),ma,0,0,0);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.position.copy(a.lerp(b,.5));return o;};


 // The high hall was built along the real stone face, not across the
 // source grass battlefront. A great antler trophy survives on the hearth
 // gable. A storm tore off the gallery roof: tables and oven are exposed.
 const brick=mat(0x975c43),red=mat(0x945040),ivory=mat(0xe0cf9b),iron=mat(0x414a4b);
 {const x=255.55,z=284.96,g=patch(x,z),base=Y(x,z),fl=base+.32;
 const deck=box(g,x,fl,z,3.9,.44,5.30,sand);
 // Tall end fireplace clad in local stone and two narrow ovens. Broken
 // wall rank, triangular tied rafters and an open side toward the path.
 for(let r=0;r<6;r++)for(let c=0;c<4;c++){
 const cx=x-1.22+c*.79,cz=z+1.30,h=fl+.28+r*.49;if(r<3&&(c===1||c===2))continue;
 box(g,cx,h,cz,.75,.46,.68,r%2?brick:rust);}
 box(g,x,fl+.69,z+1.19,1.15,.94,.45,black);box(g,x,fl+.19,z+1.61,1.29,.24,.48,shale);
 for(let j=0;j<3;j++){const q=z-2.40+j*1.96;for(const side of [-1,1]){const xx=x+side*1.59;
 box(g,xx,fl+1.1,q,.24,2.2,.28,oak);
 rod(g,[xx,fl+2.12,q],[x,fl+3.60,q],.13,.11,oak);
 }rod(g,[x-1.65,fl+2.17,q],[x+1.65,fl+2.17,q],.12,.12,oak);}
 for(let j=0;j<5;j++)for(let k=0;k<3;k++){if((j>1&&k===0)||(j===4&&k<2))continue;const b=box(g,x+.4+k*.44,fl+3.45-k*.38,z-2.0+j*.76,.63,.16,.80,(j+k)%2?red:brick);b.rotation.z=-.70;}
 // Spread antlers fork upward and out; the negative space above the
 // gable is their silhouette. No glowing sci-fi sign or pasted icon.
 const cz=z+2.04,cy=fl+4.0;box(g,x,cy-.42,cz-.1,.90,1.19,.24,red);const skull=mesh(g,new T.IcosahedronGeometry(.64,0),ivory,x,cy+.12,cz);skull.scale.set(.53,.98,.40);
 for(const d of [-1,1]){const beam=(A,B,r,R)=>rod(g,[x+1.18*d*A[0],cy+1.50*A[1],cz-.82*A[1]+A[2]],[x+1.18*d*B[0],cy+1.50*B[1],cz-.82*B[1]+B[2]],r*1.44,R*1.44,ivory,6);
 const pts=[[.10,.22,0],[.66,.80,-.17],[1.34,1.04,-.22],[2,1.57,-.26],[2.32,2.27,-.46],[2.25,2.62,-.51]];
 for(let j=1;j<pts.length;j++)beam(pts[j-1],pts[j],.15-j*.021,.14-j*.023);
 beam([.78,.81,-.15],[.71,1.46,.10],.096,.040);beam([.71,1.46,.10],[.83,1.76,.13],.042,.010);
 beam([1.40,1.10,-.20],[1.42,1.89,-.08],.089,.028);beam([1.42,1.89,-.08],[1.57,2.18,-.05],.028,.007);
 beam([1.97,1.55,-.26],[2.56,1.89,-.18],.086,.022);}
 // Long serving table and benches run down the surviving open hall.
 box(g,x,fl+.90,z-.75,1.07,.20,2.68,oak);for(const d of [-1,1]){box(g,x+d*.85,fl+.61,z-.75,.24,.17,2.52,oak);box(g,x,fl+.56,z-.75+d*.89,.24,.68,.33,oak);}
 for(const dz of [-1.45,-.71,-.12]){const b=mesh(g,new T.CylinderGeometry(.21,.13,.08,8),ivory,x+.25,fl+1.04,z+dz);}
 }
 const ground=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 function bed(points,width,colors){const prof=[-1,-.83,-.61,0,.61,.83,1],dirs=points.map((q,i)=>{const A=points[Math.max(i-1,0)],B=points[Math.min(i+1,points.length-1)],dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz);return [dz/L,-dx/L];});let dist=0;
 for(let i=1;i<points.length;i++){const [x,z]=points[i-1],[u,v]=points[i],l=Math.hypot(u-x,v-z),n=Math.ceil(l*2.6),vs=[],cc=[],p=patch((x+u)/2,(z+v)/2);for(let j=0;j<n;j++)for(let q=0;q<6;q++)for(const [dt,dk]of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){const f=(j+dt)/n,k=q+dk,w=prof[k]*width*(1+.09*Math.sin(dist+l*f+k*.13)),cx=x+(u-x)*f+w*(dirs[i-1][0]*(1-f)+dirs[i][0]*f),cz=z+(v-z)*f+w*(dirs[i-1][1]*(1-f)+dirs[i][1]*f);vs.push(cx,Y(cx,cz)+.055,cz);const c=new T.Color(colors[k]).multiplyScalar(.94+.06*Math.sin(cx*1.6+cz*.8));cc.push(...c.toArray(),(k===0||k===6)?.06:.94);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setAttribute('color',new T.Float32BufferAttribute(cc,4));geo.computeVertexNormals();mesh(p,geo,ground,0,0,0);dist+=l;}}

 // Swept diagonal skid with exposed ribs, and the narrower red-earth mine
 // courier trail. The dispatch gates meet the threshold/road rather than
 // forming another square around the keep.


 bed(HEARTH_ROUTES.feast,.89,[0x77715c,0x8c876d,0xa0957a,0xb6a88a,0xa5977c,0x958773,0x7d745d]);
 bed(HEARTH_ROUTES.pantry,.58,[0x785e45,0x84684d,0x998464,0xab906f,0xa28a68,0x8b7255,0x796047]);
 bed(HEARTH_ROUTES.larder,.72,[0x76654c,0x80684d,0x9d8464,0xa78d6a,0x998361,0x836b51,0x77624c]);
 // A fan of broad serving steps wraps the headland; the long community
 // table points downhill toward the founding court and southern pantry lots.
 for(let j=0;j<7;j++){const x=249.7+.44*j,z=282.55+.25*j,p=patch(x,z),h=Y(x,z);
 const A=[x-.48,Y(x-.48,z+.53)+.12,z+.53],B=[x+.42,Y(x+.42,z-.56)+.13,z-.56];rod(p,A,B,.14,.14,j%3?shale:sand,5);}
 for(const [x,z,L]of [[254.65,286,2.35],[253.8,285.1,1.70],[255.8,286.9,2.52]]){if(m.isWalkable(x|0,z|0))continue;const p=patch(x,z),h=Y(x,z);box(p,x,h+.69,z,.64,.19,L,oak,-.32);for(const d of [-.34,.34])box(p,x+d*.27,h+.36,z+d*L,.27,.69,.23,black,-.32);}

 // The visible feast terrace nestles against the *existing* rock flank,
 // shelving downward to the larder. Low setts are draped on traversable
 // ground and fade back to meadow before the outer battle frontage.
 for(let r=0;r<9;r++)for(let c=0;c<7;c++){if((r===0||r===8)&&c<2||c===0&&(r<3||r>5))continue;
 let x=249.15+c*.62+.13*Math.sin(r*.75),z=282.4+r*.70+.09*(c%2);if(!m.isWalkable(x|0,z|0))continue;
 const p=patch(x,z),coords=[];for(const [u,v]of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
 let xx=x+.294*u,zz=z+.328*v;coords.push(xx,Y(xx,zz)+.13,zz);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.computeVertexNormals();mesh(p,geo,(c+r)%6===0?shale:(r+c)%4===0?chalk:sand,0,0,0);}
 // Communal high table straddles two natural rock benches; keep each long
 // piece within blocked headland, never erect scenery in the hero lane.
 {const g=patch(253.5,285.8),x=253.88,z=285.48,h=Y(x,z)+1.04,w=.92;
 box(g,x,h,z,w,.23,4.8,oak);for(const dz of [-1.9,0,1.9])box(g,x,h-.45,z+dz,.52,.82,.21,shale);
 for(const sign of [-1,1])for(const dz of [-1.5,.90])box(g,x+sign*.70,h-.25,z+dz,.25,.15,1.35,oak);
 box(g,x,h+.15,z,.36,.047,4.59,red);
 for(const dz of [-1.75,-.96,.15,1.44]){const o=mesh(g,new T.CylinderGeometry(.20,.13,.09,8),chalk,x+.27,h+.18,z+dz);
 const pot=mesh(g,new T.SphereGeometry(.22,6,4),rust,x-.27,h+.27,z+dz+.21);pot.scale.set(1,.75,1);}
 }
 for(const p of hearthWorks([]).filter(v=>v.ruinSection)){const S=patch(p.cx,p.cz);S.userData.name=p.name;const vert=p.wardGate[0]===251;for(const [j,[x,z]]of p.tiles.entries()){
 S.userData.cell=m.idx(x,z);const cx=x+.5,cz=z+.5,h=Y(cx,cz),a=vert?Math.PI/2:0;box(S,cx,h+.10,cz,.98,.20,.64,black,a);if(p.gate){const off=j?.24:-.24;box(S,cx+(!vert?off:0),h+.44,cz+(vert?off:0),.27,.84,.54,chalk,a);continue;}
 const b=box(S,cx,h+.36,cz,.83,.53+.19*Math.sin(x+z),.46,j%3===0?shale:oak,a);b.rotation.z=.22*Math.cos(x+z);if(j===0)box(S,cx,h+.65,cz,.66,.16,.37,chalk,a);
if(j===0&&!p.gate){box(S,cx,h+.92,cz,.20,.70,.21,oak);const b=box(S,cx,h+1.10,cz,.29,.37,.10,red,a);b.rotation.z=.19;}
 }}
 }
 root.visible=show;if(!show)return;for(const p of root.children){const at=p.userData.at,b=p.userData.name&&sitePlots.find(v=>v.name===p.userData.name);p.userData.plotId=b?.id;p.visible=(!b?.tier||b.ruined)&&!(p.userData.depleted&&sitePlots.some(t=>t.kind==='mine'&&t.tier))&&vision.some(s=>Math.hypot(s.x-at[0],s.z-at[1])<s.radius);if(p.visible&&b?.ruined)for(const c of p.children){c.visible=!a.game.occ[c.userData.cell];c.raycast=c.visible?c.userData.pick:()=>{};}}
}
