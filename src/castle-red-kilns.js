import {landmarkInSight,landmarkPlots} from './castle-landmark-sight.js';
// P20: A Zillions adaptation, not recovered CCD archaeology. The shoreworks
// evaporated brine on stepped pans; their last winter firing blew the head
// off a red kiln. Salt-rakers' levees became the colony's salvageable walls.
import {TILE} from './config.js';
const stripe=(x,z,n,vertical=false)=>Array.from({length:n},(_,j)=>[x+(!vertical?j:0),z+(vertical?j:0)]);
const outer=[
 ['North return · sea sill',stripe(339,263,5),0,1],['North return · rakers’ levee',stripe(335,263,4),0,1],
 ['North return · salt corner',stripe(331,263,4).concat(stripe(331,264,2,true)),1,0],
 ['Raker · high dike',[[331,266],[330,266],[330,267]],1,0],
 ['Raker Gate',stripe(330,268,2,true),1,0,true],['Raker · low dike',stripe(330,270,4,true),1,0],
 ['Timber · kiln bend',[[331,273],[332,273],[332,274],[332,275]],1,0],
 ['Timber · coal sill',stripe(332,276,4),0,-1],['Timber Gate',stripe(336,276,2),0,-1,true],
 ['Timber · drying sill',stripe(338,276,3),0,-1],['Timber · brine edge',stripe(341,276,3),0,-1]
];
export function kilnWorks(plots){
 let id=Math.max(0,...plots.map(p=>p.id))+1;
 const roles=[['Raker Bastion',334,266,'Raker Gate'],['Timber Bastion',337,272,'Timber Gate'],['Salt Watch',326,257,'salt mine'],['Fuel Watch',337,279,'twin mills']];
 for(const [j,p] of plots.filter(p=>p.kind==='tower').entries()){const [name,x,z,serves]=roles[j];Object.assign(p,{name,x,z,cx:x+1,cz:z+1,serves,kilnGun:j<2,kilnOutpost:j>=2});}
 for(const [j,[name,tiles,dx,dz,isGate]]of outer.entries()){const [x,z]=tiles[tiles.length>>1],w=j<7?4:8,gate=outer[w][1][0],ward=outer.slice(j<7?0:7,j<7?7:11).flatMap(s=>s[1]);
 plots.push({id:id++,kind:'wall',role:'rampart',ruinSection:true,clickRebuild:true,name,x,z,size:1,cx:x+.5,cz:z+.5,anchor:[x,z],tiles,gate:isGate?gate:null,arch:isGate?tiles:[],wardGate:gate,wardTiles:ward,wallWalk:isGate?[]:tiles.map(([a,b])=>[a,b,dx,dz]),tier:0,paid:0,branch:null});}
 return plots;
}
export const KILN_WAYS={
 salt:[[330.3,259.45],[329.48,260.42],[329.05,262.25],[330.35,263.70],[330.15,265.40],[329.75,267.22],[330.56,268.67],[332.22,269.07],[333.85,269.50],[335.05,269.85]],
 fuel:[[339.70,270.85],[339.22,271.44],[336.48,271.47],[336.22,272.81],[335.93,274.41],[336.57,275.47],[336.77,276.85],[336.10,278.28],[335.47,280.15]],
 eastMill:[[336.77,276.85],[338.47,277.38],[340.01,278.22],[341.04,279.12],[341.27,280.28]]
};
const pans=[
 // Each ring is a real change of grade with a broad, walkable dry floor.
 {x:327.6,z:268.4,a:4.85,b:4.1,lean:.32},
 {x:328.0,z:260.5,a:4.7,b:3.1,lean:-.24},
 {x:336.3,z:281.8,a:6.4,b:3.8,lean:.16}
];
const bowl=(x,z,p)=>{const dx=x-p.x,dz=z-p.z,c=Math.cos(p.lean),s=Math.sin(p.lean);return Math.hypot((dx*c+dz*s)/p.a,(dz*c-dx*s)/p.b);};
export const KILN_FEED=[[334.7,269.7],[335.2,271.28],[336.65,271.47],[339.42,271.47],[340.62,270.85],[341.37,269.16],[342.28,267.66],[343.47,267.71]];
export function gradeKilns(m){
 if(m.size!==384)return;m.kilnDust=new Uint8Array(m.size*m.size);m.kilnAsh=new Uint8Array(m.size*m.size);
 for(let z=244;z<290;z++)for(let x=314;x<354;x++){const k=m.idx(x,z),f=Math.max(0,Math.min(1,(x-314)/6,(354-x)/6,(z-244)/6,(290-z)/6));if(!f)continue;
 const dx=x+.5,dz=z+.5,shore=Math.min(1,Math.max(0,(dx-321)/20)),terrace=Math.max(0,1-Math.abs(dz-267.7)/20);
 // Mineral grain and dark kiln ash break up the generic grass mask. This
 // follows the contours and wind shadow instead of a square founding tile.
 const edges=Math.max(...pans.map(p=>Math.exp(-((bowl(dx,dz,p)-1.03)**2)/.44)));
 const powder=Math.exp(-((dz-(268.7-.18*(dx-336)+1.2*Math.sin(dx*.37)))**2)/18),landing=Math.exp(-((dx-342.4)**2/25+(dz-265.6)**2/61));
 m.kilnDust[k]=Math.round(255*f*Math.min(.90,.72*edges+.61*powder+.37*landing));
 m.kilnAsh[k]=Math.round(255*f*Math.min(.78,.70*landing+.28*Math.exp(-((dx-339.3)**2/23+(dz-280.8)**2/12))));
 if(m.tiles[k]===TILE.WATER){
 // Extend only the existing *blocked* foreshore: worn kiln foundations and
 // undercut basalt toes interrupt the straight sea edge. Never add a route
 // out to sea or move a founding/resource plot.
 const R=Math.hypot((dx-345.8)/4.65,(dz-265.3)/7.95),toe=Math.hypot((dx-343.7)/2.55,(dz-277.9)/3.20);
 if((R<.97+.07*Math.cos(dz*1.12)||toe<1)&&x>=344){
 m.kilnAsh[k]=210;m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]=R<.86?3.58:toe<1?1.08+.31*Math.cos(dz):1.61+.45*Math.sin(dz*.81);m.ledgeW[k]=1;}
 continue;}
 let h=1.35+shore*(1.2+3.6*terrace);
 for(const p of pans){const r=bowl(dx,dz,p);h-=2.65*Math.max(0,1-(r/.97)**2);h+=.65*Math.exp(-((r-1.04)**2)/.045);}
 m.ledgeH[k]+=Math.max(-.20,h)*f;
 if(m.tiles[k]===TILE.FOREST&&x>=339&&z>=255&&z<=260){m.tiles[k]=TILE.MOUNTAIN;m.ledgeH[k]+=f*Math.max(.3,1.4-.25*Math.abs(x-342)-.19*Math.abs(z-258));}
 }}
