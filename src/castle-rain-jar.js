import {TILE} from './config.js';
const row=(x,z,n)=>Array.from({length:n},(_,i)=>[x+i,z]);
const col=(x,z,n)=>Array.from({length:n},(_,i)=>[x,z+i]);
// Original water depot on the documented played-south desert site.
// The input sand, rock, shoreline and north approach are never reclassified.
const wards=[
 ['Caravan Gate',0,1,[['Throat · tie',row(273,362,3)],['Throat · trough',row(276,362,3)],['Caravan Gate',row(279,362,2)],['Gutter · west lip',row(281,362,4)],['Gutter · step',row(284,361,6)],['Gutter · right lip',row(289,362,4)]]],
 ['Pitcher Gate',-1,0,[['Pitcher · cheek',col(292,363,2)],['Pitcher Gate',col(292,365,2)],['Pitcher · lower gutter',col(292,367,4)],['Pitcher · heel',col(291,370,3)]]],
 ['Caravan Gate',0,-1,[['Pan · east curve',row(286,372,5)],['Pan · lower curb',row(279,373,8)],['Pan · western riser',[[279,372],[279,371],[278,371],[277,371]]],['Pan · clay tie',row(275,371,2)]]]
];
export function jarWorks(plots){let id=Math.max(0,...plots.map(p=>p.id))+1;
const guns=[['Caravan Bastion',278,364,'Caravan Gate'],['Pitcher Bastion',288,365,'Pitcher Gate'],['Mill Watch',276,350,'north mill'],['Ore Watch',268,361,'west dig']];
for(const [i,p]of plots.filter(v=>v.kind==='tower').entries()){const [name,x,z,serves]=guns[i];Object.assign(p,{name,x,z,serves,cx:x+1,cz:z+1,jarGun:i<2,jarOutpost:i>=2});}
for(const [g,dx,dz,parts]of wards){const gate=wards.flatMap(w=>w[3]).find(p=>p[0]===g)[1][0],ext=parts.some(p=>p[0]===g)?parts.flatMap(p=>p[1]):[...wards[0][3].flatMap(p=>p[1]),...parts.flatMap(p=>p[1])];for(const [name,tiles]of parts){const [x,z]=tiles[tiles.length>>1],entry=name===g;plots.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,name,x,z,size:1,cx:x+.5,cz:z+.5,anchor:[x,z],tiles,gate:entry?gate:null,arch:entry?tiles:[],wardGate:gate,wardTiles:ext,wallWalk:entry?[]:tiles.map(([a,b])=>[a,b,dx,dz]),tier:0,paid:0,branch:null});}}return plots;}


export const JAR_ROUTES={
 caravan:[[279.45,359.95],[279.45,362.58],[280.65,363.74],[283.97,364.05],[284.65,365.25],[284.54,368.12]],
 pitcher:[[295.25,365.6],[293.5,365.62],[292.55,365.59],[291.05,365.6],[290.4,367.74],[288.12,368.37],[284.54,368.12]],
 mill:[[279.45,359.95],[278.45,357.68],[278.4,355.5],[277.56,353.44],[275.46,352.6]]};
