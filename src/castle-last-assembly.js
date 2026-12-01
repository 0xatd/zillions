// Original P12: the delegates held their last evacuation vote in a rock-cut
// amphitheatre. The abandoned voice shell still faces the floor; the main
// audience entrance and rear record-keepers' stair can be closed separately.
import {TILE} from './config.js';
const H=(x,z,n)=>Array.from({length:n},(_,i)=>[x+i,z]),V=(x,z,n)=>Array.from({length:n},(_,i)=>[x,z+i]);
// Each range is an individually restored original section. Stepped outside
// flanks follow the curve of the galleries, not an enclosing square.
const wards=[
 ['Assembly Portal',[
 H(133,222,4),V(136,219,3),H(137,219,3),V(139,217,2),H(140,217,3),H(143,216,3),H(146,216,3),H(149,216,3),H(152,216,3),H(155,217,3),H(158,218,3),H(161,219,2),H(163,220,1)],7],
 ['Clerks’ Stair',[H(151,233,3),H(154,233,2),H(156,233,2),H(158,233,3)],2]
];
export function assemblySections(plots){
 let id=Math.max(0,...plots.map(p=>p.id))+1;for(const [name,pieces,opening]of wards){
 const wardTiles=pieces.flat(),wardGate=pieces[opening][pieces[opening].length>>1],front=name==='Assembly Portal';
 for(const [i,tiles]of pieces.entries()){const gate=i===opening,[x,z]=tiles[tiles.length>>1],dx=front&&i===1?1:0,dz=dx?0:front?1:-1;
 const seats=gate?[]:tiles.map(([u,v])=>[u,v,dx,dz]).filter(([u,v,ax,az])=>!wardTiles.some(([xx,zz])=>xx===u+ax&&zz===v+az));
 plots.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,name:name+(gate?'':' · gallery '+(i+1)),tiles,arch:gate?tiles:[],gate:gate?wardGate:null,wardGate,wardTiles,wallWalk:seats,x,z,size:1,cx:x+.5,cz:z+.5,anchor:[x,z],tier:0,paid:0,branch:null});}}
 return plots;
}
export function gradeAssembly(m){
 if(m.size!==384)return;
 for(let z=195;z<=245;z++)for(let x=122;x<=176;x++){
 const e=Math.min(1,(x-122)/6,(176-x)/7,(z-195)/7,(245-z)/6);if(e<=0)continue;
 const k=m.idx(x,z),r=Math.hypot((x-148)*.91,(z-221)*1.06),ring=Math.min(3.4,Math.max(0,r-3.4)*.21),stair=Math.exp(-((x-156)**2/19));
 // A dished speaking floor, not a fort perched on a square plateau. The rear
 // clerk's stair is a low outlet crossed by the higher arc of the public way.
 m.ledgeH[k]+=e*Math.max(.08,ring-Math.max(0,z-225)*.22*stair);
 const sw=x<149&&z>=220&&r<20&&r>8,ne=x>=162&&z>=219&&z<=231&&r<21;
 if(m.tiles[k]===TILE.FOREST&&(sw||ne)){m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=sw?Math.min(3.1,Math.max(.5,r-8)*.38):1.1;}
 }}
