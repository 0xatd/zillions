// P22 original story: refuge stonecutters began a giant portrait of their
// missing founder. They never finished its second eye. Her face and the
// timber trestles look out over the workshop where the cutters vanished.
import {TILE} from './config.js';
const row=(x,z,n)=>Array.from({length:n},(_,i)=>[x+i,z]);
const col=(x,z,n)=>Array.from({length:n},(_,i)=>[x,z+i]);
const parts=[
 ['Procession · rim',row(236,347,4),0,1],['Procession · outer tread',row(239,346,4),0,1],['Procession · brow',row(242,345,4),0,1],
 ['Procession Gate',row(246,345,2),0,1,1],['Procession · turn',row(248,345,4).concat(col(251,346,2)),0,1],
 ['Portrait · upper quarry',[...col(252,347,4)],-1,0],['Portrait · adit jamb',col(252,351,2),-1,0],
 ['Portrait Gate',col(252,353,2),-1,0,1],['Portrait · bench 4',col(252,355,3),-1,0],['Portrait · lower spur',col(252,358,2),-1,0]
];
export function faceWorks(plots){let id=Math.max(0,...plots.map(p=>p.id))+1;
const guns=[['Crown Bastion',244,349,'Procession Gate'],['Cheek Bastion',247,352,'Portrait Gate'],['Ore Watch',257,346,'east quarry'],['Field Watch',239,344,'north farm']];
for(const [i,p]of plots.filter(v=>v.kind==='tower').entries()){const [name,x,z,serves]=guns[i];Object.assign(p,{name,x,z,serves,cx:x+1,cz:z+1,faceGun:i<2,faceOutpost:i>=2});}
for(const [i,[name,tiles,dx,dz,entry]]of parts.entries()){const [x,z]=tiles[tiles.length>>1],gate=parts[i<5?3:7][1][0],ext=parts.slice(i<5?0:5,i<5?5:10).flatMap(p=>p[1]);
plots.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,name,x,z,size:1,cx:x+.5,cz:z+.5,anchor:[x,z],tiles,gate:entry?gate:null,arch:entry?tiles:[],wardGate:gate,wardTiles:ext,wallWalk:entry?[]:tiles.map(([a,b])=>[a,b,dx,dz]),tier:0,paid:0,branch:null});}return plots;}
export const FACE_ROUTES={
 mine:[[251.45,356.4],[250.96,355.3],[250.92,353.85],[252.52,353.64],[254.36,353.15],[256.45,352.56],[258.43,351.47]],
 westMill:[[246.04,356.22],[246.11,357.18],[245.63,359.22],[246.67,360.44],[247.12,362.42],[246.64,364.72],[245.16,366.70],[244.12,368.46]],
 eastMill:[[246.64,364.72],[247.48,365.74],[249.18,367.45],[249.24,369.23]],
 procession:[[245.59,342.18],[246.10,343.54],[246.55,345.40],[246.8,347.33],[247.2,348.86],[247.27,350.86],[246.34,351.74],[245.74,354.02],[246.04,356.22]]};