export function gradeJar(m){if(m.size!==384)return;m.jarField=new Uint8Array(m.size*m.size);m.jarWear=new Uint8Array(m.size*m.size);
for(let z=345;z<=381;z++)for(let x=266;x<=301;x++){const k=m.idx(x,z);if(m.tiles[k]===TILE.WATER)continue;const fade=Math.min(1,(x-266)/5,(301-x)/5,(z-345)/5,(382-z)/5);
const radius=Math.hypot((x-274.6)/7.2,(z-366.0)/7.5),berm=2.10*Math.exp(-((radius-1.2)**2)/.12),cut=Math.exp(-((z-370.4+.2*(x-283))**2)/6-(x-284)**2/91),berth=Math.exp(-((x-284)**2/42+(z-366)**2/26));
m.ledgeH[k]+=fade*(1.38*berth+berm-1.25*cut+.83*Math.exp(-((x-278)**2/32+(z-358)**2/41)));if(m.isWalkable(x,z))m.ledgeH[k]=Math.max(.55,m.ledgeH[k]);
m.jarField[k]=Math.round(255*fade);m.jarWear[k]=Math.round(255*fade*Math.max(cut,.69*Math.exp(-((radius-.91)**2)/.10)));}}
export function syncJar(a,T,vision){if(!a.game.rainJar||!a.terrain)return;const owner=a.game.phase!=='found'&&a.map.sites[a.game.site]?.referenceId==='played-south',show=owner||vision.some(v=>Math.hypot(v.x-282,v.z-367)<v.radius+30);let root=a.terrain.userData.rainJar;if(!root&&!show)return;
 if(!root){root=new T.Group();a.terrain.add(root);a.terrain.userData.rainJar=root;const m=a.map,Y=(x,z)=>m.groundY(x,z),mat=h=>new T.MeshStandardMaterial({color:h,roughness:.93,side:T.DoubleSide}),chalk=mat(0xcec3a7),sand=mat(0xb2a38e),shale=mat(0x777873),black=mat(0x464842),rust=mat(0x986948),oak=mat(0x725d49),green=mat(0x718383);
 const patch=(x,z)=>{const g=new T.Group();root.add(g);g.userData.at=[x,z];return g;},mesh=(g,geo,ma,x,y,z)=>{const b=new T.Mesh(geo,ma);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;g.add(b);if(g.userData.cell!=null){b.userData.cell=g.userData.cell;b.userData.pick=b.raycast;}return b;},
 box=(g,x,y,z,w,h,d,ma,yaw=0)=>{const b=mesh(g,new T.BoxGeometry(w,h,d),ma,x,y,z);b.rotation.y=yaw;return b;},
 rod=(g,A,B,r,R,ma,n=7)=>{const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a),o=mesh(g,new T.CylinderGeometry(R,r,v.length(),n),ma,0,0,0);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.position.copy(a.lerp(b,.5));return o;};



 // A split, double-walled ceramic vessel. Gaps in both shell and lip let
 // the scout see the hollow bed instead of mistaking the jar for an orb.
 const terra=mat(0xbd6e46),sun=mat(0xdb9c69),burn=mat(0x8a4b35),glaze=mat(0x387a81),salt=mat(0xe1cc9c),iron=mat(0x474b45);
 const X=274.7,Z=366.9,g=patch(X,Z),H=Y(X,Z)-.36;
 g.userData.landmark="great-jar";
 const profile=[[.54,0],[1.16,.22],[1.64,.84],[1.89,1.68],[1.82,2.55],[1.52,3.22],[.99,3.68],[.83,4.08],[.99,4.24],[1.13,4.29],[1.12,4.48],[.88,4.53],[.74,4.36],[.72,4.05],[.89,3.59],[1.37,3.13],[1.65,2.50],[1.72,1.68],[1.45,.86],[.95,.39],[.25,.22]];

 const K=1.56,vert=1.54;
 // A fracture takes a step around three different courses rather than
 // slicing a perfect orange wedge out of an otherwise immaculate amphora.
 const bounds=h=>h<.55?[.085,6.16]:h<1.25?[.27,6.02]:h<2.30?[.53,5.97]:h<2.94?[.37,5.76]:h<3.56?[.70,5.89]:h<4.17?[.79,5.72]:[.62,5.74];
 function sheath(pr,ma,full=false){const vs=[],ix=[],N=36;for(let j=0;j<pr.length;j++){
 const [r,h]=pr[j],[a,b]=bounds(h);for(let k=0;k<=N;k++){const q=a+(b-a)*k/N,grain=.019*Math.cos(q*8.0+h*2.9)+.011*Math.sin(q*17+h*1.6),Hh=h+(h>4?.037*Math.sin(q*5.8):0);
 vs.push(X+(r+grain)*K*Math.sin(q),H+Hh*vert,Z+(r+grain)*K*Math.cos(q));if(j&&k){const i=j*(N+1)+k;ix.push(i-N-2,i-N-1,i,i-N-2,i,i-1);}}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setIndex(ix);geo.computeVertexNormals();mesh(g,geo,ma,0,0,0);}
 sheath(profile,terra);sheath([[1.54,3.19],[1.64,3.02]],glaze);sheath([[1.73,2.86],[1.77,2.73]],salt);sheath([[1.0,4.23],[1.14,4.27],[1.14,4.40]],glaze);
 for(const side of [-1,1]){const A=[[1.14,3.64],[1.85,3.76],[2.16,3.51],[2.19,3.1],[2.07,2.68],[1.66,2.27]];for(let n=1;n<A.length;n++)rod(g,[X+side*K*A[n-1][0],H+vert*A[n-1][1],Z],[X+side*K*A[n][0],H+vert*A[n][1],Z],.20,.18,n%2?burn:terra,9);}
 // Jagged exposed cross sections in cream stoneware on the broken lip.
 for(let side=0;side<2;side++)for(let n=1;n<12;n++){const [r,h]=profile[n-1],[q,k]=profile[n],a=bounds(h)[side],b=bounds(k)[side];
 rod(g,[X+r*K*Math.sin(a),H+h*vert,Z+r*K*Math.cos(a)],[X+q*K*Math.sin(b),H+k*vert,Z+q*K*Math.cos(b)],.064,.049,sun,5);}
 {const A=[[1.28,.38,.97],[.82,.61,1.45],[.50,.38,1.9],[-.1,.51,2.28]],shift=[X+.15,Z+1.86];for(let i=0;i<A.length;i++){const [x,h,z]=A[i],p=mesh(g,new T.IcosahedronGeometry(.50,0),i===0?glaze:terra,shift[0]+x,H+h,shift[1]+z);p.scale.set(1.1,.44,.61);p.rotation.z=-.22;}}
 const ground=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 function bed(points,width,colors){const prof=[-1,-.83,-.61,0,.61,.83,1],dirs=points.map((q,i)=>{const A=points[Math.max(i-1,0)],B=points[Math.min(i+1,points.length-1)],dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz);return [dz/L,-dx/L];});let dist=0;
 for(let i=1;i<points.length;i++){const [x,z]=points[i-1],[u,v]=points[i],l=Math.hypot(u-x,v-z),n=Math.ceil(l*2.6),vs=[],cc=[],p=patch((x+u)/2,(z+v)/2);for(let j=0;j<n;j++)for(let q=0;q<6;q++)for(const [dt,dk]of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){const f=(j+dt)/n,k=q+dk,w=prof[k]*width*(1+.09*Math.sin(dist+l*f+k*.13)),cx=x+(u-x)*f+w*(dirs[i-1][0]*(1-f)+dirs[i][0]*f),cz=z+(v-z)*f+w*(dirs[i-1][1]*(1-f)+dirs[i][1]*f);vs.push(cx,Y(cx,cz)+.055,cz);const c=new T.Color(colors[k]).multiplyScalar(.94+.06*Math.sin(cx*1.6+cz*.8));cc.push(...c.toArray(),(k===0||k===6)?.06:.94);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setAttribute('color',new T.Float32BufferAttribute(cc,4));geo.computeVertexNormals();mesh(p,geo,ground,0,0,0);dist+=l;}}

 // Swept diagonal skid with exposed ribs, and the narrower red-earth mine
 // courier trail. The dispatch gates meet the threshold/road rather than
 // forming another square around the keep.



 // The cart road remains wide and sandy. The bed of the dry settling
 // pan curls south from the lost spout; mineral shelves step down one by
 // one past the keep and reconnect to the eastern pitcher carriers' lane.
 bed(JAR_ROUTES.caravan,.97,[0xaa906f,0xaf8e68,0xc8aa7a,0xd5b78a,0xc9a67a,0xb29370,0xac976f]);
 bed(JAR_ROUTES.pitcher,.58,[0x9a7b5a,0xb28d67,0xbd9e74,0xc5a67e,0xb3936b,0xa2825c,0xaa8964]);
 bed(JAR_ROUTES.mill,.66,[0x947852,0xab8d67,0xbb9b71,0xba9e75,0xbf9f76,0xb6936b,0xa88b63]);
 const basin=[[277.4,369.4],[278.7,370.4],[281.0,370.8],[283.1,371.15],[285.7,370.98],[288.30,370.2],[289.8,369.22],[291.0,368.18]];
 bed(basin,1.22,[0x9f8067,0xe1c79e,0xba9f80,0xc3ac95,0xc8ad90,0xe0c6a2,0xab8c70]);
 for(let a=0;a<basin.length-1;a++){const [x,z]=basin[a],[u,v]=basin[a+1],d=Math.hypot(u-x,v-z),n=Math.ceil(d/.80),nx=(v-z)/d,nz=(x-u)/d;
 for(let j=0;j<n;j++){const t=(j+.5)/n,cx=x+(u-x)*t+nx*.92,cz=z+(v-z)*t+nz*.92,q=patch(cx,cz),b=box(q,cx,Y(cx,cz)+.10,cz,.68,.20,.29,(j+a)%3?sand:terra,-Math.atan2(v-z,u-x));b.rotation.z=.06*Math.sin(cx);}}

 // Three stepped, empty settling cells have a shared clay sluice.
 // Each low bed follows the simulation surface: none blocks a sortie.
 const pan=(x,z,rx,rz,yaw,seed)=>{const g=patch(x,z),co=Math.cos(yaw),si=Math.sin(yaw),at=(u,v)=>{const X=x+u*co-v*si,Z=z+u*si+v*co;return [X,Y(X,Z),Z];},ring=[],n=13;
 for(let k=0;k<n;k++){let th=k*Math.PI*2/n,w=1+.10*Math.sin(k*2.53+seed);ring.push([rx*w*Math.cos(th),rz*w*Math.sin(th)]);}
 for(let i=0;i<n;i++){const A=ring[i],B=ring[(i+1)%n],M=at(0,0),aa=at(...A),bb=at(...B),tri=[M[0],M[1]+.15,M[2],aa[0],aa[1]+.17,aa[2],bb[0],bb[1]+.17,bb[2]],geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(tri,3));geo.computeVertexNormals();mesh(g,geo,(i+seed)%5===0?sand:salt,0,0,0);
 if((i+seed)%7===0)continue;rod(g,[aa[0],aa[1]+.25,aa[2]],[bb[0],bb[1]+.25,bb[2]],.16,.15,(i+seed)%3===0?glaze:terra,5);}
 for(let k=0;k<3;k++){const q=at(-.31*rx+k*rx*.25,rz*(.25-.17*k)),v=at(-.17*rx+k*rx*.28,rz*(-.33+.14*k));rod(g,[q[0],q[1]+.17,q[2]],[v[0],v[1]+.17,v[2]],.045,.024,burn,5);}};
 pan(279.78,369.62,1.69,.87,.30,1);pan(283.64,370.38,2.00,1.02,-.04,5);pan(288.15,369.45,2.04,1.1,-.34,3);
 // Alternating neck-height ceramic lips physically spill toward the
 // next pan; there is no invented lake in the southern desert.
 for(const [x,z]of [[281.65,370.13],[285.83,370.01]]){const g=patch(x,z),h=Y(x,z);box(g,x,h+.21,z,.94,.32,.42,burn);for(const d of [-.22,.22])box(g,x,h+.39,z+d,.95,.19,.14,glaze);}
 // Cliff-backed spout and aqueduct footings, all on the original solid
 // island. The stoneware gutter points down to the pale evaporite pan.
 for(let j=0;j<4;j++){const x=274.9+j*.52,z=368.1+j*.35;if(m.isWalkable(x|0,z|0))continue;let q=patch(x,z),h=Y(x,z);
 box(q,x,h+.53,z,.43,.98,.49,burn,.38);box(q,x,h+1.0,z,.90,.24,.56,glaze,-.57);}
 for(let j=0;j<7;j++){const x=277.70+j*.48,z=369.45+j*.21,q=patch(x,z);box(q,x,Y(x,z)+.07,z,.59,.12,.96,j%2?salt:sand,-.45);}
 for(const p of jarWorks([]).filter(v=>v.ruinSection)){const S=patch(p.cx,p.cz);S.userData.name=p.name;const vert=p.wardGate[0]===292;for(const [j,[x,z]]of p.tiles.entries()){
 S.userData.cell=m.idx(x,z);const cx=x+.5,cz=z+.5,h=Y(cx,cz),a=vert?Math.PI/2:0;box(S,cx,h+.10,cz,.98,.20,.64,black,a);if(p.gate){const off=j?.24:-.24;box(S,cx+(!vert?off:0),h+.44,cz+(vert?off:0),.27,.84,.54,chalk,a);continue;}
 const b=box(S,cx,h+.36,cz,.83,.53+.19*Math.sin(x+z),.46,j%3===0?shale:oak,a);b.rotation.z=.22*Math.cos(x+z);if(j===0)box(S,cx,h+.65,cz,.66,.16,.37,chalk,a);
if(j===0&&!p.gate){const b=box(S,cx,h+.72,cz,.72,.22,.38,terra,a);b.rotation.z=.14;box(S,cx,h+.82,cz,.42,.09,.30,glaze,a);}
 }}
 }
 root.visible=show;if(!show)return;for(const p of root.children){const at=p.userData.at,b=owner&&p.userData.name&&a.game.plots.find(v=>v.name===p.userData.name);p.userData.plotId=b?.id;p.visible=(!b?.tier||b.ruined)&&!(owner&&p.userData.depleted&&a.game.plots.some(t=>t.kind==='mine'&&t.tier))&&vision.some(s=>Math.hypot(s.x-at[0],s.z-at[1])<s.radius);if(p.visible&&b?.ruined)for(const c of p.children){c.visible=!a.game.occ[c.userData.cell];c.raycast=c.visible?c.userData.pick:()=>{};}}
}