export const ASSEMBLY_MILL_WAY=[[150.5,217.5],[150.5,215.5],[151.3,214.4],[151.8,212.0],[153.9,210.7],[154.8,208.9],[155.4,207.3]];
export function syncAssembly(a,T,sources){
 if(!a.game.assemblySections||!a.terrain)return;
 const owns=a.game.phase!=='found'&&a.map.sites[a.game.site]?.referenceId==='P12',show=owns||sources.some(v=>Math.hypot(v.x-149,v.z-221)<26+v.radius);let g=a.terrain.userData.lastAssembly;
 if(!g&&!show)return;if(!g){g=new T.Group();a.terrain.add(g);a.terrain.userData.lastAssembly=g;
 const m=a.map,Y=(x,z)=>m.groundY(x,z),make=(color,metalness=.12)=>new T.MeshStandardMaterial({color,roughness:.85,metalness}),
 ash=make(0x827d72),lime=make(0xc6bda3),oxide=make(0x94614d),metal=make(0x4b595d,.5),brass=make(0xc2955e,.48),dark=make(0x575b59),enamel=make(0x597f88,.34);
 function group(x,z){const p=new T.Group();p.userData.at=[x,z];g.add(p);return p;}
 function box(p,x,y,z,w,h,d,ma,rot=0){const b=new T.Mesh(new T.BoxGeometry(w,h,d),ma);b.position.set(x,y,z);b.rotation.y=rot;b.castShadow=b.receiveShadow=true;p.add(b);return b;}
 function rod(p,A,B,r,R,ma,n=8){const p1=new T.Vector3(...A),p2=new T.Vector3(...B),dir=p2.clone().sub(p1),b=new T.Mesh(new T.CylinderGeometry(R,r,dir.length(),n),ma);b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());b.position.copy(p1.lerp(p2,.5));b.castShadow=true;p.add(b);return b;}
 // Great concentric ledges are hewn into the existing southwest barrier. The
 // outer upper tier is broken; two aisles visibly divide the surviving banks.
 const cx=148.3,cz=220.4;
 for(let tier=0;tier<5;tier++){const r=10.5+tier*.94;for(let j=0;j<20;j++){
 if(j===6||j===13||tier===4&&(j===1||j===17||j===18))continue;
 const angle=1.48+j*.078,x=cx+r*Math.cos(angle),z=cz+r*Math.sin(angle);
 if(m.isWalkable(x|0,z|0))continue;
 const p=group(x,z),base=Y(x,z),h=.64+tier*.13,theta=Math.PI/2-angle;
 box(p,x,base+h*.38,z,r*.078+.045,h,.78,ash,theta);
 box(p,x,base+h*.94,z,r*.078+.10,.18,.92,j===12&&tier>2?oxide:lime,theta);
 }}
 // Fractured listening shell with a stepped fan outline: twin supports sit
 // in the old rock, the open copper petals aim into the assembly floor.
 const X=142.1,Z=230.5,sy=Y(X,Z),P=group(X,Z),yaw=-.48;
 const pos=(u,h,v)=>[X+u*Math.cos(yaw)+v*Math.sin(yaw),sy+h,Z-u*Math.sin(yaw)+v*Math.cos(yaw)];
 for(const u of [-1.9,1.9]){const A=pos(u,.0,0),B=pos(u*.84,3.9,.18);rod(P,A,B,.54,.29,ash,6);const b=pos(u,.25,0);box(P,...b,1.62,.50,1.64,lime,yaw);}
 rod(P,pos(-1.65,3.45,.10),pos(1.65,3.45,.10),.21,.21,metal);
 // The hollow half-dome is a section of an ellipsoid, not a flat fan.
 // Its broken oculus and the pale vaulted ribs frame the mouth of the stage.
 const shell=(theta,phi)=>pos(4.15*Math.cos(theta)*Math.cos(phi),2.68+4.55*Math.sin(phi),.15+2.65*Math.sin(theta)*Math.cos(phi));
 for(let rib=0;rib<11;rib++){const l=rib*Math.PI/11,r=(rib+1)*Math.PI/11;
 if(rib===1||rib===8)continue;
 for(let row=0;row<4;row++){if((rib===0||rib===9)&&row>1||rib===3&&row===3)continue;
 const p0=row*.29+.014,p1=(row+1)*.29-.011,v=[shell(l+.013,p0),shell(r-.013,p0),shell(r-.013,p1),shell(l+.013,p1)],geom=new T.BufferGeometry().setFromPoints([0,1,2,0,2,3,2,1,0,3,2,0].map(k=>new T.Vector3(...v[k])));geom.computeVertexNormals();
 const roof=new T.Mesh(geom,rib===4||rib===6?brass:rib%3===0?oxide:enamel);roof.castShadow=roof.receiveShadow=true;P.add(roof);
 rod(P,v[0],v[3],.105,.085,lime,6);if(row===3)rod(P,v[3],v[2],.085,.085,brass,6);
 if(row===0){rod(P,v[0],v[1],.13,.13,metal,7);
 if(rib===0||rib===5||rib===10){const F=pos(4.15*Math.cos(l),.18,.15+2.65*Math.sin(l));rod(P,F,v[0],.45,.27,lime,7);}}
 }}
 // Surviving portico projects a pitched crown toward the floor. The broken
 // entablature has visible support at both ends and a fracture left of center.
 for(const [u0,u1]of [[-4.12,-1.78],[-1.32,4.12]]){const a0=pos(u0,2.65,-.12),a1=pos(u1,2.65,-.12);rod(P,a0,a1,.21,.21,lime,6);}
 for(const u of [-3.68,3.66]){rod(P,pos(u,.04,-.18),pos(u,2.76,-.14),.44,.28,lime,8);const b=pos(u,.12,-.18);box(P,...b,1.14,.35,1.30,ash,yaw);}
 for(let j=0;j<7;j++){if(j===1)continue;const ang=j*Math.PI/7,b=(j+1)*Math.PI/7;
 const pts=[pos(4.18*Math.cos(ang),2.64+3.15*Math.sin(ang),-.18),pos(4.18*Math.cos(b),2.64+3.15*Math.sin(b),-.18),pos(3.78*Math.cos(b),2.67+2.78*Math.sin(b),-.32),pos(3.78*Math.cos(ang),2.67+2.78*Math.sin(ang),-.32)];
 const geo=new T.BufferGeometry().setFromPoints([0,1,2,0,2,3,2,1,0,3,2,0].map(k=>new T.Vector3(...pts[k])));geo.computeVertexNormals();P.add(new T.Mesh(geo,brass));}
 const podium=pos(0,.29,-.96);box(P,...podium,4.9,.55,2.65,lime,yaw);
 const desk=pos(.18,.90,-1.26);box(P,...desk,1.66,.72,.79,enamel,yaw);
 // Two stair aisles actually touch the stepped audience rock, with worn
 // treads climbing the natural bank rather than a painted road ending short.
 for(const ang of [1.98,2.57])for(let j=0;j<10;j++){const rad=8.9+j*.65,x=cx+rad*Math.cos(ang),z=cz+rad*Math.sin(ang);if(m.isWalkable(x|0,z|0)&&j>3)continue;
 const step=group(x,z),h=Y(x,z);box(step,x,h+.045,z,1.13,.12,.63,j%4?ash:lime,Math.PI/2-ang);}
 // Ring inlays are flush with feet and HQ, never an implied blocking step.
 const paving=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 for(let Z0=210;Z0<234;Z0+=4)for(let X0=131;X0<166;X0+=4){const V=[],C=[],c=new T.Color();let alpha=0;
 const slate=new T.Color(0x656863),brz=new T.Color(0xa78452);
 function vertex(x,z){const X=(x-cx)*.92,Z=(z-cz)*1.03,r=Math.hypot(X,Z),theta=Math.atan2(Z,X)+Math.PI,
 course=Math.floor(r/2.15),sector=Math.floor((theta+.10*(course%2))*5.73),frac=r/2.15-course,
 seam=Math.min(1,Math.exp(-((Math.min(frac,1-frac))**2)/.006)+.6*Math.exp(-(Math.sin((theta+.10*(course%2))*18)**2)/.023)),
 worn=.92+.075*Math.sin(course*17+sector*4.3),edge=.76+.24*Math.sin(theta*4+course*.73),w=Math.max(0,Math.min(1,(11.65-r)*.82))*edge,
 a=Math.min(.89,w*.88+Math.max(0,1-r/15)*.15);c.setHex(course%2?0xb69e82:0xab967e).lerp(slate,seam*.43).multiplyScalar(worn);
 if(Math.abs(r-8.6)<.17)c.lerp(brz,.81);
 alpha=Math.max(alpha,a);return [[x,Y(x,z)+.028,z],[...c.toArray(),a]];}
 for(let z=Z0;z<Z0+4;z+=.5)for(let x=X0;x<X0+4;x+=.5){if(!m.isWalkable(x|0,z|0))continue;for(const [i,j]of [[0,0],[0,.5],[.5,0],[.5,0],[0,.5],[.5,.5]]){const [v,col]=vertex(x+i,z+j);V.push(...v);C.push(...col);}}
 if(alpha<.04)continue;const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(V,3));geom.setAttribute('color',new T.Float32BufferAttribute(C,4));geom.computeVertexNormals();group(X0+2,Z0+2).add(new T.Mesh(geom,paving));}
 // The old vote galleries have a real stone hemicycle apron. Each ashlar
 // has a clipped fan profile and a narrow exposed joint; it is not a painted
 // bullseye. Leave two broad radial aisles and the southern escape unpaved.
 const slabMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 for(let sector=0;sector<21;sector++){
 const phase=-1.78+sector*.174;if(sector===2||sector===10||sector===17)continue;
 const V=[],C=[],col=new T.Color(),P0=[cx+6.8*Math.cos(phase+.08),cz+6.8*Math.sin(phase+.08)];
 for(let row=0;row<4;row++){if((sector+row*3)%17===0)continue;
 const r0=4.0+row*1.36,r1=r0+1.27,delta=.015,a0=phase+delta,a1=phase+.174-delta;
 col.setHex([0xc4b294,0xb6a284,0xb8ad98,0xa78871][(sector*7+row*3)%4]);
 for(let j=0;j<4;j++)for(const [da,dr]of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){
 const t=a0+(a1-a0)*(j+da)/4,r=dr?r1:r0,X=cx+r*Math.cos(t)/.92,Z=cz+r*Math.sin(t)/1.03;V.push(X,Y(X,Z)+.061,Z);C.push(...col.toArray());}
 }
 const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(V,3));b.setAttribute('color',new T.Float32BufferAttribute(C,3));b.computeVertexNormals();group(...P0).add(new T.Mesh(b,slabMat));}
 function pave(path,width,primary){for(let j=1;j<path.length;j++){const [x,z]=path[j-1],[u,v]=path[j],L=Math.hypot(u-x,v-z),N=Math.ceil(L*2.5),nx=(v-z)/L,nz=(x-u)/L,V=[],C=[],col=new T.Color(),p=group((x+u)/2,(z+v)/2);
 for(let i=0;i<N;i++)for(let k=0;k<3;k++)for(const [di,dj]of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){const t=(i+di)/N,n=width*[-1,-.79,.79,1][k+dj],a=x+(u-x)*t+n*nx,b=z+(v-z)*t+n*nz;col.setHex(k===1?(primary?0xa99377:0xbda685):0x7f7666).multiplyScalar(i%4===0?.86:1);V.push(a,Y(a,b)+.086,b);C.push(...col.toArray(),k===1?.95:.79);}
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(V,3));geom.setAttribute('color',new T.Float32BufferAttribute(C,4));geom.computeVertexNormals();p.add(new T.Mesh(geom,paving));}}
 pave([[142.5,229],[144.3,226.6],[146.2,224.3],[150.6,222.7],[151.1,220.0],[150.5,217.5],...ASSEMBLY_MILL_WAY.slice(1)],.90,true);
 pave([[146.2,224.3],[150.4,225.8],[152.8,227.4],[155.7,229.3],[156.55,232.3],[156.9,234.5],[158,238.3]],.68,false);
 for(const p of assemblySections([])){const sc=group(p.cx,p.cz);sc.userData.name=p.name;const side=p.tiles.length>1&&p.tiles.every(t=>t[0]===p.tiles[0][0]),n=p.tiles.length,c=p.tiles.reduce((s,[x,z])=>[s[0]+(x+.5)/n,s[1]+(z+.5)/n],[0,0]),y=Y(...c);
 box(sc,c[0],y+.16,c[1],side?.69:n-.08,.32,side?n-.08:.69,ash);
 if(p.gate){for(const j of [0,n-1]){const[x,z]=p.tiles[j];box(sc,x+.5+(j? .24:-.24),Y(x+.5,z+.5)+.65,z+.5,.31,1.30,.77,lime);}continue;}
 for(const [j,[x,z]]of p.tiles.entries()){const xx=x+.5,zz=z+.5,h=Y(xx,zz),jitter=Math.sin(x*.75+z)*.19;
 const b=box(sc,xx,h+.37+(.11*j),zz,side?.60:.86,.56+(j===0?.55:.13),side?.86:.60,j%3===0?lime:oxide);b.rotation.z=jitter;box(sc,xx,h+.12,zz+.29,.72,.13,.43,metal);}
 }
 }g.visible=show;if(!show)return;for(const p of g.children){const xy=p.userData.at,part=owns&&p.userData.name&&a.game.plots.find(v=>v.name===p.userData.name);p.userData.plotId=part?.id;p.visible=!part?.tier&&sources.some(v=>Math.hypot(v.x-xy[0],v.z-xy[1])<v.radius);}
}