const slope=(x,z)=>Math.hypot((x-241.6)/9,(z-357)/12);
export function gradeFace(m){if(m.size!==384)return;m.faceDust=new Uint8Array(m.size*m.size);m.faceField=new Uint8Array(m.size*m.size);
 for(let z=335;z<=379;z++)for(let x=226;x<=267;x++){
 const k=m.idx(x,z),fade=Math.max(0,Math.min(1,(x-226)/5,(267-x)/5,(z-335)/6,(379-z)/5));if(!fade||m.tiles[k]===TILE.WATER)continue;
 const r=slope(x+.5,z+.5),bench=1.42*Math.exp(-((r-.93)**2)/.12),mine=Math.exp(-((x-258.2)**2/26+(z-349)**2/18)),timber=Math.exp(-((x-246)**2/38+(z-370.1)**2/31));
 const raised=Math.max(0,4.6-.18*Math.abs(x-239)-.18*Math.abs(z-349));
 // Rising from the back timber hollow, two broad quarry ranks bracket
 // the portrait court. The eastern ore ramp drops into a lower excavation.
 const northRank=2.67*Math.exp(-((z-348.3+.18*(x-245))**2)/32-((x-245)**2)/100);
 const westRank=1.85*Math.exp(-((r-.88)**2)/.04),pit=1.33*Math.exp(-((x-257.8)**2/38+(z-350.5)**2/28));
 m.ledgeH[k]+=fade*(.25+raised+bench+northRank+westRank-1.5*mine-1.25*timber-pit);
 if(m.tiles[k]===TILE.MOUNTAIN){const rock=Math.exp(-((x-236.3)**2/28+(z-361.2)**2/42));m.ledgeH[k]+=fade*rock*(2.4+.22*Math.cos(z*.8));}
 if(m.isWalkable(x,z))m.ledgeH[k]=Math.max(m.ledgeH[k],.51);
 m.faceField[k]=Math.round(255*fade);const dust=.80*Math.exp(-((r-.90)**2)/.14)+.56*mine+.31*Math.exp(-((z-353.3+.21*(x-250))**2)/8);m.faceDust[k]=Math.round(255*Math.min(.90,dust)*fade);}
}
export function syncFace(a,T,vision){if(!a.game.stoneFace||!a.terrain)return;const owner=a.game.phase!=='found'&&a.map.sites[a.game.site]?.referenceId==='P22',show=owner||vision.some(v=>Math.hypot(v.x-249,v.z-358)<v.radius+30);let root=a.terrain.userData.stoneFace;if(!root&&!show)return;
 if(!root){root=new T.Group();a.terrain.add(root);a.terrain.userData.stoneFace=root;const m=a.map,Y=(x,z)=>m.groundY(x,z),mat=h=>new T.MeshStandardMaterial({color:h,roughness:.93,side:T.DoubleSide}),chalk=mat(0xcec3a7),sand=mat(0xb2a38e),shale=mat(0x777873),black=mat(0x464842),rust=mat(0x986948),oak=mat(0x725d49),green=mat(0x718383);
 const patch=(x,z)=>{const g=new T.Group();root.add(g);g.userData.at=[x,z];return g;},mesh=(g,geo,ma,x,y,z)=>{const b=new T.Mesh(geo,ma);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;g.add(b);if(g.userData.cell!=null){b.userData.cell=g.userData.cell;b.userData.pick=b.raycast;}return b;},
 box=(g,x,y,z,w,h,d,ma,yaw=0)=>{const b=mesh(g,new T.BoxGeometry(w,h,d),ma,x,y,z);b.rotation.y=yaw;return b;},
 rod=(g,A,B,r,R,ma,n=7)=>{const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a),o=mesh(g,new T.CylinderGeometry(R,r,v.length(),n),ma,0,0,0);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.position.copy(a.lerp(b,.5));return o;};
 const X=236.7,Z=362.0,H=Y(X,Z)+.08,yaw=.30,tilt=.59,cs=Math.cos(yaw),sn=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt),face=patch(X,Z),P=(u,h,v)=>{h*=1.17;u*=1.09;const forward=v*ct-h*st;return[X+u*cs+forward*sn,H+h*ct+v*st,Z-u*sn+forward*cs];},B=(u,h,v,w,d,l,ma,rz=0)=>{const pos=P(u,h,v),b=box(face,...pos,w*1.09,d*1.17,l,ma,yaw);b.rotation.set(-tilt,yaw,rz,'YXZ');return b;};
 face.userData.landmark="cliff-portrait";
 function fac(points,indices,ma){const vs=[];for(const tri of indices)for(const k of tri)vs.push(...P(...points[k]));const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.computeVertexNormals();return mesh(face,geo,ma,0,0,0);}
 // A full 3-D head hewn from the rock. Broad cheeks taper into an jutting
 // chin; the left temple remains squared-off stock, the right eye is cut.
 const rings=[[-1.15,2.75,1.74,-.55],[.20,2.30,1.66,-.35],[.52,1.46,1.12,.04],[1.13,1.85,1.31,.06],[2.22,2.01,1.59,.05],[3.28,2.15,1.54,.03],[4.12,2.12,1.52,-.01],[4.83,1.87,1.46,-.10],[5.34,1.22,1.19,-.23]];
 const oct=[[-.76,1],[-1,.49],[-1,-.42],[-.59,-1],[.62,-1],[1,-.55],[1,.42],[.76,1]];
 for(let n=0;n<rings.length-1;n++)for(let j=0;j<oct.length;j++){const next=(j+1)%oct.length,at=(k,h)=>{const [y,u,v,o]=rings[h];return [oct[k][0]*u,y,oct[k][1]*v+o];};fac([at(j,n),at(next,n),at(next,n+1),at(j,n+1)],[[0,1,2],[0,2,3]],j<4?shale:n<2?sand:chalk);}
 const last=rings.at(-1);fac(oct.map(([x,z])=>[x*last[1],last[0],z*last[2]+last[3]]),[[0,1,2],[0,2,3],[0,3,4],[0,4,5],[0,5,6],[0,6,7]],sand);
 // Brow / cheek planes and a stone nose with real depth, not a decal. Both
 // socket lips make a directional gaze; the unfinished side is a drill bay.
 function prism(poly,depth,ma){const ps=[...poly,...poly.map(([x,h,v])=>[x,h,v-depth])],L=poly.length,is=[];for(let j=1;j<L-1;j++)is.push([0,j,j+1]);for(let j=0;j<L;j++)is.push([j,(j+1)%L,(j+1)%L+L],[j,(j+1)%L+L,j+L]);fac(ps,is,ma);}
 // A dark hewn socket sits under the projecting brow on the finished
 // cheek. From the normal high game camera the portrait looks up the steps.
 prism([[.20,3.54,1.72],[.79,3.67,1.81],[1.56,3.53,1.52],[1.44,3.14,1.63],[.76,3.08,1.85],[.24,3.24,1.78]],.19,black);
 prism([[.11,3.82,1.64],[.78,3.99,1.85],[1.68,3.79,1.43],[1.42,3.53,1.68],[.47,3.55,1.95]],.35,chalk);
 prism([[.27,3.42,1.72],[.72,3.55,1.78],[1.47,3.42,1.49],[.80,3.20,1.81]],.21,black);
 prism([[.38,3.24,1.81],[.81,3.32,1.89],[1.38,3.37,1.52],[1.04,3.10,1.64],[.56,3.13,1.84]],.16,sand);
 prism([[.49,2.99,1.69],[1.57,3.12,1.42],[1.68,2.54,1.25],[1.12,2.24,1.59],[.51,2.94,1.77]],.26,chalk);
 fac([[-.38,3.66,1.47],[.19,3.72,1.74],[.54,2.35,2.11],[.10,2.17,2.56],[-.55,2.32,2.02],[-.43,2.52,1.56],[.43,2.60,1.56]],[[0,1,3],[0,3,4],[1,2,3],[4,3,2],[4,2,6],[4,6,5]],chalk);
 prism([[-.77,1.59,1.48],[-.26,1.84,1.62],[.10,1.76,1.76],[.33,1.82,1.65],[.91,1.62,1.47],[.27,1.53,1.76]],.22,sand);
 prism([[-.69,1.49,1.52],[.14,1.58,1.79],[.86,1.55,1.53],[.25,1.44,1.71]],.14,black);
 prism([[-.50,1.44,1.54],[.22,1.47,1.78],[.80,1.50,1.52],[.42,1.32,1.69],[-.31,1.27,1.55]],.18,chalk);
 // Unfinished ocular block: stone quarry kerfs, abandoned timber staging
 // with broken outriggers, narrow ladder and a distinctly uncut brow.
 for(let j=0;j<3;j++){B(-1.07,3.18+j*.34,1.56,1.35-j*.09,.27,.40,j===2?shale:sand);for(let k=0;k<3;k++)B(-1.51+k*.35,3.22+j*.34,1.80,.07,.11,.08,black);}
 for(const u of [-2.12,-.65])rod(face,P(u,.0,2.04),P(u,3.67,2.04),.095,.083,oak);rod(face,P(-2.12,.48,2.04),P(-.65,2.76,2.04),.070,.067,oak);
 for(const u of [-2.37,-1.83])rod(face,P(u,.0,2.12),P(u+.15,2.74,2.32),.068,.060,oak);for(let j=0;j<7;j++)rod(face,P(-2.36+j*.018,.31+j*.33,2.17+j*.02),P(-1.83+j*.018,.31+j*.33,2.17+j*.02),.037,.037,oak);
 for(let j=0;j<3;j++)B(-1.36,2.67,1.80+j*.21,2.18,.12,.16,oak);
 // Broad crescent quarry benches, on original blocked slopes only. Faces
 // look into the court; their sheltered southern path leads to scaffold timber.
 for(const [cx,cz]of [[234.9,353.4],[235.4,355],[236.4,357.1],[237.1,358.9],[238.8,363.5],[238.6,365.2],[239.1,366.75],[253.7,360.55],[255.2,362.2],[257.2,363.3]]){
 if(m.isWalkable(cx|0,cz|0))continue;const p=patch(cx,cz),h=Y(cx,cz),r=cz*.33;for(let j=0;j<2;j++){const b=mesh(p,new T.DodecahedronGeometry(1,0),j?sand:shale,cx-j*.14,h-.10+j*.30,cz+.12*j);b.scale.set(.98+.17*Math.sin(r),.37,.77-j*.08);b.rotation.set(.11,r*.4,-.11);}}
 // The unfinished side retains its rough temple and drill stock rather
 // than a matching eye. Volumes are visible against the pale finished profile.
 for(const [u,h,v,w,sz]of [[-1.99,3.29,.39,.77,.91],[-1.73,4.01,.48,.86,.78],[-1.28,4.66,.36,.76,.67]]){
 const pp=P(u,h,v),b=mesh(face,new T.DodecahedronGeometry(.91,0),shale,...pp);b.rotation.set(.10,1.08+u,.23);b.scale.set(w,sz,.82);}
 const ground=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 function bed(points,width,colors){const prof=[-1,-.83,-.61,0,.61,.83,1],dirs=points.map((q,i)=>{const A=points[Math.max(i-1,0)],B=points[Math.min(i+1,points.length-1)],dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz);return [dz/L,-dx/L];});let dist=0;
 for(let i=1;i<points.length;i++){const [x,z]=points[i-1],[u,v]=points[i],l=Math.hypot(u-x,v-z),n=Math.ceil(l*2.6),vs=[],cc=[],p=patch((x+u)/2,(z+v)/2);for(let j=0;j<n;j++)for(let q=0;q<6;q++)for(const [dt,dk]of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){const f=(j+dt)/n,k=q+dk,w=prof[k]*width*(1+.09*Math.sin(dist+l*f+k*.13)),cx=x+(u-x)*f+w*(dirs[i-1][0]*(1-f)+dirs[i][0]*f),cz=z+(v-z)*f+w*(dirs[i-1][1]*(1-f)+dirs[i][1]*f);vs.push(cx,Y(cx,cz)+.055,cz);const c=new T.Color(colors[k]).multiplyScalar(.94+.06*Math.sin(cx*1.6+cz*.8));cc.push(...c.toArray(),(k===0||k===6)?.06:.94);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setAttribute('color',new T.Float32BufferAttribute(cc,4));geo.computeVertexNormals();mesh(p,geo,ground,0,0,0);dist+=l;}}
 bed(FACE_ROUTES.procession,1.02,[0x877b67,0xacaa95,0xa39a86,0xc4b69d,0xa39a86,0xacaa95,0x877b67]);
 bed(FACE_ROUTES.mine,.92,[0x8d7962,0x786c58,0xb5a588,0x988771,0xb5a588,0x786c58,0x8d7962]);for(const path of [FACE_ROUTES.westMill,FACE_ROUTES.eastMill])bed(path,.77,[0x88715a,0x927e5c,0x9d896a,0xaf9977,0x9d896a,0x927e5c,0x88715a]);
 // Broad concentric scarring left by the stonecutters' hand winches. These
 // curved beds follow the actual western bench without obstructing the mills.
 const rank=(rad,a,b)=>Array.from({length:Math.ceil((b-a)/7)+1},(_,i)=>{const q=(a+(b-a)*i/Math.ceil((b-a)/7))*Math.PI/180;return[236.7+rad*Math.cos(q),361.5+.75*rad*Math.sin(q)];});
 // Treads are interrupted on the real service road: shape the worked
 // crescent into short battered shelves, rather than painting two white arcs.
 for(const rad of [5.9,7.18]){const curve=rank(rad,-93,39);
 for(let j=0;j<curve.length-1;j++){const [x,z]=curve[j],[u,v]=curve[j+1],cx=(x+u)/2,cz=(z+v)/2;
 if((cz>357.5&&cz<359.0)||(cz>360.1&&cz<361.5)||!m.isWalkable(cx|0,cz|0))continue;
 const L=Math.hypot(u-x,v-z),nx=(v-z)/L,nz=(x-u)/L,Pp=patch(cx,cz),left=rad<6?.39:.28,top=rad<6?.30:.17,
 A=[x+nx*left,Y(x+nx*left,z+nz*left)+.05,z+nz*left],B=[u+nx*left,Y(u+nx*left,v+nz*left)+.05,v+nz*left],
 C=[u-nx*left,Y(u-nx*left,v-nz*left)+top,v-nz*left],D=[x-nx*left,Y(x-nx*left,z-nz*left)+top,z-nz*left];
 const coords=[...A,...B,...C,...A,...C,...D,...D,...C,C[0],C[1]-top,C[2],...D,C[0],C[1]-top,C[2],D[0],D[1]-top,D[2]],
 geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.computeVertexNormals();mesh(Pp,geo,j%4===0?shale:sand,0,0,0);}}
 // The mine apron descends between split slabs. A squared core on its
 // own purchasable lot is replaced by the working quarry, not buried in it.
 {const x=259,z=350,h=Y(x,z),q=patch(x,z);q.userData.depleted='mine';
 for(let i=0;i<3;i++){const b=box(q,x+.23*i,h+.21+i*.28,z-.13*i,1.56-.24*i,.43,.92, i===1?shale:sand,-.31+.12*i);b.rotation.z=.08*i;}
 for(let i=0;i<4;i++)rod(q,[x-.64+i*.31,h+.60,z+.41],[x-.63+i*.31,h+.98,z+.38],.060,.043,black,6);}
 bed([[246.04,356.22],[244.46,356.02],[242.51,356.39],[240.72,357.13],[239.49,358.60]],.63,[0x928979,0xa99881,0x968b75,0xbeaa8e,0x968b75,0xa99881,0x928979]);
 bed([[251.43,356.40],[250.92,355.27],[249.48,355.05],[247.84,355.1],[246.04,356.22]],.64,[0x928979,0xa99881,0x968b75,0xbeaa8e,0x968b75,0xa99881,0x928979]);
 // Processional paving is made of broad, uneven memorial steps; the
 // separate ore ramp has two dark chisel-rutted edges and exposed stone offcuts.
 const tread=(xa,za,xb,zb,w,ma)=>{const dx=xb-xa,dz=zb-za,L=Math.hypot(dx,dz),nx=dz/L,nz=-dx/L;for(let t=.28;t<L;t+=.83){const x=xa+dx*t/L,z=za+dz*t/L;if((z|0)===345)continue;const p=patch(x,z),a=[x-nx*w,z-nz*w],b=[x+nx*w,z+nz*w];rod(p,[a[0],Y(...a)+.13,a[1]],[b[0],Y(...b)+.13,b[1]],.067,.079,ma,5);}};
 for(let i=1;i<FACE_ROUTES.procession.length;i++)tread(...FACE_ROUTES.procession[i-1],...FACE_ROUTES.procession[i],.71,i%3?sand:shale);
 for(let j=0;j<10;j++){const x=253.35+j*.57,z=353.30-j*.16+.78*Math.sin(j+.26),p=patch(x,z),h=Y(x,z),b=box(p,x,h+.105,z,.34+.12*Math.cos(j*.4),.18,.27+.21*Math.abs(Math.sin(j)),j%2?shale:sand,-.60+j*.17);b.rotation.x=.17*Math.sin(j);}
 // Cut foundation slabs visibly turn from the portrait toward the working
 // court. A stack of split marble at the mine apron and logs at the mills
 // distinguish the outward quarry run from the protected backlot.
 for(const [x,z]of [[244.2,358.0],[242.5,359.0],[240.9,360.1]]){const p=patch(x,z),h=Y(x,z),b=box(p,x,h+.09,z,1.13,.16,.60,sand,-.55);b.rotation.z=.07;}
 for(const [x,z]of [[258.8,351.83],[259.6,351.55]]){const p=patch(x,z),h=Y(x,z);box(p,x,h+.20,z,.74,.37,.51,chalk,.28);}
 for(const [x,z]of [[244.65,368.37],[249,369.36]]){const p=patch(x,z),h=Y(x,z);for(let j=0;j<3;j++)rod(p,[x-.48,h+.11,z+j*.18],[x+.48,h+.14,z+j*.18],.105,.088,oak);}
 for(const p of faceWorks([]).filter(v=>v.ruinSection)){const S=patch(p.cx,p.cz);S.userData.name=p.name;const vert=p.name.startsWith('Portrait');for(const [j,[x,z]]of p.tiles.entries()){
 S.userData.cell=m.idx(x,z);const cx=x+.5,cz=z+.5,h=Y(cx,cz),a=vert?Math.PI/2:0;box(S,cx,h+.10,cz,.98,.20,.64,shale,a);if(p.gate){const off=j?.24:-.24;box(S,cx+(!vert?off:0),h+.44,cz+(vert?off:0),.27,.84,.54,chalk,a);continue;}
 const b=box(S,cx,h+.36,cz,.83,.53+.19*Math.sin(x+z),.46,j%3===0?shale:sand,a);b.rotation.z=.22*Math.cos(x+z);if(j===0)box(S,cx,h+.65,cz,.66,.16,.37,chalk,a);}}
 }
 root.visible=show;if(!show)return;for(const p of root.children){const at=p.userData.at,b=owner&&p.userData.name&&a.game.plots.find(v=>v.name===p.userData.name);p.userData.plotId=b?.id;p.visible=(!b?.tier||b.ruined)&&!(owner&&p.userData.depleted&&a.game.plots.some(t=>t.kind==='mine'&&t.tier))&&vision.some(s=>Math.hypot(s.x-at[0],s.z-at[1])<s.radius);if(p.visible&&b?.ruined)for(const c of p.children){c.visible=!a.game.occ[c.userData.cell];c.raycast=c.visible?c.userData.pick:()=>{};}}
}