export function syncKilns(a,T,sources){
 const sitePlots=landmarkPlots(a.game,a.map,'P20');
 if(!a.game.redKilns||!a.terrain)return;const show=landmarkInSight(a.map,'P20',sources);let root=a.terrain.userData.redKilns;if(!root&&!show)return;
 if(!root){root=new T.Group();a.terrain.add(root);a.terrain.userData.redKilns=root;
 const m=a.map,Y=(x,z)=>m.groundY(x,z),mk=(color,roughness=.88)=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide}),red=mk(0xae5b40),orange=mk(0xc37d55),mortar=mk(0x8f715b),soot=mk(0x443d3a),lime=mk(0xd8c8a4),brass=mk(0xb79454,.70),slag=mk(0x638f92),wood=mk(0x6f5c47);
 const patch=(x,z)=>{const p=new T.Group();p.userData.at=[x,z];root.add(p);return p;};
 const mesh=(g,geo,mat,x,y,z)=>{const b=new T.Mesh(geo,mat);b.position.set(x,y,z);g.add(b);if(g.userData.ruinCell!=null){b.userData.ruinCell=g.userData.ruinCell;b.userData.pick=b.raycast;}b.castShadow=b.receiveShadow=true;return b;};
 const box=(g,x,y,z,w,h,d,mat,yaw=0)=>{const b=mesh(g,new T.BoxGeometry(w,h,d),mat,x,y,z);b.rotation.y=yaw;return b;};
 const rod=(g,A,B,r,R,ma,n=7)=>{const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a),o=mesh(g,new T.CylinderGeometry(R,r,v.length(),n),ma,0,0,0);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.position.copy(a.lerp(b,.5));return o;};
 // The paired hollow beehive kilns occupy an already blocked headland;
 // wedged faces make actual doorways/roof breaks, not black squares on a cone.
 function kiln(x,z,r,H,blown){const g=patch(x,z),h=Y(x,z),n=14,levels=[0,.18,.38,.59,.77,.91,1],rs=[1,1.02,.91,.72,.52,.36,.34],core=new T.Color();
 for(let band=0;band<levels.length-1;band++)for(let j=0;j<n;j++){
 const alpha=(j+.5)*2*Math.PI/n,front=Math.atan2(Math.sin(alpha-.2),Math.cos(alpha-.2));
 if(band<2&&Math.abs(front)<(band===0?.67:.38))continue;
 if(blown&&band>=2&&Math.cos(alpha-.34)>.25-(band-2)*.21)continue;
 const V=[],C=[];for(const [i,k]of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){const a=(j+i)*2*Math.PI/n,rr=r*rs[band+k],t=levels[band+k];V.push(x+Math.sin(a)*rr,h+t*H,z+Math.cos(a)*rr);core.setHex([0xa95941,0xba6547,0xb06a4f,0xb87050][(j*7+band*5)%4]).multiplyScalar(.90+.10*k);C.push(...core.toArray());}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(V,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.computeVertexNormals();const mat=bricks;mesh(g,geo,mat,0,0,0);
 if(band===1||band===3||band===5){const rr=r*rs[band],t=levels[band],A=[x+Math.sin(j*2*Math.PI/n)*rr,h+t*H,z+Math.cos(j*2*Math.PI/n)*rr],B=[x+Math.sin((j+1)*2*Math.PI/n)*rr,h+t*H,z+Math.cos((j+1)*2*Math.PI/n)*rr];rod(g,A,B,.065,.065,band===5?soot:mortar,5);}
 }
 mesh(g,new T.CylinderGeometry(r*.80,r*.85,.29,12),soot,x,h+.14,z);
 if(!blown){const neck=mesh(g,new T.TorusGeometry(r*.34,.12,6,14),soot,x,h+H,z);neck.rotation.x=Math.PI/2;}
 else{for(let k=0;k<5;k++){const a=k*1.13,px=x+.8*Math.sin(a),pz=z+.76*Math.cos(a),b=mesh(g,new T.OctahedronGeometry(.53,0),k%2?lime:slag,px,h+.48,pz);b.scale.set(.55,1+k*.21,.64);b.rotation.z=.2*Math.cos(a);}}
 // A recessed arched loading mouth with a salt-bleached voussoir band.
 const door=.35*r,doorY=h+.26*H,front=z+.91*r;
 mesh(g,new T.PlaneGeometry(2*door,.24*H),soot,x,h+.12*H,front-.26);
 const black=mesh(g,new T.CircleGeometry(door,12,0,Math.PI),soot,x,doorY,front-.25);
 for(let i=0;i<9;i++){const rad=door+.09,ma=i%3===0?orange:lime,a=(i+.5)*Math.PI/9,b=box(g,x+Math.cos(a)*rad,doorY+Math.sin(a)*rad,front,.23*r,.15*r,.24*r,ma);b.rotation.z=a-Math.PI/2;}
 for(const side of [-1,1])box(g,x+side*(door+.08),h+.12*H,front,.15*r,.24*H,.24*r,lime);
 if(!blown){for(let j=0;j<8;j++){const a=-.91+j*.24,rr=r*(.96-.042*j);box(g,x+Math.sin(a)*rr,h+H*(.18+j*.068),z+Math.cos(a)*rr,.55,.17,.38,mortar,-a);}
 const c=mesh(g,new T.CylinderGeometry(r*.30,r*.35,.74,12),red,x,h+H+.22,z);mesh(g,new T.CylinderGeometry(r*.33,r*.33,.13,12),soot,x,h+H+.55,z);}
 }
 const bricks=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),X=346.0,Z=263.3;kiln(X,Z,1.87,3.95,false);kiln(346.03,268.50,1.73,3.13,true);
 const pipe=patch(346.8,268.9);for(let j=0;j<2;j++){
 rod(pipe,[346.4,3.95,267.59+j*.63],[348.40,3.78,268.57+j*.59],.24,.30,mortar);rod(pipe,[348.40,3.78,268.57+j*.59],[349.4,.31,269.26+j*.59],.30,.36,mortar);rod(pipe,[349.4,.31,269.26+j*.59],[349.55,.27,269.39+j*.59],.39,.39,lime);}
 const groundMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 function surf(p,V,C){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();mesh(p,g,groundMat,0,0,0);}
 // Salt pans are dry crystalline floors with disconnected rims, NOT standing
 // water. The pale crust tapers into stained silt around irregular polygons.
 for(let i=0;i<pans.length;i++){const p=pans[i],P=patch(p.x,p.z),V=[],C=[],n=27,profile=[0,.30,.59,.76,.80,.86,.89,.98,1.02],tones=[0xc8bbab,0xc8b9a4,0xd3c4ae,0xe8ddc5,0xb8997d,0x947b66,0xc6ad8a,0xb6a486],
 point=(a,r)=>{const rr=r*(1+.057*Math.cos(a*3+i)+.052*Math.sin(a*5-.7*i)),ox=p.a*rr*Math.cos(a),oz=p.b*rr*Math.sin(a);return [p.x+ox*Math.cos(p.lean)-oz*Math.sin(p.lean),p.z+ox*Math.sin(p.lean)+oz*Math.cos(p.lean)];};
 for(let j=0;j<n;j++)for(let k=0;k<profile.length-1;k++)for(const [v,u]of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){const a=(j+v)*2*Math.PI/n,[x,z]=point(a,profile[k+u]);V.push(x,Y(x,z)+.031,z);const c=new T.Color(tones[k]).multiplyScalar(.94+.06*Math.sin(j*.42+i));C.push(...c.toArray());}surf(P,V,C);
 // Salt polygons: vary each pan's chemistry and fracture sizes. Clip discs
 // against Voronoi bisectors, leaving narrow, irregular silt seams.
 const nodes=Array.from({length:24},(_,k)=>{const theta=k*2.39996+i*.43,r=.74*Math.sqrt((k+.4)/24);return [r*Math.cos(theta),r*Math.sin(theta)];});
 for(let k=0;k<nodes.length;k++){const me=nodes[k];let poly=Array.from({length:24},(_,j)=>[.76*Math.cos(j*Math.PI/12),.76*Math.sin(j*Math.PI/12)]);
 for(const other of nodes){if(other===me)continue;const dx=other[0]-me[0],dz=other[1]-me[1],edge=(other[0]**2+other[1]**2-me[0]**2-me[1]**2)/2,inside=q=>dx*q[0]+dz*q[1]-edge,cut=[];
 for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],da=inside(a),db=inside(b);if(da<=0)cut.push(a);if((da<0)!==(db<0)){const t=da/(da-db);cut.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}poly=cut;if(poly.length<3)break;}
 if(poly.length<3)continue;const vs=[],cs=[],base=new T.Color([[0xccb5a6,0xbda59c,0xd9b9a7],[0xd1c7a6,0xc5b28d,0xd8c9a3],[0xc3b9b9,0xd2c4c2,0xbdb0b5]][i][k%3]);
 for(let j=0;j<poly.length;j++)for(const pt of [me,poly[j],poly[(j+1)%poly.length]]){const xx=me[0]+.95*(pt[0]-me[0]),zz=me[1]+.95*(pt[1]-me[1]),r=Math.hypot(xx,zz),[x,z]=point(Math.atan2(zz,xx),r);vs.push(x,Y(x,z)+.055,z);cs.push(...base.toArray());}surf(P,vs,cs);}
 for(let j=0;j<13;j++){const a=(j+.24)*2*Math.PI/13,[x,z]=point(a,.30+.12*Math.sin(j*3.7)),[u,v]=point(a+.19,.53+.14*Math.cos(j*2.2));rod(P,[x,Y(x,z)+.049,z],[u,Y(u,v)+.049,v],.022,.012,mortar,4);}
 }
 function path(points,width,profile,tones){let travelled=0;for(let k=1;k<points.length;k++){const [x,z]=points[k-1],[u,v]=points[k],d=Math.hypot(u-x,v-z),N=Math.ceil(d*2.8),nx=(v-z)/d,nz=(x-u)/d,P=patch((x+u)/2,(z+v)/2),V=[],C=[];for(let j=0;j<N;j++)for(let i=0;i<profile.length-1;i++)for(const [dt,di]of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){const t=(j+dt)/N,w=profile[i+di]*width*(1+.04*Math.cos(travelled+d*t)),cx=x+(u-x)*t+w*nx,cz=z+(v-z)*t+w*nz;V.push(cx,Y(cx,cz)+.077,cz);const c=new T.Color(tones[i]).multiplyScalar(.94+.05*Math.cos(travelled+t*d*2));C.push(...c.toArray());}surf(P,V,C);travelled+=d;}}
 path(KILN_WAYS.salt,.83,[-1,-.81,-.64,-.48,.48,.64,.81,1],[0x9c896b,0x746755,0xc1ae8e,0xbba588,0xc1ae8e,0x746755,0x9c896b]);
 for(const track of [KILN_WAYS.fuel,KILN_WAYS.eastMill])path(track,.72,[-1,-.63,.63,1],[0x8e795c,0x9f8a68,0x8e795c]);
 // Feed both gates into the actual loading apron behind the keep, rather
 // than ending a road in the middle of the unclaimed field.
 path(KILN_FEED,.59,[-1,-.70,.70,1],[0x867362,0xb39376,0x867362]);
 for(const [x,z]of [[341.4,269.7],[342.05,268.6],[343,267.68]]){const p=patch(x,z),h=Y(x,z);box(p,x,h+.10,z,1.14,.14,.32,soot,-.45);}
 // A stack of blackened wood at each mill apron marks the working coast.
 for(const [x,z]of [[335.75,280.61],[340.98,280.71]]){const P=patch(x,z),h=Y(x,z);for(let i=0;i<4;i++){const off=i*.18;rod(P,[x-.54,h+.12+(i===3?.15:0),z+off],[x+.54,h+.14+(i===3?.15:0),z+off],.095,.085,wood);}}
 for(const p of kilnWorks([]).filter(p=>p.ruinSection)){const S=patch(p.cx,p.cz);S.userData.name=p.name;const vertical=p.wallWalk.some(t=>t[2])||p.name==='Raker Gate';for(const [j,[a,b]]of p.tiles.entries()){S.userData.ruinCell=m.idx(a,b);const x=a+.5,z=b+.5,y=Y(x,z),yaw=vertical?Math.PI/2:0;
 box(S,x,y+.12,z,.97,.23,.64,mortar,yaw);if(p.gate){box(S,x,y+.50,z,.28,.95,.70,lime,yaw);box(S,x,y+.89,z,.37,.22,.61,red,yaw);continue;}
 const slab=box(S,x,y+.40,z,.87,.70+.15*Math.cos(a*b),.46,j%2?orange:red,yaw);slab.rotation.z=.14*Math.sin(a+b);if(j!==1||p.tiles.length<3){const cap=box(S,x+.06*Math.sin(a),y+.63+.13*Math.sin(a*b),z,.56+.14*Math.cos(b),.13,.49,(a+b)%3===0?mortar:lime,yaw);cap.rotation.z=.11*Math.cos(a+b);}
 }}}
 root.visible=show;if(!show)return;const noPick=()=>{};for(const p of root.children){const at=p.userData.at,b=p.userData.name&&sitePlots.find(v=>v.name===p.userData.name);p.userData.plotId=b?.id;p.visible=(!b?.tier||b.ruined)&&sources.some(s=>Math.hypot(s.x-at[0],s.z-at[1])<s.radius);if(p.visible&&b?.ruined){for(const child of p.children){child.visible=!a.game.occ[child.userData.ruinCell];child.raycast=child.visible?child.userData.pick:noPick;}}}
}
